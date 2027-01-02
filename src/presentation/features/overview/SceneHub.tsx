import { MissionLinks } from '../builder/MissionLinks';
import { lastStep } from '@application/tables/resolution';
import { rosterPath, sectionNames } from '../campaigns/rosters';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Clapperboard,
  Clock3,
  ChevronRight,
  Circle,
  CircleCheck,
  CircleDot,
  Crosshair,
  Dices,
  Eye,
  Layers,
  Users,
  ListChecks,
} from 'lucide-react';
import type { Campaign } from '@domain/campaign';
import type { Mission } from '@domain/narrative/missions';
import type { Scene } from '@domain/narrative/scenes';
import type { Objective } from '@domain/narrative/objectives';
import type { RollRecord } from '@application/gameplay/roll-history';
import { Button, Panel, Badge } from '@presentation/components/ui';
import { Dialog } from '@presentation/components/overlays/Dialog';
import { useRollWorkspace } from '../gameplay/use-roll-workspace';
import sample from './sample.json';

function result(record: RollRecord) {
  switch (record.kind) {
    case 'dice': {
      const { count, sides, modifier } = record.result.expression;
      return [
        'Dice',
        count + 'd' + sides + (modifier > 0 ? '+' : '') + (modifier || ''),
        String(record.result.total),
      ];
    }
    case 'closed':
      return [
        'Closed',
        record.result.question,
        record.result.outcome.replaceAll('-', ' '),
      ];
    case 'open':
      return [
        'Open',
        record.result.question,
        record.result.prompts
          .map((p) => {
            const a = p.attempts.at(-1);
            return a && lastStep(a).entry.text;
          })
          .join(' · '),
      ];
    case 'dv':
      return [
        'Check',
        record.result.check.total + ' vs DV ' + record.result.dv,
        record.result.succeeded ? 'Success' : 'Failure',
      ];
    case 'opposed':
      return ['Opposed', 'Opposed check', record.result.winner + ' wins'];
    case 'table':
      return [
        record.result.roll ? 'Table' : 'Selected',
        record.result.table.title,
        lastStep(record.result).entry.text,
      ];
  }
}

function RecentRolls() {
  const { history, standalone, reload, setStandalone } =
    useRollWorkspace('history');
  const navigate = useNavigate();
  return (
    <Panel
      heading={standalone ? 'Standalone rolls' : 'Recent rolls'}
      headingIcon={<Clock3 size={18} />}
      actions={
        <Button
          size="sm"
          variant="ghost"
          onClick={() => navigate('/history')}
          trailingIcon={<ChevronRight size={15} />}
        >
          History
        </Button>
      }
    >
      {standalone && (
        <Button onClick={() => setStandalone(false)}>
          Use campaign history for new rolls
        </Button>
      )}
      {!history ? (
        <p role="status">Loading rolls…</p>
      ) : history.error ? (
        <p role="alert">
          {history.error} <Button onClick={reload}>Retry</Button>
        </p>
      ) : !history.records.length ? (
        <p>Your saved rolls will appear here. Try a check or ask the Oracle.</p>
      ) : (
        history.records.slice(0, 3).map((record) => {
          const [kind, question, outcome] = result(record);
          return (
            <button
              key={record.id}
              className="roll-line"
              onClick={() => navigate('/history')}
            >
              <time dateTime={record.occurredAt}>
                {new Date(record.occurredAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: false,
                })}
              </time>
              <small>{kind}</small>
              <span title={question}>{question}</span>
              <strong title={outcome}>{outcome}</strong>
              <ChevronRight size={14} />
            </button>
          );
        })
      )}
    </Panel>
  );
}

function Actions() {
  const navigate = useNavigate();
  return (
    <div className="play-actions">
      <Button
        leadingIcon={<Dices size={18} />}
        onClick={() => navigate('/dice')}
      >
        Dice &amp; Checks
      </Button>
      <Button
        variant="primary"
        leadingIcon={<Eye size={18} />}
        onClick={() => navigate('/oracle')}
      >
        Ask Oracle
      </Button>
      <Button
        leadingIcon={<Layers size={18} />}
        onClick={() => navigate('/tables')}
      >
        Random Tables
      </Button>
    </div>
  );
}

type Goal = Pick<Objective, 'title' | 'required'> & { status: string };
function Goals({
  name,
  items,
  onOpen,
}: {
  name: string | undefined;
  items: readonly Goal[];
  onOpen?: () => void;
}) {
  const progress =
    items.filter((o) => o.status === 'completed').length +
    ' / ' +
    items.length +
    ' objectives';
  return (
    <Panel
      heading={name ?? 'Mission objectives'}
      headingIcon={<Crosshair size={18} />}
      actions={
        onOpen ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={onOpen}
            trailingIcon={<ChevronRight size={15} />}
          >
            {name ? progress : 'Choose mission'}
          </Button>
        ) : (
          progress
        )
      }
    >
      {!items.length && (
        <p>
          {!name
            ? 'Choose a mission to review its objectives.'
            : 'No objectives recorded for this mission.'}
        </p>
      )}
      {items.map((o, i) => {
        const done = o.status === 'completed';
        const active = o.status === 'in-progress';
        const Icon = done ? CircleCheck : active ? CircleDot : Circle;
        return (
          <div key={i} className="goal-line">
            <Icon size={17} />
            <span className={done ? 'done' : ''}>
              {o.title}
              {!o.required && <small> · Optional</small>}
            </span>
            <Badge tone={active ? 'success' : 'neutral'}>
              {o.status.replaceAll('-', ' ')}
            </Badge>
          </div>
        );
      })}
    </Panel>
  );
}

export function SampleScene() {
  const navigate = useNavigate();
  return (
    <div className="workspace-page">
      <section className="opening scene-opening sample">
        <div className="opening-copy">
          <span className="ui-eyebrow">Sample scene / {sample.location}</span>
          <h1>{sample.title}</h1>
          <p>{sample.description}</p>
          <Actions />
        </div>
        <Button className="change-scene" onClick={() => navigate('/')}>
          Leave sample
        </Button>
      </section>
      <div className="scene-panels">
        <Goals name={sample.mission} items={sample.objectives} />
        <Panel heading="Standalone play" headingIcon={<Dices size={18} />}>
          <p>
            This sample is read-only. Rolls go to standalone history. No
            campaign or session will be created.
          </p>
          <Button onClick={() => navigate('/history')}>
            Standalone history
          </Button>
        </Panel>
      </div>
    </div>
  );
}

export function SceneHub({
  busy,
  campaign,
  scene,
  mission,
  objectives,
  children,
}: {
  busy: boolean;
  campaign: Campaign;
  scene: Scene | undefined;
  mission: Mission | undefined;
  objectives: readonly Objective[];
  children: ReactNode;
}) {
  const [changing, setChanging] = useState(false);
  const navigate = useNavigate();
  function roster(name: string) {
    const key = sectionNames.find((k) => k === name.toLowerCase());
    if (key) navigate(rosterPath(campaign.id, key));
  }
  return (
    <>
      <section className="opening scene-opening">
        <div className="opening-copy">
          <span className="ui-eyebrow">
            {scene
              ? 'Current scene  /  ' + (scene.location || 'Location unknown')
              : 'Selected campaign  /  ' + campaign.status}
          </span>
          <h1>{scene?.title || campaign.name}</h1>
          <p>
            {scene
              ? scene.description || 'No description for this scene yet.'
              : mission?.description ||
                campaign.description ||
                'Choose a scene or start with a roll. You can add campaign details at any time.'}
          </p>
          <Actions />
        </div>
        <Button
          className="change-scene"
          leadingIcon={<Clapperboard size={17} />}
          onClick={() => setChanging(true)}
        >
          {scene ? 'Change scene' : 'Choose scene'}
        </Button>
      </section>
      <div className="scene-panels">
        <Goals
          name={mission?.title}
          items={objectives}
          onOpen={() => (mission ? roster('Objectives') : setChanging(true))}
        />
        <RecentRolls />
      </div>
      {mission ? (
        <MissionLinks campaignId={campaign.id} missionId={mission.id} />
      ) : (
        <div className="mission-links">
          <a href={'#/builder?campaign=' + campaign.id}>Mission Builder ↗</a>
        </div>
      )}
      {mission && (
        <details className="mission-facts">
          <summary>Mission briefing · {mission.status}</summary>
          <p>{mission.description || 'No briefing recorded.'}</p>
        </details>
      )}
      <nav className="roster-links" aria-label="Campaign records">
        {(
          [
            ['Missions', Crosshair],
            ['Scenes', Clapperboard],
            ['Objectives', ListChecks],
            ['Participants', Users],
            ['Chapters', BookOpen],
            ['Sessions', Clock3],
          ] as const
        ).map(([name, Icon]) => (
          <Button
            key={name}
            size="sm"
            variant="ghost"
            leadingIcon={<Icon size={16} />}
            onClick={() => roster(name)}
          >
            {name}
          </Button>
        ))}
      </nav>
      <Dialog
        open={changing}
        title="Choose story context"
        onClose={() => {
          if (!busy) setChanging(false);
        }}
        footer={
          <div className="campaign-actions">
            <Button disabled={busy} onClick={() => roster('Scenes')}>
              Manage scenes
            </Button>
            <Button
              disabled={busy}
              variant="primary"
              onClick={() => setChanging(false)}
            >
              Done
            </Button>
          </div>
        }
      >
        <p>
          Selections save immediately. Leave a parent blank for independent
          missions or scenes. Progress and sessions stay unchanged.
        </p>
        {children}
      </Dialog>
    </>
  );
}
