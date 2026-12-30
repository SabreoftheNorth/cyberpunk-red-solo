import type { ExecutionContext } from '@application/shared/execution-context';

import type { ApplicationResult } from '@application/shared/application-result';

export interface Query<Type extends string = string, Parameters = unknown> {
  readonly type: Type;
  readonly parameters: Parameters;
}

export interface QueryHandler<
  TQuery extends Query,
  TOutput,
  TContext extends ExecutionContext = ExecutionContext,
> {
  execute(
    query: TQuery,
    context: TContext,
  ): Promise<ApplicationResult<TOutput>>;
}

export function createQuery<const Type extends string, Parameters>(
  type: Type,
  parameters: Parameters,
): Query<Type, Parameters> {
  return {
    type,
    parameters,
  };
}

export async function executeQuery<
  TQuery extends Query,
  TOutput,
  TContext extends ExecutionContext,
>(
  handler: QueryHandler<TQuery, TOutput, TContext>,
  query: TQuery,
  context: TContext,
): Promise<ApplicationResult<TOutput>> {
  return handler.execute(query, context);
}
