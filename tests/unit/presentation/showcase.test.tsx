// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';

import { afterEach, describe, expect, it } from 'vitest';

import { cleanup, render, screen } from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import { DesignSystemShowcase } from '@presentation/features/design-system/DesignSystemShowcase';

afterEach(cleanup);

describe('Design system showcase', () => {
  it('renders the presentation foundation', () => {
    render(<DesignSystemShowcase />);

    expect(
      screen.getByRole('heading', {
        name: 'Presentation Foundation',
        level: 1,
      }),
    ).toBeInTheDocument();
  });

  it('records button interactions', async () => {
    const user = userEvent.setup();

    render(<DesignSystemShowcase />);

    await user.click(
      screen.getByRole('button', {
        name: 'Primary',
      }),
    );

    expect(screen.getByText('Primary action selected.')).toBeInTheDocument();
  });

  it('updates progress', async () => {
    const user = userEvent.setup();

    render(<DesignSystemShowcase />);

    await user.click(
      screen.getByRole('button', {
        name: 'Increase',
      }),
    );

    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '4',
    );
  });

  it('validates empty campaign names', async () => {
    const user = userEvent.setup();

    render(<DesignSystemShowcase />);

    await user.click(
      screen.getByRole('button', {
        name: 'Validate form',
      }),
    );

    expect(screen.getByText('Campaign name is required.')).toBeInTheDocument();
  });

  it('accepts valid preview forms', async () => {
    const user = userEvent.setup();

    render(<DesignSystemShowcase />);

    await user.type(
      screen.getByRole('textbox', {
        name: 'Campaign name',
      }),
      'Example campaign',
    );

    await user.click(
      screen.getByRole('button', {
        name: 'Validate form',
      }),
    );

    expect(
      screen.getByText(
        'Preview submitted: Example campaign (hybrid). No data was saved.',
      ),
    ).toBeInTheDocument();
  });

  it('supports loading-state previews', async () => {
    const user = userEvent.setup();

    render(<DesignSystemShowcase />);

    await user.click(
      screen.getByRole('button', {
        name: 'Toggle loading',
      }),
    );

    expect(
      screen.getByRole('button', {
        name: 'Processing',
      }),
    ).toBeDisabled();
  });
});
