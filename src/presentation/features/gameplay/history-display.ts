import type { Resolution } from '@application/tables/resolution';
import { lastStep } from '@application/tables/resolution';
import type { RollRecord } from '@application/gameplay/roll-history';
import { interpretationOf } from '@application/gameplay/roll-history';
export const kindLabels = {
  open: 'Open',
  closed: 'Closed',
  dv: 'Skill check',
  opposed: 'Opposed',
  dice: 'Dice',
  table: 'Table',
};
export function outcome(r: RollRecord) {
  switch (r.kind) {
    case 'open':
      return r.result.prompts
        .map((p) => {
          const a = p.attempts.at(-1);
          return a && lastStep(a).entry.text;
        })
        .join(' · ');
    case 'closed':
      return r.result.outcome.replaceAll('-', ' ');
    case 'dv':
      return r.result.succeeded ? 'Success' : 'Failure';
    case 'opposed':
      return r.result.winner + ' wins';
    case 'dice':
      return String(r.result.total);
    case 'table':
      return lastStep(r.result).entry.text;
  }
}
export function topic(r: RollRecord) {
  switch (r.kind) {
    case 'dv':
      return r.result.check.total + ' vs DV ' + r.result.dv;
    case 'opposed':
      return r.result.attacker.total + ' vs ' + r.result.defender.total;
    case 'dice':
      return r.result.expression.count + 'd' + r.result.expression.sides;
    case 'table':
      return r.result.table.title + (r.result.roll ? '' : ' · Player-selected');
    default:
      return r.result.question;
  }
}
export function matches(r: RollRecord, query: string) {
  const term = query.trim().toLowerCase();
  if (!term) return true;
  const fields = [
    topic(r),
    outcome(r),
    interpretationOf(r),
    r.suggestion ?? '',
    r.disposition ?? '',
    kindLabels[r.kind],
  ];
  function index(a: Resolution) {
    if (a.pack)
      fields.push(a.pack.packTitle, a.pack.packId, a.pack.classification);
    for (const step of [a, ...(a.steps ?? [])])
      fields.push(
        step.table.title,
        step.entry.text,
        step.table.source,
        step.roll?.origin ?? 'Player-selected',
      );
  }
  if (r.kind === 'open')
    for (const p of r.result.prompts) {
      fields.push(p.packId);
      for (const a of p.attempts) index(a);
    }
  if (r.kind === 'table') index(r.result);
  return fields.some((value) => value.toLowerCase().includes(term));
}
