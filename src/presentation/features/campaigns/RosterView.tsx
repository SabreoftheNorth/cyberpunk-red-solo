import type { Mission } from '@domain/narrative/missions';
import type { Scene } from '@domain/narrative/scenes';
import type { Chapter } from '@domain/narrative/chapters';
import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  CornerUpLeft,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import { emptyNarrativeSelection } from '@application/campaign/workspace/narrative-workspace';
import type { NarrativeSelection } from '@application/campaign/workspace/narrative-workspace';
import type { Campaign } from '@domain/campaign';
import { Button, SectionHeading, Badge } from '@presentation/components/ui';
import { Dialog } from '@presentation/components/overlays/Dialog';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@presentation/components/feedback';
import { useApplication } from '@presentation/providers/use-application';
import { useWorkspaceStore } from '@presentation/stores/workspace-store';
import { sectionNames, sections } from './rosters';
import type { Section, RosterNavigation } from './rosters';
import {
  contextFor,
  relatedTo,
  titleOf,
  useRosterLinks,
} from './use-roster-links';
import type { RecordItem } from './use-roster-links';
import './rosters.css';

const empty = {
  missions: 'Create standalone missions or assign them to chapters.',
  chapters: 'Create chapters to organize your campaign narrative.',
  participants: 'Add protagonists, crew members or companions.',
  objectives: 'Create an objective within a mission.',
  scenes: 'Create standalone scenes or assign them to missions.',
  sessions: 'Create a session and optionally link missions and scenes.',
};
interface Props<T extends RecordItem> {
  campaign: Campaign;
  section: Section;
  records: readonly T[];
  chapters?: readonly Chapter[];
  missions?: readonly Mission[];
  scenes?: readonly Scene[];
  navigation: RosterNavigation | undefined;
  busy: boolean;
  loading: boolean;
  loadError: string | null;
  error: string | null;
  notice: string | null;
  refresh: () => void;
  create: () => void;
  blocked?: boolean;
  focus: string | null;
  pick: (id: string) => void;
  children: (row: T, action: ReactNode) => ReactNode;
}
function caption(name: string) {
  return name.charAt(0).toUpperCase() + name.slice(1);
}
function parentOf(row: RecordItem) {
  if ('missionId' in row) return row.missionId;
  if ('chapterId' in row) return row.chapterId;
}
function subtitle(row: RecordItem) {
  if ('number' in row) return '#' + row.number;
  if ('name' in row) return row.role || row.participationType;
  if ('location' in row && row.location) return row.location;
  if ('category' in row) return row.category;
  if ('required' in row) return row.required ? 'Required' : 'Optional';
  return 'Position ' + row.position;
}
export function RosterView<T extends RecordItem>({
  campaign,
  section,
  records,
  navigation: nav,
  chapters,
  missions,
  scenes,
  busy,
  loading,
  loadError,
  error,
  notice,
  refresh,
  create,
  blocked,
  focus,
  pick,
  children,
}: Props<T>) {
  const app = useApplication();
  const readOnly = campaign.status === 'archived';
  const activeCampaign = !!nav?.selected && !readOnly;
  const links = useRosterLinks(
    campaign.id,
    section,
    activeCampaign,
    loading || !nav ? null : records,
    chapters,
    missions,
    scenes,
  );
  const data = links.data;
  const waiting = activeCampaign && !data && !links.error && !loadError;

  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [problem, setProblem] = useState('');
  const lock = useRef(false);
  const label = caption(section),
    single = section.slice(0, -1);
  const Icon = sections[section];
  const selected = data?.selection;
  const current =
    section === 'missions'
      ? selected?.missionId
      : section === 'scenes'
        ? selected?.sceneId
        : section === 'chapters'
          ? selected?.chapterId
          : null;
  const desired = focus ?? nav?.focus ?? current;
  const item = desired ? records.find((r) => r.id === desired) : records[0];
  const missing = !!desired && !item && !loading && !loadError;
  const groups = new Map<string, T[]>();
  for (const row of records) {
    const key = parentOf(row) ?? '';
    const group = groups.get(key) ?? [];
    group.push(row);
    groups.set(key, group);
  }
  const parents = section === 'missions' ? chapters : missions;
  const parent = parents?.find((p) => item && p.id === parentOf(item));
  const parentSection = section === 'missions' ? 'chapters' : 'missions';
  const target =
    item && data && activeCampaign ? contextFor(item, section, data) : null;
  const selectable = ['missions', 'chapters', 'scenes'].includes(section);
  async function select(value: NarrativeSelection) {
    if (!activeCampaign || lock.current || !nav) return;
    lock.current = true;
    setSaving(true);
    setProblem('');
    try {
      const result = await app.narrativeWorkspace.set(campaign.id, value);
      if (!result.ok) throw Error(result.error.message);
      useWorkspaceStore.getState().refreshContext();
      nav.overview();
    } catch (e) {
      setProblem(
        e instanceof Error ? e.message : 'Selection could not be saved.',
      );
    } finally {
      lock.current = false;
      setSaving(false);
      setConfirm(false);
    }
  }
  const action =
    target && nav && !links.error ? (
      <Button
        variant="primary"
        disabled={saving || busy}
        leadingIcon={<ArrowRight size={16} />}
        onClick={() =>
          item?.id === current ? nav.overview() : void select(target)
        }
      >
        {item?.id === current ? 'Return to overview' : 'Select ' + single}
      </Button>
    ) : null;
  return (
    <div className="workspace-page roster">
      <SectionHeading
        title={label}
        eyebrow={campaign.name}
        actions={
          <div className="campaign-actions">
            <Button
              variant="ghost"
              leadingIcon={<RefreshCw size={16} />}
              disabled={busy || loading || saving}
              onClick={refresh}
            >
              Refresh {section}
            </Button>
            {section === 'missions' && (
              <a
                className="ui-button ui-button--secondary ui-button--md"
                href={'#/builder?campaign=' + campaign.id}
              >
                Mission Builder
              </a>
            )}
            {!readOnly && (
              <Button
                variant="primary"
                leadingIcon={<Plus size={18} />}
                disabled={busy || loading || saving || !!loadError || blocked}
                onClick={create}
              >
                New {single}
              </Button>
            )}
          </div>
        }
      />
      {nav && (
        <nav className="roster-tabs" aria-label="Campaign records">
          {sectionNames.map((key) => {
            const Symbol = sections[key];
            return (
              <button
                key={key}
                aria-current={key === section ? 'page' : undefined}
                disabled={saving || busy}
                onClick={() => {
                  if (key !== section) nav.go(key);
                }}
              >
                <Symbol size={17} />
                {caption(key)}
                <small>
                  {key === section ? records.length : data?.[key].length}
                </small>
              </button>
            );
          })}
        </nav>
      )}
      {nav && !nav.selected && !readOnly && (
        <p className="workspace-muted">
          Browsing {campaign.name}. Open this campaign from the library to use
          its records in Overview.
        </p>
      )}
      {readOnly && (
        <p className="campaign-notice">
          This campaign is archived. {label} are read-only.
        </p>
      )}
      {!readOnly && blocked && !loading && !loadError && (
        <p>Create a mission before adding objectives.</p>
      )}
      {(error || problem || links.error) && (
        <p role="alert" className="campaign-error">
          {error || problem || links.error}
        </p>
      )}
      {notice && (
        <p className="campaign-notice" role="status">
          {notice}
        </p>
      )}
      <div className="campaign-library">
        <div className="roster-index">
          {!loading &&
            !loadError &&
            Array.from(groups, ([id, rows]) => {
              const title =
                parents?.find((p) => p.id === id)?.title ??
                (id ? 'Linked ' + single + 's' : 'Standalone ' + section);
              return (
                <section key={id} aria-label={title}>
                  {groups.size > 1 && <h3>{title}</h3>}
                  {rows.map((row) => (
                    <button
                      className="record-pick"
                      key={row.id}
                      aria-pressed={item?.id === row.id}
                      disabled={saving || busy}
                      onClick={() => pick(row.id)}
                    >
                      <Icon size={18} />
                      <span>
                        <strong>{titleOf(row)}</strong>
                        <small>
                          {row.id === current ? 'Selected · ' : ''}
                          {row.status} ·{' '}
                          {parents?.find((p) => p.id === id)?.title ??
                            subtitle(row)}
                        </small>
                      </span>
                      <ChevronRight size={15} />
                    </button>
                  ))}
                </section>
              );
            })}
          {nav && (
            <Button
              variant="ghost"
              leadingIcon={<ArrowLeft size={16} />}
              disabled={saving}
              onClick={nav.library}
            >
              Campaign library
            </Button>
          )}
          {activeCampaign && selectable && (
            <Button
              variant="ghost"
              disabled={saving}
              leadingIcon={<X size={16} />}
              onClick={() => setConfirm(true)}
            >
              Clear narrative selection
            </Button>
          )}
        </div>
        <div className="roster-detail" aria-busy={loading || waiting || saving}>
          {loading || waiting ? (
            <LoadingState title={'Loading ' + section} />
          ) : loadError ? (
            <ErrorState
              title={label + ' unavailable'}
              description={loadError}
              onRetry={refresh}
            />
          ) : missing ? (
            <ErrorState
              title="Record unavailable"
              description="That record could not be found in this campaign. Choose another record or refresh."
              onRetry={refresh}
            />
          ) : !item ? (
            <EmptyState
              title={'No ' + section + ' yet'}
              description={
                readOnly
                  ? 'This campaign has no ' + single + ' records.'
                  : empty[section]
              }
            />
          ) : (
            <>
              {parent && nav && (
                <Button
                  variant="ghost"
                  leadingIcon={<CornerUpLeft size={15} />}
                  disabled={saving}
                  onClick={() => nav.go(parentSection, parent.id)}
                >
                  {parent.title}
                </Button>
              )}
              <div inert={saving}>{children(item, action)}</div>
              {data && nav && (
                <div className="related">
                  {relatedTo(item, section, data).map(([kind, rows]) => (
                    <section key={kind}>
                      <h3>{caption(kind)}</h3>
                      {!rows.length && (
                        <p className="workspace-muted">No linked {kind}</p>
                      )}
                      {rows.map((row) => (
                        <button
                          key={row.id}
                          disabled={saving}
                          onClick={() => nav.go(kind, row.id)}
                        >
                          <span>{titleOf(row)}</span>
                          <Badge>{row.status}</Badge>
                          <ChevronRight size={15} />
                        </button>
                      ))}
                    </section>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <Dialog
        title="Clear narrative selection?"
        open={confirm}
        onClose={() => {
          if (!saving) setConfirm(false);
        }}
      >
        <p>
          Clear the selected chapter, mission and scene in {campaign.name}.
          Session and progress stay unchanged.
        </p>
        <div className="campaign-actions">
          <Button disabled={saving} onClick={() => setConfirm(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            loading={saving}
            onClick={() => void select(emptyNarrativeSelection)}
          >
            Clear selection
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
