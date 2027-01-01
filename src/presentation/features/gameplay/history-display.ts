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
        .map((p) => p.attempts.at(-1)?.entry.text)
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
      return r.result.entry.text;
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
      return r.result.table.title;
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
    kindLabels[r.kind],
  ];
  if (r.kind === 'open')
    for (const p of r.result.prompts) {
      fields.push(p.packId);
      for (const a of p.attempts)
        fields.push(a.table.title, a.entry.text, a.table.source);
    }
  if (r.kind === 'table') fields.push(r.result.table.source);
  return fields.some((value) => value.toLowerCase().includes(term));
}
