import type {
  DbExecutor,
  DbResult,
  Filter,
  FilterOp,
  QueryDescriptor,
} from './types';

/**
 * Chainable, thenable query builder.
 *
 * Deliberately mirrors the subset of the supabase-js / PostgREST API the app
 * needs, so switching backends is a configuration change, not a rewrite.
 *
 * Every statement returns rows (mutations use RETURNING *), which keeps the
 * builder small and removes the `.select()`-after-insert footgun.
 */
export class Query<Row, Insert = Partial<Row>, Update = Partial<Row>>
  implements PromiseLike<DbResult<Row[]>>
{
  private descriptor: QueryDescriptor;

  constructor(
    private readonly executor: DbExecutor,
    table: string,
  ) {
    this.descriptor = {
      table,
      op: 'select',
      columns: '*',
      filters: [],
      orders: [],
    };
  }

  // -- statement kinds ------------------------------------------------------
  select(columns = '*'): this {
    this.descriptor.columns = columns;
    if (this.descriptor.op === 'select') this.descriptor.op = 'select';
    return this;
  }

  insert(values: Insert | Insert[]): this {
    this.descriptor.op = 'insert';
    this.descriptor.values = (Array.isArray(values) ? values : [values]) as Record<
      string,
      unknown
    >[];
    return this;
  }

  upsert(values: Insert | Insert[], options?: { onConflict?: string }): this {
    this.descriptor.op = 'upsert';
    this.descriptor.values = (Array.isArray(values) ? values : [values]) as Record<
      string,
      unknown
    >[];
    this.descriptor.onConflict = options?.onConflict;
    return this;
  }

  update(patch: Update): this {
    this.descriptor.op = 'update';
    this.descriptor.patch = patch as Record<string, unknown>;
    return this;
  }

  delete(): this {
    this.descriptor.op = 'delete';
    return this;
  }

  // -- filters --------------------------------------------------------------
  private addFilter(column: string, op: FilterOp, value: unknown): this {
    const filter: Filter = { column, op, value };
    this.descriptor.filters.push(filter);
    return this;
  }

  eq(column: string, value: unknown): this {
    return this.addFilter(column, 'eq', value);
  }
  neq(column: string, value: unknown): this {
    return this.addFilter(column, 'neq', value);
  }
  gt(column: string, value: unknown): this {
    return this.addFilter(column, 'gt', value);
  }
  gte(column: string, value: unknown): this {
    return this.addFilter(column, 'gte', value);
  }
  lt(column: string, value: unknown): this {
    return this.addFilter(column, 'lt', value);
  }
  lte(column: string, value: unknown): this {
    return this.addFilter(column, 'lte', value);
  }
  ilike(column: string, pattern: string): this {
    return this.addFilter(column, 'ilike', pattern);
  }
  in(column: string, values: readonly unknown[]): this {
    return this.addFilter(column, 'in', [...values]);
  }
  is(column: string, value: null | boolean): this {
    return this.addFilter(column, 'is', value);
  }
  contains(column: string, values: readonly unknown[]): this {
    return this.addFilter(column, 'contains', [...values]);
  }

  // -- shaping --------------------------------------------------------------
  order(column: string, options?: { ascending?: boolean; nullsFirst?: boolean }): this {
    this.descriptor.orders.push({
      column,
      ascending: options?.ascending ?? true,
      nullsFirst: options?.nullsFirst,
    });
    return this;
  }

  limit(count: number): this {
    this.descriptor.limit = count;
    return this;
  }

  range(from: number, to: number): this {
    this.descriptor.offset = from;
    this.descriptor.limit = to - from + 1;
    return this;
  }

  // -- execution ------------------------------------------------------------
  private run(): Promise<DbResult<Row[]>> {
    return this.executor.query<Row[]>(this.descriptor);
  }

  then<TResult1 = DbResult<Row[]>, TResult2 = never>(
    onfulfilled?: ((value: DbResult<Row[]>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    return this.run().then(onfulfilled, onrejected);
  }

  /** Exactly one row expected; errors when the result is empty. */
  single(): PromiseLike<DbResult<Row>> {
    return new SingleResult<Row>(this.run(), 'single');
  }

  /** Zero or one row; `data` is null when nothing matched. */
  maybeSingle(): PromiseLike<DbResult<Row | null>> {
    return new SingleResult<Row | null>(this.run(), 'maybe');
  }
}

class SingleResult<T> implements PromiseLike<DbResult<T>> {
  constructor(
    private readonly source: Promise<DbResult<unknown[]>>,
    private readonly mode: 'single' | 'maybe',
  ) {}

  then<TResult1 = DbResult<T>, TResult2 = never>(
    onfulfilled?: ((value: DbResult<T>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    return this.source
      .then((result): DbResult<T> => {
        if (result.error) return { data: null, error: result.error };
        const rows = result.data ?? [];
        if (rows.length === 0) {
          if (this.mode === 'maybe') return { data: null, error: null };
          return {
            data: null,
            error: {
              message: 'Không tìm thấy bản ghi yêu cầu.',
              code: 'PGRST116',
            },
          };
        }
        return { data: rows[0] as T, error: null };
      })
      .then(onfulfilled, onrejected);
  }
}
