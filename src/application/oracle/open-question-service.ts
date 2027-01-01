import { samePack } from '@application/tables/resolution';
import type { Resolution } from '@application/tables/resolution';
import type { FollowInput } from '@application/tables/table-service';
import type {
  ContentLibrary,
  ContentClassification,
} from '@application/tables/content-library.port';
import type {
  TableService,
  TableRollInput,
} from '@application/tables/table-service';
import type { TableResult } from '@domain/tables/index';
import {
  applicationFailure,
  applicationSuccess,
} from '@application/shared/application-result';
import type { ApplicationResult } from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';

export interface PromptRequest {
  readonly tableId: string;
  readonly dice: TableRollInput;
}
export interface OraclePrompt {
  readonly packId: string;
  readonly classification: ContentClassification;
  readonly attempts: readonly Resolution<TableResult>[];
}
export interface OpenQuestionResult {
  readonly question: string;
  readonly prompts: readonly OraclePrompt[];
  readonly interpretation: string;
}
const invalid = (message: string) =>
  applicationFailure(createApplicationError('VALIDATION_ERROR', message));
export class OpenQuestionService {
  constructor(
    private readonly library: ContentLibrary,
    private readonly tables: TableService,
  ) {}
  private generate(
    requests: readonly PromptRequest[],
  ): ApplicationResult<readonly OraclePrompt[]> {
    if (requests.length < 1 || requests.length > 100)
      return invalid('Select 1–100 prompts.');
    const selected = [];
    for (const request of requests) {
      const table = this.library.get(request.tableId);
      if (!table) return invalid('Unknown table: ' + request.tableId);
      selected.push({ table, dice: request.dice });
    }
    const results = this.tables.rollMany(
      selected.map(({ table, dice }) => ({ table: table.definition, dice })),
    );
    if (!results.ok) return results;
    const prompts: OraclePrompt[] = [];
    for (const [index, result] of results.value.entries()) {
      const selection = selected[index];
      if (!selection) return invalid('Missing table selection.');
      const resolved = this.tables.complete(
        this.library,
        selection.table,
        result,
      );
      if (!resolved.ok) return resolved;
      prompts.push({
        packId: selection.table.packId,
        classification: selection.table.classification,
        attempts: [resolved.value],
      });
    }
    return applicationSuccess(prompts);
  }
  ask(
    question: string,
    requests: readonly PromptRequest[],
  ): ApplicationResult<OpenQuestionResult> {
    if (
      typeof question !== 'string' ||
      !question.trim() ||
      question.trim().length > 10000
    )
      return invalid('Invalid open question.');
    const prompts = this.generate(requests);
    return prompts.ok
      ? applicationSuccess({
          question: question.trim(),
          prompts: prompts.value,
          interpretation: '',
        })
      : prompts;
  }
  add(
    previous: OpenQuestionResult,
    requests: readonly PromptRequest[],
  ): ApplicationResult<OpenQuestionResult> {
    if (previous.prompts.length + requests.length > 100)
      return invalid('Prompt limit reached.');
    const prompts = this.generate(requests);
    return prompts.ok
      ? applicationSuccess({
          ...previous,
          prompts: [...previous.prompts, ...prompts.value],
        })
      : prompts;
  }
  reroll(
    previous: OpenQuestionResult,
    index: number,
    dice: TableRollInput,
  ): ApplicationResult<OpenQuestionResult> {
    const prompt = previous.prompts[index];
    const original = prompt?.attempts[0];
    if (
      !Number.isSafeInteger(index) ||
      !prompt ||
      !original ||
      prompt.attempts.length >= 100
    )
      return invalid('Invalid prompt or attempt limit reached.');
    const table = this.library.get(original.table.id);
    if (
      !table ||
      table.packId !== prompt.packId ||
      table.classification !== prompt.classification ||
      !samePack(table, original.pack) ||
      table.definition.version !== original.table.version
    )
      return invalid('Original table version unavailable.');
    const result = this.tables.roll(table.definition, dice);
    if (!result.ok) return result;
    const resolved = this.tables.complete(this.library, table, result.value);
    if (!resolved.ok) return resolved;
    return applicationSuccess({
      ...previous,
      prompts: previous.prompts.map((item, i) =>
        i === index
          ? { ...item, attempts: [...item.attempts, resolved.value] }
          : item,
      ),
    });
  }
  follow(
    previous: OpenQuestionResult,
    index: number,
    input: FollowInput,
  ): ApplicationResult<OpenQuestionResult> {
    const attempt = previous.prompts[index]?.attempts.at(-1);
    if (!Number.isSafeInteger(index) || !attempt)
      return invalid('Unknown prompt.');
    const next = this.tables.follow<TableResult>(this.library, attempt, input);
    if (!next.ok) return next;
    return applicationSuccess({
      ...previous,
      prompts: previous.prompts.map((p, i) =>
        i === index
          ? { ...p, attempts: [...p.attempts.slice(0, -1), next.value] }
          : p,
      ),
    });
  }
  interpret(
    previous: OpenQuestionResult,
    text: string,
  ): ApplicationResult<OpenQuestionResult> {
    if (typeof text !== 'string' || text.length > 10000)
      return invalid('Invalid interpretation.');
    return applicationSuccess({ ...previous, interpretation: text });
  }
}
