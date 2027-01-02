import { useState } from 'react';
import { Button } from '@presentation/components/ui';
import { useBuilder } from './session';
import { SCENE_LIMITS } from '@domain/narrative/scenes';
import { MISSION_CATEGORIES, MISSION_LIMITS } from '@domain/narrative/missions';
import type { Chapter } from '@domain/narrative/chapters';
import type {
  DraftDetails,
  SuggestionField,
} from '@domain/narrative/mission-builder';
import { suggestedEbPerPerson } from '@domain/narrative/mission-builder';
import { fields } from './session';
export function Brief({
  locked,
  data: d,
  edit,
  chapters,
}: {
  locked: boolean;
  data: DraftDetails;
  edit: (v: Partial<DraftDetails>) => void;
  chapters: readonly Chapter[];
}) {
  const { ids } = useBuilder();
  const [tab, setTab] = useState('Brief');
  function field(k: SuggestionField, placeholder = '', rows = 0) {
    const props = {
      className: 'ui-control',
      value: d[k],
      placeholder,
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => edit({ [k]: e.target.value }),
    };
    return (
      <label>
        {fields[k]}
        {rows ? <textarea rows={rows} {...props} /> : <input {...props} />}
      </label>
    );
  }
  return (
    <section className="mb-pane">
      <div className="mb-tabs">
        {['Brief', 'Objectives', 'Payment', 'Notes'].map((t) => (
          <Button
            key={t}
            size="sm"
            variant="ghost"
            aria-pressed={tab === t}
            onClick={() => setTab(t)}
          >
            {t}
            {t === 'Objectives' && d.objectives.length
              ? ' · ' + d.objectives.length
              : ''}
          </Button>
        ))}
      </div>
      <fieldset disabled={locked} className="mb-body">
        {tab === 'Brief' && (
          <>
            <div className="mb-pair title-pair">
              {field('title', 'Untitled mission')}
              <label>
                Category
                <select
                  className="ui-control"
                  value={d.category ?? ''}
                  onChange={(e) =>
                    edit({
                      category:
                        MISSION_CATEGORIES.find((v) => v === e.target.value) ??
                        null,
                    })
                  }
                >
                  <option value="">Undecided</option>
                  {MISSION_CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="mb-pair">
              {field('employer', 'Who needs the crew?')}
              {field('missionType', 'What’s the job?')}
            </div>
            {field('focus', 'Person, place or object at the center of the job')}
            {field('specifics', 'What needs to happen?', 2)}
            {field('summary', 'The pitch to the crew', 2)}
            {!!chapters.length && (
              <label>
                Chapter
                <select
                  className="ui-control"
                  value={d.chapterId ?? ''}
                  onChange={(e) =>
                    edit({
                      chapterId:
                        chapters.find((c) => c.id === e.target.value)?.id ??
                        null,
                    })
                  }
                >
                  <option value="">No chapter</option>
                  {chapters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </>
        )}
        {tab === 'Payment' && (
          <>
            <div className="mb-pair">
              <label>
                Job difficulty
                <select
                  className="ui-control"
                  value={d.difficulty ?? ''}
                  onChange={(e) =>
                    edit({
                      difficulty:
                        (e.target.value as DraftDetails['difficulty']) || null,
                    })
                  }
                >
                  <option value="">Undecided</option>
                  <option>easy</option>
                  <option>typical</option>
                  <option>dangerous</option>
                </select>
              </label>
              <label>
                Agreed eb per person
                <input
                  className="ui-control"
                  type="number"
                  min="0"
                  step="1"
                  value={d.ebPerPerson ?? ''}
                  onChange={(e) =>
                    edit({
                      ebPerPerson:
                        e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                />
              </label>
            </div>
            <p>
              {d.difficulty
                ? 'Guidance · ' +
                  suggestedEbPerPerson(d.difficulty) +
                  ' eb per person'
                : 'Choose difficulty for payment guidance.'}{' '}
              · Core p. 381
            </p>
            {field('rewardTerms', 'Negotiated terms, favors or equipment', 4)}
          </>
        )}
        {tab === 'Notes' && (
          <>
            {field('complications', 'What could go wrong?', 2)}
            {field('twist', 'Leave undiscovered if you prefer', 2)}
            {field('notes', 'Narrative notes and loose ends', 4)}
            <details>
              <summary>Mission references · {d.references.length}</summary>
              <div className="workspace-stack">
                <p>
                  Keep people, factions and locations with this mission only.
                </p>
                {d.references.map((ref, i) => {
                  const patch = (change: Partial<typeof ref>) =>
                    edit({
                      references: d.references.map((r) =>
                        r === ref ? { ...r, ...change } : r,
                      ),
                    });
                  return (
                    <div className="mb-objective" key={ref.id}>
                      <div className="mb-pair">
                        <label>
                          Reference {i + 1} type
                          <select
                            className="ui-control"
                            value={ref.kind}
                            onChange={(e) =>
                              patch({ kind: e.target.value as typeof ref.kind })
                            }
                          >
                            <option value="npc">NPC</option>
                            <option value="faction">Faction</option>
                            <option value="location">Location</option>
                          </select>
                        </label>
                        <label>
                          Reference {i + 1} name
                          <input
                            required
                            className="ui-control"
                            maxLength={SCENE_LIMITS.location}
                            value={ref.name}
                            onChange={(e) => patch({ name: e.target.value })}
                          />
                        </label>
                      </div>
                      <label>
                        Reference {i + 1} notes
                        <textarea
                          className="ui-control"
                          rows={2}
                          maxLength={MISSION_LIMITS.notes}
                          value={ref.notes}
                          onChange={(e) => patch({ notes: e.target.value })}
                        />
                      </label>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          if (
                            (!ref.name && !ref.notes) ||
                            window.confirm(
                              'Remove this reference from the draft?',
                            )
                          )
                            edit({
                              references: d.references.filter((r) => r !== ref),
                            });
                        }}
                      >
                        Remove reference {i + 1}
                      </Button>
                    </div>
                  );
                })}
                <Button
                  onClick={() =>
                    edit({
                      references: [
                        ...d.references,
                        {
                          id: ids.generate('local-reference'),
                          kind: 'npc',
                          name: '',
                          notes: '',
                        },
                      ],
                    })
                  }
                >
                  + Add reference
                </Button>
              </div>
            </details>
          </>
        )}
        {tab === 'Objectives' && (
          <>
            <p>
              Propose objectives here. Choose which to create during review.
            </p>
            {d.objectives.map((o, i) => {
              const patch = (v: Partial<typeof o>) =>
                edit({
                  objectives: d.objectives.map((x) =>
                    x === o ? { ...o, ...v } : x,
                  ),
                });
              return (
                <div key={o.id} className="mb-objective">
                  <label>
                    Objective {i + 1}
                    <input
                      className="ui-control"
                      value={o.title}
                      onChange={(e) => patch({ title: e.target.value })}
                    />
                  </label>
                  <label>
                    Description
                    <input
                      className="ui-control"
                      value={o.description}
                      onChange={(e) => patch({ description: e.target.value })}
                    />
                  </label>
                  <div className="mb-line">
                    <label>
                      <input
                        type="checkbox"
                        checked={o.required}
                        onChange={(e) => patch({ required: e.target.checked })}
                      />{' '}
                      Required
                    </label>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        if (
                          (!o.title && !o.description) ||
                          window.confirm('Remove this proposed objective?')
                        )
                          edit({
                            objectives: d.objectives.filter((x) => x !== o),
                          });
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              );
            })}
            <Button
              onClick={() =>
                edit({
                  objectives: [
                    ...d.objectives,
                    {
                      id: ids.generate('proposed-objective'),
                      title: '',
                      description: '',
                      required: false,
                    },
                  ],
                })
              }
            >
              + Add objective
            </Button>
          </>
        )}
      </fieldset>
    </section>
  );
}
