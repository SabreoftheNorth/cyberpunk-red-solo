import { useState } from 'react';

import {
  ArrowRight,
  Database,
  FolderOpen,
  Plus,
  Settings,
  Trash2,
} from 'lucide-react';

import {
  Badge,
  Button,
  IconButton,
  Panel,
  ProgressBar,
  SectionHeading,
  StatusIndicator,
} from '@presentation/components/ui/index';

import { Input, Select, Textarea } from '@presentation/components/forms/index';

import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@presentation/components/feedback/index';

import { Dialog } from '@presentation/components/overlays/index';

const PALETTE = [
  { name: 'Void', token: '--color-void' },
  { name: 'Surface', token: '--color-surface' },
  { name: 'Elevated', token: '--color-elevated' },
  { name: 'Border', token: '--color-border' },
  { name: 'Accent', token: '--color-accent' },
  { name: 'Warning', token: '--color-warning' },
  { name: 'Success', token: '--color-success' },
  { name: 'Text', token: '--color-text' },
] as const;

const EXAMPLE_OPTIONS = [
  {
    value: 'authored',
    label: 'Authored campaign',
  },
  {
    value: 'emergent',
    label: 'Emergent campaign',
  },
  {
    value: 'hybrid',
    label: 'Hybrid campaign',
  },
] as const;

export function DesignSystemShowcase() {
  const [message, setMessage] = useState('No interaction recorded.');

  const [dialogOpen, setDialogOpen] = useState(false);

  const [name, setName] = useState('');

  const [notes, setNotes] = useState('');

  const [mode, setMode] = useState('hybrid');

  const [progress, setProgress] = useState(3);

  const [submitted, setSubmitted] = useState(false);

  const [loading, setLoading] = useState(false);

  const nameError =
    submitted && name.trim().length === 0
      ? 'Campaign name is required.'
      : undefined;

  function handleSubmit() {
    setSubmitted(true);

    if (name.trim().length === 0) {
      setMessage('Form validation failed.');
      return;
    }

    setMessage(
      `Preview submitted: ${name.trim()} (${mode}). No data was saved.`,
    );
  }

  return (
    <div className="design-showcase">
      <div className="design-showcase__topbar">
        <p className="ui-eyebrow">Cyberpunk RED // Solo Companion</p>

        <StatusIndicator label="LOCAL STORAGE READY" tone="success" />
      </div>

      <SectionHeading
        eyebrow="System // Phase 0.4.7"
        title="Presentation Foundation"
        description="Interface components and visual identity. All interactions on this screen are temporary previews."
        actions={
          <Button
            variant="primary"
            trailingIcon={<ArrowRight size={16} />}
            onClick={() => setDialogOpen(true)}
          >
            Open dialog
          </Button>
        }
      />

      <Panel heading="Color system" accent>
        <div className="design-showcase__palette">
          {PALETTE.map((color) => (
            <div key={color.token} className="design-showcase__swatch">
              <div
                className="design-showcase__swatch-color"
                style={{
                  backgroundColor: `var(${color.token})`,
                }}
              />

              <span>{color.name}</span>
            </div>
          ))}
        </div>
      </Panel>

      <div className="design-showcase__grid">
        <Panel heading="Actions" description="Button variants and states">
          <div className="design-showcase__stack">
            <div className="design-showcase__row">
              <Button
                variant="primary"
                leadingIcon={<Plus size={16} />}
                onClick={() => setMessage('Primary action selected.')}
              >
                Primary
              </Button>

              <Button onClick={() => setMessage('Secondary action selected.')}>
                Secondary
              </Button>

              <Button
                variant="ghost"
                onClick={() => setMessage('Ghost action selected.')}
              >
                Ghost
              </Button>

              <Button
                variant="danger"
                leadingIcon={<Trash2 size={16} />}
                onClick={() => setDialogOpen(true)}
              >
                Danger
              </Button>
            </div>

            <div className="design-showcase__row">
              <Button size="sm">Small</Button>

              <Button size="md">Medium</Button>

              <Button size="lg">Large</Button>
            </div>

            <div className="design-showcase__row">
              <Button disabled>Disabled</Button>

              <Button loading={loading}>
                {loading ? 'Processing' : 'Ready'}
              </Button>

              <Button onClick={() => setLoading((previous) => !previous)}>
                Toggle loading
              </Button>

              <IconButton
                label="Preview settings"
                icon={<Settings size={18} />}
                onClick={() => setMessage('Settings icon selected.')}
              />
            </div>
          </div>
        </Panel>

        <Panel heading="Indicators" description="Semantic states and progress">
          <div className="design-showcase__stack">
            <div className="design-showcase__row">
              <Badge>Draft</Badge>
              <Badge tone="accent">Active</Badge>
              <Badge tone="success">Complete</Badge>
              <Badge tone="warning">Pending</Badge>
              <Badge tone="danger">Failed</Badge>
              <Badge tone="info">Information</Badge>
            </div>

            <div className="design-showcase__row">
              <StatusIndicator label="Online" tone="success" />

              <StatusIndicator label="Pending" tone="warning" />

              <StatusIndicator label="Unavailable" tone="danger" />
            </div>

            <ProgressBar label="Example progress" value={progress} max={5} />

            <div className="design-showcase__row">
              <Button
                size="sm"
                disabled={progress === 0}
                onClick={() =>
                  setProgress((previous) => Math.max(0, previous - 1))
                }
              >
                Decrease
              </Button>

              <Button
                size="sm"
                disabled={progress === 5}
                onClick={() =>
                  setProgress((previous) => Math.min(5, previous + 1))
                }
              >
                Increase
              </Button>
            </div>
          </div>
        </Panel>

        <Panel
          heading="Form controls"
          description="Labels, input and validation"
        >
          <form
            noValidate
            className="design-showcase__stack"
            onSubmit={(event) => {
              event.preventDefault();
              handleSubmit();
            }}
          >
            <Input
              label="Campaign name"
              value={name}
              required
              placeholder="Enter a campaign name"
              description="Temporary preview only."
              {...(nameError ? { error: nameError } : {})}
              onChange={(event) => setName(event.target.value)}
            />

            <Select
              label="Campaign mode"
              options={EXAMPLE_OPTIONS}
              value={mode}
              onChange={(event) => setMode(event.target.value)}
            />

            <Textarea
              label="Campaign notes"
              value={notes}
              placeholder="Enter notes..."
              onChange={(event) => setNotes(event.target.value)}
            />

            <Input label="Disabled field" value="Read-only preview" disabled />

            <Button type="submit" variant="primary">
              Validate form
            </Button>
          </form>
        </Panel>

        <Panel heading="Empty state">
          <EmptyState
            title="No campaigns"
            description="Create a campaign to begin your journey through the Time of the Red."
            icon={<FolderOpen size={28} />}
            action={
              <Button
                variant="primary"
                leadingIcon={<Plus size={16} />}
                onClick={() => setMessage('Create campaign preview selected.')}
              >
                Create campaign
              </Button>
            }
          />
        </Panel>

        <Panel heading="Loading state">
          <LoadingState
            title="Loading records"
            description="Preparing local campaign data."
          />
        </Panel>

        <Panel heading="Error state">
          <ErrorState
            title="Example storage error"
            description="The requested operation could not be completed. This is a simulated error."
            onRetry={() => setMessage('Retry action selected.')}
          />
        </Panel>
      </div>

      <Panel
        heading="Narrative records"
        description="Previewing leaves story selection unchanged."
      >
        <div className="workspace-stack">
          <div className="campaign-actions">
            <Badge>Archived · Read only</Badge>
            <Badge tone="success">Selected</Badge>
            <Badge tone="warning">Unsaved changes</Badge>
            <Button disabled>Change status</Button>
          </div>
          <p className="campaign-notice">Scene updated.</p>
          <p className="campaign-error">
            Revision conflict. Keep the draft available while the player reviews
            the saved record.
          </p>
        </div>
      </Panel>
      <Panel
        heading="Interaction monitor"
        actions={
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setMessage('No interaction recorded.')}
          >
            Clear
          </Button>
        }
      >
        <p role="status" className="design-showcase__message">
          {message}
        </p>
      </Panel>

      <footer className="design-showcase__footer">
        <span>SOLO COMPANION // v0.1.0-dev.0</span>

        <span className="design-showcase__row">
          <Database size={14} />
          IndexedDB initialized
        </span>

        <span>PHASE 0.4.7 // COMPONENT PREVIEW</span>
      </footer>

      <Dialog
        open={dialogOpen}
        title="Example confirmation"
        description="This dialog does not modify persistent campaign data."
        onClose={() => setDialogOpen(false)}
        footer={
          <>
            <Button onClick={() => setDialogOpen(false)}>Cancel</Button>

            <Button
              variant="primary"
              onClick={() => {
                setDialogOpen(false);
                setMessage('Dialog confirmation selected.');
              }}
            >
              Confirm
            </Button>
          </>
        }
      >
        <p className="text-sm text-[var(--color-text-secondary)]">
          Use this preview to verify keyboard navigation, focus handling and
          modal behavior.
        </p>
      </Dialog>
    </div>
  );
}
