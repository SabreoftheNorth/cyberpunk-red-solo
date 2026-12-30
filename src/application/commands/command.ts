import type { ExecutionContext } from '@application/shared/execution-context';

import type { ApplicationResult } from '@application/shared/application-result';

export interface Command<Type extends string = string, Payload = unknown> {
  readonly type: Type;
  readonly payload: Payload;
}

export interface CommandHandler<
  TCommand extends Command,
  TOutput,
  TContext extends ExecutionContext = ExecutionContext,
> {
  execute(
    command: TCommand,
    context: TContext,
  ): Promise<ApplicationResult<TOutput>>;
}

export function createCommand<const Type extends string, Payload>(
  type: Type,
  payload: Payload,
): Command<Type, Payload> {
  return {
    type,
    payload,
  };
}

export async function executeCommand<
  TCommand extends Command,
  TOutput,
  TContext extends ExecutionContext,
>(
  handler: CommandHandler<TCommand, TOutput, TContext>,
  command: TCommand,
  context: TContext,
): Promise<ApplicationResult<TOutput>> {
  return handler.execute(command, context);
}
