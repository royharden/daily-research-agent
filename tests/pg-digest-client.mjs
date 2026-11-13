import pg from "pg";

const { Pool } = pg;

function quoteIdent(name) {
  if (!/^[a-z_][a-z0-9_]*$/i.test(name)) throw new Error(`unsafe identifier ${name}`);
  return `"${name}"`;
}

class TableQuery {
  constructor(pool, table) {
    this.pool = pool;
    this.table = quoteIdent(table);
    this.action = "select";
    this.row = null;
    this.filters = [];
  }

  insert(row) {
    this.action = "insert";
    this.row = row;
    return this;
  }

  select() {
    return this;
  }

  eq(column, value) {
    this.filters.push([column, value]);
    return this;
  }

  async maybeSingle() {
    try {
      if (this.action === "insert") {
        const keys = Object.keys(this.row);
        const values = keys.map((key) => {
          const value = this.row[key];
          return value !== null && typeof value === "object" ? JSON.stringify(value) : value;
        });
        const sql = `insert into ${this.table} (${keys.map(quoteIdent).join(",")}) values (${keys.map((_, index) => `$${index + 1}`).join(",")}) returning *`;
        const result = await this.pool.query(sql, values);
        return { data: normalize(result.rows[0] ?? null), error: null };
      }
      const where = this.filters.map((filter, index) => `${quoteIdent(filter[0])} = $${index + 1}`).join(" and ");
      const sql = `select * from ${this.table}${where ? ` where ${where}` : ""} limit 1`;
      const result = await this.pool.query(sql, this.filters.map((filter) => filter[1]));
      return { data: normalize(result.rows[0] ?? null), error: null };
    } catch (error) {
      return { data: null, error: { message: error.message } };
    }
  }
}

function normalize(row) {
  if (!row) return null;
  if (typeof row.content === "string") {
    try { row.content = JSON.parse(row.content); } catch { /* keep text */ }
  }
  return row;
}

export function createDigestDb(connectionString) {
  const pool = new Pool({ connectionString });
  return {
    pool,
    from(table) {
      return new TableQuery(pool, table);
    },
    close() {
      return pool.end();
    },
  };
}
