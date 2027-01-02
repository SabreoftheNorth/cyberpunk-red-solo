import { createDomainError, failure, success } from '@domain/shared';
import type { Result } from '@domain/shared';
import type { DiceExpression } from '@domain/dice/index';
import { resolveDice } from '@domain/dice/index';
import type {
  Beat,
  BeatChart,
  BeatType,
  FirstMiddleDecision,
  MiddleBeat,
  Placement,
  BeatAlternative,
} from './beat-chart.types';

// Single Player Mode pp. 74–75. A 10 on these tables is an ordinary total.
export function beatExpression(type: BeatType): DiceExpression {
  return { count: 1, sides: isMiddle(type) ? 100 : 10, modifier: 0 };
}
export function isMiddle(type: BeatType): type is MiddleBeat {
  return type === 'development' || type === 'cliffhanger';
}
function opposite(type: MiddleBeat): MiddleBeat {
  return type === 'development' ? 'cliffhanger' : 'development';
}

// Core p. 395. This is pacing advice, independent of the solo die or coin.
export function corePacing(activity: 'active' | 'cerebral'): MiddleBeat {
  return activity === 'active' ? 'development' : 'cliffhanger';
}

// SPM pp. 28–29. Consume a supplied observation, never draw randomness here.
export function firstMiddleBeat(
  choice: FirstMiddleDecision,
): Result<MiddleBeat> {
  if (
    choice?.method === 'coin' &&
    (choice.face === 'heads' || choice.face === 'tails')
  )
    return success(choice.face === 'heads' ? 'cliffhanger' : 'development');
  if (choice?.method === 'd6') {
    const roll = resolveDice(
      { count: 1, sides: 6, modifier: 0 },
      [choice.value],
      choice.origin,
    );
    if (!roll.ok) return roll;
    return success(roll.value.total % 2 === 1 ? 'cliffhanger' : 'development');
  }
  return failure(
    createDomainError(
      'VALIDATION_ERROR',
      'Supply a d6 reading or a coin face.',
    ),
  );
}

// Core p. 398 and SPM p. 74. A redirect stays inside the opening position.
export function pendingHookFollowUp(alt: BeatAlternative): MiddleBeat | null {
  if (
    alt.followUp ||
    alt.source.kind !== 'table' ||
    alt.source.lookup.role !== 'hook'
  )
    return null;
  const { entry } = alt.source.lookup.record.result;
  return entry.min === 8
    ? 'cliffhanger'
    : entry.min === 9
      ? 'development'
      : null;
}

function follows(
  previous: BeatType | undefined,
  placement: Placement,
): boolean {
  const { type } = placement;
  const first = placement.mode === 'guided' ? placement.first : undefined;
  if (first !== undefined) {
    const decision = firstMiddleBeat(first);
    return previous === 'hook' && decision.ok && decision.value === type;
  }
  if (!previous) return type === 'hook';
  if (previous === 'resolution') return false;
  if (previous === 'climax') return type === 'resolution';
  if (type === 'climax') return true;
  if (previous === 'hook')
    return placement.mode === 'authored' && isMiddle(type);
  return type === opposite(previous);
}
export function canAppend(chart: BeatChart, placement: Placement): boolean {
  return (
    placement.mode === 'authored' ||
    follows(chart.beats.at(-1)?.placement.type, placement)
  );
}

// Planning follows positions, not play status. Report deviations after player
// reordering without rewriting prior rolls or forcing a new decision.
export function chartGuidance(chart: BeatChart) {
  const deviations: Beat['id'][] = [];
  let previous: BeatType | undefined;
  let middleCount = 0;
  let alternating = 0;
  let threeCyclesReached = false;
  for (const beat of chart.beats) {
    if (!follows(previous, beat.placement)) deviations.push(beat.id);
    const type = beat.placement.type;
    if (isMiddle(type)) {
      middleCount++;
      alternating =
        previous && isMiddle(previous) && type !== previous
          ? alternating + 1
          : 1;
      if (alternating >= 6) threeCyclesReached = true;
    } else alternating = 0;
    previous = type;
  }
  const next =
    previous === undefined
      ? 'hook'
      : previous === 'hook'
        ? 'first-middle'
        : isMiddle(previous)
          ? opposite(previous)
          : previous === 'climax'
            ? 'resolution'
            : null;
  return {
    next,
    canChooseClimax: previous === 'hook' || (!!previous && isMiddle(previous)),
    middleCount,
    threeCyclesReached,
    deviations,
  } as const;
}
