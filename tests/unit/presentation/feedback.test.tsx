// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { cleanup, render, screen } from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import { Panel, SectionHeading } from '@presentation/components/ui/index';

import {
  EmptyState,
  LoadingState,
  ErrorState,
} from '@presentation/components/feedback/index';

afterEach(cleanup);

describe('Panel', () => {
  it('renders its heading and content', () => {
    render(<Panel heading="Campaign">Example content</Panel>);

    expect(
      screen.getByRole('heading', {
        name: 'Campaign',
      }),
    ).toBeInTheDocument();

    expect(screen.getByText('Example content')).toBeInTheDocument();
  });

  it('renders descriptions', () => {
    render(
      <Panel heading="Campaign" description="Example description">
        Content
      </Panel>,
    );

    expect(screen.getByText('Example description')).toBeInTheDocument();
  });

  it('renders header actions', () => {
    render(
      <Panel heading="Campaign" actions={<button>Edit</button>}>
        Content
      </Panel>,
    );

    expect(
      screen.getByRole('button', {
        name: 'Edit',
      }),
    ).toBeInTheDocument();
  });

  it('renders footer content', () => {
    render(<Panel footer="Footer content">Content</Panel>);

    expect(screen.getByText('Footer content')).toBeInTheDocument();
  });

  it('supports accented panels', () => {
    render(
      <Panel accent aria-label="Example panel">
        Content
      </Panel>,
    );

    expect(
      screen.getByRole('region', {
        name: 'Example panel',
      }),
    ).toHaveClass('ui-panel--accent');
  });
});

describe('SectionHeading', () => {
  it('renders a level-one heading', () => {
    render(<SectionHeading title="Missions" />);

    expect(
      screen.getByRole('heading', {
        name: 'Missions',
        level: 1,
      }),
    ).toBeInTheDocument();
  });

  it('renders supporting information', () => {
    render(
      <SectionHeading
        title="Missions"
        eyebrow="Campaign"
        description="Manage missions."
      />,
    );

    expect(screen.getByText('Campaign')).toBeInTheDocument();

    expect(screen.getByText('Manage missions.')).toBeInTheDocument();
  });
});

describe('EmptyState', () => {
  it('renders an empty-state explanation', () => {
    render(
      <EmptyState title="No campaigns" description="Create a campaign." />,
    );

    expect(
      screen.getByRole('heading', {
        name: 'No campaigns',
      }),
    ).toBeInTheDocument();

    expect(screen.getByText('Create a campaign.')).toBeInTheDocument();
  });

  it('renders recovery actions', () => {
    render(
      <EmptyState
        title="No campaigns"
        description="Create a campaign."
        action={<button>Create</button>}
      />,
    );

    expect(
      screen.getByRole('button', {
        name: 'Create',
      }),
    ).toBeInTheDocument();
  });
});

describe('LoadingState', () => {
  it('announces loading status', () => {
    render(<LoadingState title="Loading records" />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading records');
  });

  it('provides a default loading title', () => {
    render(<LoadingState />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading');
  });
});

describe('ErrorState', () => {
  it('announces errors', () => {
    render(<ErrorState description="Storage unavailable." />);

    expect(screen.getByRole('alert')).toHaveTextContent('Storage unavailable.');
  });

  it('supports retry actions', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    render(<ErrorState description="Storage unavailable." onRetry={onRetry} />);

    await user.click(
      screen.getByRole('button', {
        name: 'Retry',
      }),
    );

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('omits retry without a callback', () => {
    render(<ErrorState description="Storage unavailable." />);

    expect(
      screen.queryByRole('button', {
        name: 'Retry',
      }),
    ).not.toBeInTheDocument();
  });
});
