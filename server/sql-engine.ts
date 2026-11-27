import { readdir, readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import type { DbResult, Filter, QueryDescriptor } from '../src/lib/db/types';

/**
 * Real PostgreSQL 16 (PGlite/WASM) used as the offline development database.
 *
 * It applies the *same* migration files as Supabase and enforces the *same*
 * RLS policies: every statement runs inside a transaction with
 * `SET LOCAL ROLE authenticated` and `request.jwt.claim.sub` set to the signed
 * in user, exactly like PostgREST does.
 */

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface ColumnInfo {
  type: string;
  isArray: boolean;
  isJson: boolean;
}
type Catalog = Map<string, Map<string, ColumnInfo>>;

interface FunctionInfo {
  argNames: string[];
  argTypes: string[];
}

interface SqlBuild {
  sql: string;
  params: unknown[];
}

/** PG type OIDs that need normalising to match PostgREST's JSON output. */
const OID_NUMERIC = 1700;
const OID_DATE = 1082;
const OID_TIMESTAMP = 1114;
const OID_TIMESTAMPTZ = 1184;
const OID_INT8 = 20;

function normalizeRows<T>(rows: Record<string, unknown>[], fields: { name: string; dataTypeID: number }[]): T {
  const converters = new Map<string, (v: unknown) => unknown>();
  for (const f of fields) {
    if (f.dataTypeID === OID_NUMERIC || f.dataTypeID === OID_INT8) {
      converters.set(f.name, (v) => (v === null || v === undefined ? v : Number(v)));
    } else if (f.dataTypeID === OID_DATE) {
      converters.set(f.name, (v) =>
        v instanceof Date ? v.toISOString().slice(0, 10) : v,
      );
    } else if (f.dataTypeID === OID_TIMESTAMP || f.dataTypeID === OID_TIMESTAMPTZ) {
      converters.set(f.name, (v) => (v instanceof Date ? v.toISOString() : v));
    }
  }
  if (converters.size === 0) return rows as T;
  return rows.map((row) => {
    const out: Record<string, unknown> = { ...row };
    for (const [key, convert] of converters) {
      if (key in out) out[key] = convert(out[key]);
    }
    return out;
  }) as T;
}

export interface SqlEngineOptions {
  dataDir: string;
  migrationsDir: string;
  shimPath: string;
  demoUserId: string;
  demoUserEmail: string;
  logger?: (message: string) => void;
}

export class SqlEngine {
  private catalog: Catalog = new Map();
  private functions = new Map<string, FunctionInfo>();

  private constructor(
    readonly pg: PGlite,
    private readonly log: (message: string) => void,
  ) {}

  static async create(options: SqlEngineOptions): Promise<SqlEngine> {
    await mkdir(options.dataDir, { recursive: true });
    const pg = new PGlite({ dataDir: options.dataDir });
    await pg.waitReady;
    const engine = new SqlEngine(pg, options.logger ?? (() => {}));
    await engine.bootstrap(options);
    return engine;
  }

  private async bootstrap(options: SqlEngineOptions): Promise<void> {
    const shim = await readFile(options.shimPath, 'utf8');
    await this.pg.exec(shim);
    await this.pg.exec(
      `insert into auth.users (id, email) values ('${options.demoUserId}', '${options.demoUserEmail}')
       on conflict (id) do nothing;`,
    );
    await this.migrate(options.migrationsDir);
    await this.loadCatalog();
  }

  private async migrate(migrationsDir: string): Promise<void> {
    await this.pg.exec(`
      create schema if not exists learnhub_local;
      create table if not exists learnhub_local.applied_migrations (
        name text primary key,
        applied_at timestamptz not null default now()
      );
    `);
    const applied = new Set(
      (
        await this.pg.query<{ name: string }>('select name from learnhub_local.applied_migrations')
      ).rows.map((r) => r.name),
    );
    const files = (await readdir(migrationsDir)).filter((f) => f.endsWith('.sql')).sort();
    for (const file of files) {
      if (applied.has(file)) continue;
      const sql = await readFile(path.join(migrationsDir, file), 'utf8');
      await this.pg.transaction(async (tx) => {
        await tx.exec(sql);
        await tx.query('insert into learnhub_local.applied_migrations (name) values ($1)', [file]);
      });
      this.log(`applied migration ${file}`);
    }
  }

  private async loadCatalog(): Promise<void> {
    const { rows } = await this.pg.query<{
      table_name: string;
      column_name: string;
      data_type: string;
    }>(`
      select c.relname as table_name, a.attname as column_name,
             format_type(a.atttypid, a.atttypmod) as data_type
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      join pg_attribute a on a.attrelid = c.oid
      where n.nspname = 'public' and a.attnum > 0 and not a.attisdropped
        and c.relkind in ('r', 'v', 'p', 'm')
    `);
    const catalog: Catalog = new Map();
    for (const row of rows) {
      const baseType = row.data_type.replace(/\[\]$/, '');
      const info: ColumnInfo = {
        type: baseType,
        isArray: row.data_type.endsWith('[]'),
        isJson: baseType === 'jsonb' || baseType === 'json',
      };
      if (!catalog.has(row.table_name)) catalog.set(row.table_name, new Map());
      catalog.get(row.table_name)!.set(row.column_name, info);
    }
    this.catalog = catalog;

    const fnRows = await this.pg.query<{
      proname: string;
      argnames: string[] | null;
      argtypes: string[] | null;
    }>(`
      select p.proname,
             p.proargnames as argnames,
             array(select format_type(t, null) from unnest(p.proargtypes) as t) as argtypes
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public'
    `);
    this.functions = new Map(
      fnRows.rows.map((r) => [
        r.proname,
        { argNames: r.argnames ?? [], argTypes: r.argtypes ?? [] },
      ]),
    );
  }

  // -- identifier / value helpers -------------------------------------------
  private tableColumns(table: string): Map<string, ColumnInfo> {
    const cols = this.catalog.get(table);
    if (!cols) throw new Error(`Unknown table or view: ${table}`);
    return cols;
  }

  private assertColumn(table: string, column: string): ColumnInfo {
    const info = this.tableColumns(table).get(column);
    if (!info) throw new Error(`Unknown column: ${table}.${column}`);
    return info;
  }

  private selectList(table: string, columns: string): string {
    if (columns.trim() === '*') return '*';
    return columns
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean)
      .map((c) => {
        this.assertColumn(table, c);
        return `"${c}"`;
      })
      .join(', ');
  }

  /** Adds a parameter and returns its SQL placeholder with an explicit cast. */
  private param(
    params: unknown[],
    value: unknown,
    info: ColumnInfo | { type: string; isArray: boolean; isJson: boolean },
  ): string {
    const index = params.length + 1;
    if (info.isJson) {
      params.push(value === null || value === undefined ? null : JSON.stringify(value));
      return `$${index}::text::jsonb`;
    }
    if (info.isArray) {
      params.push(value ?? null);
      return `$${index}::${info.type}[]`;
    }
    params.push(value === undefined ? null : value);
    return `$${index}::${info.type}`;
  }

  private whereClause(table: string, filters: Filter[], params: unknown[]): string {
    if (filters.length === 0) return '';
    const parts = filters.map((f) => {
      const info = this.assertColumn(table, f.column);
      const col = `"${f.column}"`;
      switch (f.op) {
        case 'is':
          if (f.value === null) return `${col} is null`;
          return `${col} is ${f.value ? 'true' : 'false'}`;
        case 'in':
          return `${col} = any(${this.param(params, f.value, { ...info, isArray: true })})`;
        case 'contains':
          return `${col} @> ${this.param(params, f.value, { ...info, isArray: true })}`;
        case 'ilike':
          return `${col} ilike ${this.param(params, f.value, { type: 'text', isArray: false, isJson: false })}`;
        case 'eq':
          return `${col} = ${this.param(params, f.value, info)}`;
        case 'neq':
          return `${col} <> ${this.param(params, f.value, info)}`;
        case 'gt':
          return `${col} > ${this.param(params, f.value, info)}`;
        case 'gte':
          return `${col} >= ${this.param(params, f.value, info)}`;
        case 'lt':
          return `${col} < ${this.param(params, f.value, info)}`;
        case 'lte':
          return `${col} <= ${this.param(params, f.value, info)}`;
        default: {
          const exhaustive: never = f.op;
          throw new Error(`Unsupported filter: ${String(exhaustive)}`);
        }
      }
    });
    return ` where ${parts.join(' and ')}`;
  }

  private buildSql(d: QueryDescriptor): SqlBuild {
    const cols = this.tableColumns(d.table);
    const table = `public."${d.table}"`;
    const params: unknown[] = [];
    const returning = this.selectList(d.table, d.columns || '*');

    let sql: string;
    switch (d.op) {
      case 'select': {
        sql = `select ${returning} from ${table}`;
        sql += this.whereClause(d.table, d.filters, params);
        if (d.orders.length) {
          sql += ` order by ${d.orders
            .map((o) => {
              this.assertColumn(d.table, o.column);
              const nulls =
                o.nullsFirst === undefined ? '' : o.nullsFirst ? ' nulls first' : ' nulls last';
              return `"${o.column}" ${o.ascending ? 'asc' : 'desc'}${nulls}`;
            })
            .join(', ')}`;
        }
        if (d.limit !== undefined) {
          if (!Number.isInteger(d.limit) || d.limit < 0) throw new Error('Invalid limit');
          sql += ` limit ${d.limit}`;
        }
        if (d.offset !== undefined) {
          if (!Number.isInteger(d.offset) || d.offset < 0) throw new Error('Invalid offset');
          sql += ` offset ${d.offset}`;
        }
        break;
      }
      case 'insert':
      case 'upsert': {
        const values = d.values ?? [];
        if (values.length === 0) throw new Error('insert requires at least one row');
        const keys = Object.keys(values[0]);
        if (keys.length === 0) throw new Error('insert requires at least one column');
        keys.forEach((k) => this.assertColumn(d.table, k));
        const tuples = values.map((row) => {
          const placeholders = keys.map((k) => this.param(params, row[k], cols.get(k)!));
          return `(${placeholders.join(', ')})`;
        });
        sql = `insert into ${table} (${keys.map((k) => `"${k}"`).join(', ')}) values ${tuples.join(', ')}`;
        if (d.op === 'upsert') {
          const conflict = (d.onConflict ?? 'id')
            .split(',')
            .map((c) => c.trim())
            .filter(Boolean);
          conflict.forEach((c) => this.assertColumn(d.table, c));
          const updates = keys.filter((k) => !conflict.includes(k));
          sql += ` on conflict (${conflict.map((c) => `"${c}"`).join(', ')}) do update set `;
          sql += updates.length
            ? updates.map((k) => `"${k}" = excluded."${k}"`).join(', ')
            : `"${conflict[0]}" = excluded."${conflict[0]}"`;
        }
        sql += ` returning ${returning}`;
        break;
      }
      case 'update': {
        const patch = d.patch ?? {};
        const keys = Object.keys(patch);
        if (keys.length === 0) throw new Error('update requires at least one column');
        const sets = keys.map((k) => {
          const info = this.assertColumn(d.table, k);
          return `"${k}" = ${this.param(params, patch[k], info)}`;
        });
        sql = `update ${table} set ${sets.join(', ')}`;
        sql += this.whereClause(d.table, d.filters, params);
        sql += ` returning ${returning}`;
        break;
      }
      case 'delete': {
        sql = `delete from ${table}`;
        sql += this.whereClause(d.table, d.filters, params);
        sql += ` returning ${returning}`;
        break;
      }
      default: {
        const exhaustive: never = d.op;
        throw new Error(`Unsupported op: ${String(exhaustive)}`);
      }
    }
    return { sql, params };
  }

  private async asUser<R>(userId: string, fn: (tx: PGlite) => Promise<R>): Promise<R> {
    if (!UUID_RE.test(userId)) throw new Error('Invalid user id');
    return this.pg.transaction(async (tx) => {
      await tx.exec(
        `set local role authenticated; set local request.jwt.claim.sub = '${userId}';`,
      );
      return fn(tx as unknown as PGlite);
    });
  }

  async query<T>(descriptor: QueryDescriptor, userId: string): Promise<DbResult<T>> {
    try {
      const { sql, params } = this.buildSql(descriptor);
      const result = await this.asUser(userId, (tx) => tx.query(sql, params));
      return {
        data: normalizeRows<T>(result.rows as Record<string, unknown>[], result.fields),
        error: null,
      };
    } catch (error) {
      return { data: null, error: toDbError(error) };
    }
  }

  async rpc<T>(
    fn: string,
    args: Record<string, unknown>,
    userId: string,
  ): Promise<DbResult<T>> {
    try {
      const info = this.functions.get(fn);
      if (!info) throw new Error(`Unknown function: ${fn}`);
      const params: unknown[] = [];
      const placeholders = info.argTypes.map((type, i) => {
        const name = info.argNames[i];
        const value = args[name];
        const baseType = type.replace(/\[\]$/, '');
        return this.param(params, value === undefined ? null : value, {
          type: baseType,
          isArray: type.endsWith('[]'),
          isJson: baseType === 'jsonb' || baseType === 'json',
        });
      });
      const sql = `select * from public."${fn}"(${placeholders.join(', ')})`;
      const result = await this.asUser(userId, (tx) => tx.query(sql, params));
      return {
        data: normalizeRows<T>(result.rows as Record<string, unknown>[], result.fields),
        error: null,
      };
    } catch (error) {
      return { data: null, error: toDbError(error) };
    }
  }

  /** Drops and recreates the public schema, then re-applies every migration. */
  async reset(options: SqlEngineOptions): Promise<void> {
    await this.pg.exec('drop schema if exists public cascade; create schema public;');
    await this.pg.exec('delete from learnhub_local.applied_migrations;');
    await this.bootstrap(options);
    this.log('database reset complete');
  }

  async close(): Promise<void> {
    await this.pg.close();
  }
}

function toDbError(error: unknown): { message: string; code?: string; details?: string } {
  const err = error as { message?: string; code?: string; detail?: string };
  const message = err?.message ?? 'Unknown database error';
  const code = err?.code;
  if (code === '23505') {
    return { message: 'Bản ghi đã tồn tại (vi phạm ràng buộc duy nhất).', code, details: err.detail };
  }
  if (code === '23503') {
    return { message: 'Tham chiếu không hợp lệ tới bản ghi khác.', code, details: err.detail };
  }
  if (code === '23514') {
    return { message: 'Dữ liệu không thoả ràng buộc kiểm tra của bảng.', code, details: err.detail };
  }
  if (code === '42501') {
    return { message: 'Không có quyền thực hiện thao tác này.', code, details: err.detail };
  }
  return { message, code, details: err?.detail };
}
