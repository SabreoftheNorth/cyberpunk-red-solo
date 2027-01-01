import type { CheckInput } from '@domain/checks/index';
import type { CheckDraft as Draft } from './gameplay-session';
export function number(value: string) {
  return value.trim() ? Number(value) : NaN;
}
export function check(d: Draft): CheckInput {
  return {
    stat: number(d.stat),
    skill: number(d.skill),
    luckAvailable: number(d.luckAvailable),
    luckSpent: number(d.luckSpent),
    complementary: d.complementary,
    extraTime: d.extraTime,
    modifiers: d.modifiers.map((m) => ({
      label: m.label,
      value: number(m.value),
    })),
  };
}
export function needsExtra(parsed: number) {
  return parsed === 1 || parsed === 10;
}
