import { describe, it, expect } from 'vitest';
import { OpenQuestionService } from '@application/oracle/open-question-service';
import { TableService } from '@application/tables/table-service';
import { DiceService } from '@application/dice/dice-service';
import { TableLibrary } from '@infrastructure/content/table-library';
import { SequenceRandomSource } from '../../fixtures/application-dependencies';
const manual = { mode: 'manual', values: [1] } as const;
function setup() {
  const library = new TableLibrary();
  const imported = library.importJson(
    JSON.stringify({
      schemaVersion: 1,
      id: 'test',
      version: 1,
      title: 'Synthetic',
      classification: 'custom',
      tables: [
        {
          id: 'test.words',
          version: 1,
          title: 'Words',
          category: 'Oracle',
          source: 'Synthetic fixture',
          expression: { count: 1, sides: 6, modifier: 0 },
          entries: [
            { id: 'a', min: 1, max: 3, text: 'Alpha' },
            { id: 'b', min: 4, max: 6, text: 'Beta' },
          ],
        },
      ],
    }),
  );
  expect(imported.ok).toBe(true);
  return new OpenQuestionService(
    library,
    new TableService(new DiceService(new SequenceRandomSource([6]))),
  );
}
const request = { tableId: 'test.words', dice: manual };
function ask(service: OpenQuestionService) {
  const result = service.ask('What?', [request]);
  if (!result.ok) throw new Error(result.error.message);
  return result.value;
}
describe('Open Questions', () => {
  it('resolves manual prompts', () => {
    expect(ask(setup()).prompts[0]?.attempts[0]?.entry.text).toBe('Alpha');
  });
  it('rejects blank questions', () => {
    expect(setup().ask(' ', [request]).ok).toBe(false);
  });
  it('rejects missing tables', () => {
    expect(setup().ask('What?', [{ ...request, tableId: 'missing' }]).ok).toBe(
      false,
    );
  });
  it('rejects empty requests', () => {
    expect(setup().ask('What?', []).ok).toBe(false);
  });
  it('adds prompts without replacing originals', () => {
    const service = setup();
    const original = ask(service);
    const next = service.add(original, [request]);
    expect(next.ok && next.value.prompts.length).toBe(2);
    expect(original.prompts.length).toBe(1);
  });
  it('retains previous attempts when rerolling', () => {
    const service = setup();
    const original = ask(service);
    const next = service.reroll(original, 0, { mode: 'automatic' });
    expect(
      next.ok && next.value.prompts[0]?.attempts.map((a) => a.entry.text),
    ).toEqual(['Alpha', 'Beta']);
    expect(original.prompts[0]?.attempts.length).toBe(1);
  });
  it('rejects invalid prompt index', () => {
    const service = setup();
    expect(service.reroll(ask(service), 2, manual).ok).toBe(false);
  });
  it('keeps interpretation separate', () => {
    const service = setup();
    const original = ask(service);
    const next = service.interpret(original, 'A clue');
    expect(next.ok && next.value).toEqual({
      ...original,
      interpretation: 'A clue',
    });
  });
});
