// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { cleanup, render, screen } from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import { Button, IconButton } from '@presentation/components/ui/index';

afterEach(cleanup);

describe('Button', () => {
  it('renders an accessible button', () => {
    render(<Button>Continue</Button>);

    expect(
      screen.getByRole('button', {
        name: 'Continue',
      }),
    ).toBeInTheDocument();
  });

  it('defaults to a non-submit button', () => {
    render(<Button>Continue</Button>);

    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
  });

  it('supports explicit submit buttons', () => {
    render(<Button type="submit">Submit</Button>);

    expect(screen.getByRole('button')).toHaveAttribute('type', 'submit');
  });

  it('applies the selected variant', () => {
    render(<Button variant="primary">Continue</Button>);

    expect(screen.getByRole('button')).toHaveClass('ui-button--primary');
  });

  it('applies the selected size', () => {
    render(<Button size="lg">Continue</Button>);

    expect(screen.getByRole('button')).toHaveClass('ui-button--lg');
  });

  it('preserves custom class names', () => {
    render(<Button className="custom">Continue</Button>);

    expect(screen.getByRole('button')).toHaveClass('custom');
  });

  it('invokes click handlers', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(<Button onClick={onClick}>Continue</Button>);

    await user.click(screen.getByRole('button'));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('prevents disabled interactions', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(
      <Button disabled onClick={onClick}>
        Continue
      </Button>,
    );

    const button = screen.getByRole('button');

    expect(button).toBeDisabled();

    await user.click(button);

    expect(onClick).not.toHaveBeenCalled();
  });

  it('disables loading buttons', () => {
    render(<Button loading>Processing</Button>);

    const button = screen.getByRole('button');

    expect(button).toBeDisabled();

    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('supports keyboard activation', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(<Button onClick={onClick}>Continue</Button>);

    await user.tab();

    expect(screen.getByRole('button')).toHaveFocus();

    await user.keyboard('{Enter}');

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('IconButton', () => {
  it('provides an accessible name', () => {
    render(
      <IconButton label="Settings" icon={<span aria-hidden="true">S</span>} />,
    );

    expect(
      screen.getByRole('button', {
        name: 'Settings',
      }),
    ).toBeInTheDocument();
  });

  it('provides a title', () => {
    render(<IconButton label="Settings" icon={<span>S</span>} />);

    expect(screen.getByRole('button')).toHaveAttribute('title', 'Settings');
  });
});
