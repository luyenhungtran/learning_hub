import type { SupabaseClient } from '@supabase/supabase-js';
import type { DbExecutor, DbResult, Filter, QueryDescriptor } from './types';

type AnyPostgrestBuilder = {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  [key: string]: any;
};

function applyFilters(builder: AnyPostgrestBuilder, filters: Filter[]): AnyPostgrestBuilder {
  let b = builder;
  for (const f of filters) {
    switch (f.op) {
      case 'eq':
        b = b.eq(f.column, f.value);
        break;
      case 'neq':
        b = b.neq(f.column, f.value);
        break;
      case 'gt':
        b = b.gt(f.column, f.value);
        break;
      case 'gte':
        b = b.gte(f.column, f.value);
        break;
      case 'lt':
        b = b.lt(f.column, f.value);
        break;
      case 'lte':
        b = b.lte(f.column, f.value);
        break;
      case 'ilike':
        b = b.ilike(f.column, f.value);
        break;
      case 'in':
        b = b.in(f.column, f.value as unknown[]);
        break;
      case 'is':
        b = b.is(f.column, f.value as null | boolean);
        break;
      case 'contains':
        b = b.contains(f.column, f.value as unknown[]);
        break;
      default: {
        const exhaustive: never = f.op;
        throw new Error(`Unsupported filter op: ${String(exhaustive)}`);
      }
    }
  }
  return b;
}

/** Adapts the shared query descriptor to supabase-js / PostgREST. */
export function createSupabaseExecutor(client: SupabaseClient): DbExecutor {
  return {
    kind: 'supabase',
    async query<T>(d: QueryDescriptor): Promise<DbResult<T>> {
      let builder: AnyPostgrestBuilder;
      const from = client.from(d.table) as AnyPostgrestBuilder;

      switch (d.op) {
        case 'select':
          builder = from.select(d.columns);
          break;
        case 'insert':
          builder = from.insert(d.values ?? []).select(d.columns);
          break;
        case 'upsert':
          builder = from
            .upsert(d.values ?? [], d.onConflict ? { onConflict: d.onConflict } : undefined)
            .select(d.columns);
          break;
        case 'update':
          builder = from.update(d.patch ?? {}).select(d.columns);
          break;
        case 'delete':
          builder = from.delete().select(d.columns);
          break;
        default: {
          const exhaustive: never = d.op;
          throw new Error(`Unsupported op: ${String(exhaustive)}`);
        }
      }

      builder = applyFilters(builder, d.filters);
      for (const o of d.orders) {
        builder = builder.order(o.column, {
          ascending: o.ascending,
          ...(o.nullsFirst === undefined ? {} : { nullsFirst: o.nullsFirst }),
        });
      }
      if (d.limit !== undefined) {
        const from = d.offset ?? 0;
        builder = builder.range(from, from + d.limit - 1);
      } else if (d.offset !== undefined) {
        builder = builder.range(d.offset, d.offset + 999);
      }

      const { data, error } = await builder;
      if (error) {
        return {
          data: null,
          error: {
            message: error.message,
            code: error.code,
            details: error.details,
            hint: error.hint,
          },
        };
      }
      return { data: (data ?? []) as T, error: null };
    },

    async rpc<T>(fn: string, args: Record<string, unknown>): Promise<DbResult<T>> {
      const { data, error } = await client.rpc(fn, args);
      if (error) {
        return {
          data: null,
          error: { message: error.message, code: error.code, details: error.details },
        };
      }
      return { data: data as T, error: null };
    },
  };
}
