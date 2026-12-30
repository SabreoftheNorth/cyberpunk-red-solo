// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';

import { afterEach, describe, expect, it } from 'vitest';

import { cleanup, render, screen } from '@testing-library/react';

import {
  Badge,
  StatusIndicator,
  ProgressBar,
  normalizeProgress,
} from '@presentation/components/ui/index';

afterEach(cleanup);

describe('Badge', () => {
  it('renders its content', () => {
    render(<Badge>Draft</Badge>);

    expect(screen.getByText('Draft')).toBeInTheDocument();
  });

  it('applies the default tone', () => {
    render(<Badge>Draft</Badge>);

    expect(screen.getByText('Draft')).toHaveClass('ui-badge--neutral');
  });

  it('applies the selected tone', () => {
    render(<Badge tone="success">Complete</Badge>);

    expect(screen.getByText('Complete')).toHaveClass('ui-badge--success');
  });
});

describe('StatusIndicator', () => {
  it('provides a visible status label', () => {
    render(<StatusIndicator label="Online" tone="success" />);

    expect(screen.getByText('Online')).toBeInTheDocument();
  });

  it('supports live status announcements', () => {
    render(<StatusIndicator label="Online" live />);

    expect(screen.getByRole('status')).toHaveTextContent('Online');
  });
});

describe('Progress normalization', () => {
  it('calculates percentages', () => {
    expect(normalizeProgress(3, 5)).toEqual({
      value: 3,
      max: 5,
      percentage: 60,
    });
  });

  it('clamps negative values', () => {
    expect(normalizeProgress(-1, 5).value).toBe(0);
  });

  it('clamps excessive values', () => {
    expect(normalizeProgress(10, 5).value).toBe(5);
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    'normalizes invalid maximum %s',
    (max) => {
      expect(normalizeProgress(0, max).max).toBe(1);
    },
  );

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'normalizes invalid value %s',
    (value) => {
      expect(normalizeProgress(value, 5).value).toBe(0);
    },
  );
});

describe('ProgressBar', () => {
  it('exposes accessible progress information', () => {
    render(<ProgressBar label="Objectives" value={3} max={5} />);

    const progress = screen.getByRole('progressbar', {
      name: 'Objectives',
    });

    expect(progress).toHaveAttribute('aria-valuenow', '3');

    expect(progress).toHaveAttribute('aria-valuemax', '5');
  });

  it('displays the current progress', () => {
    render(<ProgressBar label="Objectives" value={3} max={5} />);

    expect(screen.getByText('3 / 5')).toBeInTheDocument();
  });

  it('supports hidden numeric labels', () => {
    render(
      <ProgressBar label="Objectives" value={3} max={5} showValue={false} />,
    );

    expect(screen.queryByText('3 / 5')).not.toBeInTheDocument();
  });

  it('updates when progress changes', () => {
    const { rerender } = render(
      <ProgressBar label="Objectives" value={1} max={5} />,
    );

    rerender(<ProgressBar label="Objectives" value={4} max={5} />);

    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '4',
    );
  });
});
