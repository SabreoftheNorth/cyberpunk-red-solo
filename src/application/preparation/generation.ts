import type { ClosedQuestionInput } from '@domain/oracle/index';
import type { Step } from '@domain/tables/snapshots';
import { snapshot } from '@domain/narrative/snapshot';
import type { RollId, RollPayload } from '../gameplay/roll-history';
import type {
  TableRollInput,
  EntryInput,
  FollowInput,
} from '../tables/table-service';
import { availability, detailChoice } from './content';
import type { TableChoice, Selector } from './content';
import type { Scope, PreparationDependencies } from './contracts';
import { attempt, checkScope, evidence, fail, read } from './operations';

type Prompt = { choice: TableChoice; dice: TableRollInput };
export type GenerationRequest =
  | { type: 'lookup'; choice: TableChoice; input: EntryInput }
  | { type: 'detail'; previous: RollId; role: Selector; input: EntryInput }
  | { type: 'follow'; previous: RollId; input: FollowInput }
  | { type: 'first-middle'; dice: TableRollInput }
  | { type: 'closed'; question: ClosedQuestionInput; dice: TableRollInput }
  | { type: 'open'; question: string; prompts: readonly Prompt[] }
  | { type: 'add'; previous: RollId; prompts: readonly Prompt[] }
  | { type: 'reroll'; previous: RollId; index: number; dice: TableRollInput }
  | {
      type: 'prompt-follow';
      previous: RollId;
      index: number;
      input: FollowInput;
    };

async function resolve(
  d: PreparationDependencies,
  scope: Scope,
  q: GenerationRequest,
): Promise<RollPayload> {
  const { gameplay: g, tableLibrary: l, tableService: t, openQuestions: o } = d;
  function checkDice(input: TableRollInput) {
    if (input.mode !== 'manual' && input.mode !== 'automatic')
      fail('Choose manual or automatic dice.');
  }
  if ('dice' in q) checkDice(q.dice);
  if ('prompts' in q) for (const prompt of q.prompts) checkDice(prompt.dice);
  if ('input' in q && q.input.mode !== 'selected') {
    if (q.input.mode === 'skip') {
      if (q.type !== 'follow' && q.type !== 'prompt-follow')
        fail('Only a follow-up can be skipped.');
    } else checkDice(q.input);
  }
  const prompts = (input: readonly Prompt[]) =>
    input.map(({ choice, dice }) => ({
      tableId: read(availability(l, choice)).definition.id,
      dice,
    }));
  switch (q.type) {
    case 'lookup':
      return {
        kind: 'table',
        result: read(
          t.start(l, read(availability(l, q.choice)).definition.id, q.input),
        ),
      };
    case 'open':
      return {
        kind: 'open',
        result: read(o.ask(q.question, prompts(q.prompts))),
      };
    case 'closed': {
      if (q.dice.mode === 'manual') {
        const die = read(
          g.dice.manual({ count: 1, sides: 100, modifier: 0 }, q.dice.values),
        );
        return {
          kind: 'closed',
          result: read(g.oracle.manual(q.question, die.total)),
        };
      }
      return { kind: 'closed', result: read(g.oracle.roll(q.question)) };
    }
    case 'first-middle': {
      const expr = { count: 1, sides: 6 as const, modifier: 0 };
      return {
        kind: 'dice',
        result: read(
          q.dice.mode === 'automatic'
            ? g.dice.roll(expr)
            : g.dice.manual(expr, q.dice.values),
        ),
      };
    }
  }
  const [previous] = await evidence(d, scope, [q.previous]);
  if (q.type === 'detail' || q.type === 'follow') {
    if (previous?.kind !== 'table')
      fail('A previous table lookup is required.');
    if (q.type === 'detail') {
      const target = read(detailChoice(l, q.role, previous.result));
      return {
        kind: 'table',
        result: read(t.start(l, target.definition.id, q.input)),
      };
    }
    return {
      kind: 'table',
      result: read(t.follow<Step>(l, previous.result, q.input)),
    };
  }
  if (previous?.kind !== 'open') fail('An Open Question is required.');
  switch (q.type) {
    case 'add':
      return {
        kind: 'open',
        result: read(o.add(previous.result, prompts(q.prompts))),
      };
    case 'reroll':
      return {
        kind: 'open',
        result: read(o.reroll(previous.result, q.index, q.dice)),
      };
    case 'prompt-follow':
      return {
        kind: 'open',
        result: read(o.follow(previous.result, q.index, q.input)),
      };
  }
}

// Keep the prepared operation until save succeeds. Retry only save(), never resolve().
export function prepareGeneration(
  d: PreparationDependencies,
  scope: Scope,
  request: GenerationRequest,
) {
  const q = snapshot(request);
  return attempt(async () => {
    await checkScope(d, scope);
    const record = snapshot(
      d.gameplay.prepare(await resolve(d, scope, q), scope),
    );
    return {
      record,
      save: () => attempt(async () => read(await d.gameplay.save(record))),
    };
  });
}
