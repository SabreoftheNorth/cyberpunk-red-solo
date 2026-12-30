// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { cleanup, render, screen } from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import {
  Input,
  Select,
  Textarea,
  getFieldDescriptionId,
} from '@presentation/components/forms/index';

afterEach(cleanup);

describe('Input', () => {
  it('associates its label with the control', () => {
    render(<Input label="Campaign name" />);

    expect(
      screen.getByRole('textbox', {
        name: 'Campaign name',
      }),
    ).toBeInTheDocument();
  });

  it('supports explicit identifiers', () => {
    render(<Input id="campaign-name" label="Campaign name" />);

    expect(screen.getByLabelText('Campaign name')).toHaveAttribute(
      'id',
      'campaign-name',
    );
  });

  it('generates unique identifiers', () => {
    render(
      <>
        <Input label="First" />
        <Input label="Second" />
      </>,
    );

    expect(screen.getByLabelText('First').id).not.toBe(
      screen.getByLabelText('Second').id,
    );
  });

  it('associates helper text', () => {
    render(<Input label="Campaign name" description="Choose a unique name." />);

    expect(screen.getByRole('textbox')).toHaveAccessibleDescription(
      'Choose a unique name.',
    );
  });

  it('associates validation errors', () => {
    render(<Input label="Campaign name" error="Name is required." />);

    const input = screen.getByRole('textbox');

    expect(input).toBeInvalid();

    expect(input).toHaveAccessibleDescription('Name is required.');
  });

  it('supports required fields', () => {
    render(<Input label="Campaign name" required />);

    expect(screen.getByRole('textbox')).toBeRequired();
  });

  it('supports disabled fields', () => {
    render(<Input label="Campaign name" disabled />);

    expect(screen.getByRole('textbox')).toBeDisabled();
  });

  it('accepts text input', async () => {
    const user = userEvent.setup();

    render(<Input label="Campaign name" />);

    const input = screen.getByRole('textbox');

    await user.type(input, 'Example');

    expect(input).toHaveValue('Example');
  });

  it('preserves external descriptions', () => {
    render(
      <>
        <p id="external">External help.</p>

        <Input
          label="Name"
          aria-describedby="external"
          description="Internal help."
        />
      </>,
    );

    expect(screen.getByRole('textbox')).toHaveAccessibleDescription(
      'External help. Internal help.',
    );
  });
});

describe('Textarea', () => {
  it('renders a labelled textarea', () => {
    render(<Textarea label="Notes" />);

    expect(
      screen.getByRole('textbox', {
        name: 'Notes',
      }).tagName,
    ).toBe('TEXTAREA');
  });

  it('supports multiline input', async () => {
    const user = userEvent.setup();

    render(<Textarea label="Notes" />);

    const textarea = screen.getByRole('textbox');

    await user.type(textarea, 'First{Enter}Second');

    expect(textarea).toHaveValue('First\nSecond');
  });

  it('supports validation errors', () => {
    render(<Textarea label="Notes" error="Invalid notes." />);

    expect(screen.getByRole('textbox')).toBeInvalid();
  });
});

describe('Select', () => {
  const options = [
    { value: 'first', label: 'First' },
    { value: 'second', label: 'Second' },
    {
      value: 'third',
      label: 'Third',
      disabled: true,
    },
  ];

  it('renders a labelled select', () => {
    render(<Select label="Mode" options={options} />);

    expect(
      screen.getByRole('combobox', {
        name: 'Mode',
      }),
    ).toBeInTheDocument();
  });

  it('renders all supplied options', () => {
    render(<Select label="Mode" options={options} />);

    expect(screen.getAllByRole('option')).toHaveLength(3);
  });

  it('supports option selection', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<Select label="Mode" options={options} onChange={onChange} />);

    const select = screen.getByRole('combobox');

    await user.selectOptions(select, 'second');

    expect(select).toHaveValue('second');

    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('supports disabled options', () => {
    render(<Select label="Mode" options={options} />);

    expect(
      screen.getByRole('option', {
        name: 'Third',
      }),
    ).toBeDisabled();
  });

  it('supports placeholder options', () => {
    render(
      <Select
        label="Mode"
        options={options}
        placeholder="Choose a mode"
        defaultValue=""
      />,
    );

    expect(screen.getByRole('combobox')).toHaveValue('');

    expect(
      screen.getByRole('option', {
        name: 'Choose a mode',
      }),
    ).toBeDisabled();
  });

  it('supports validation errors', () => {
    render(<Select label="Mode" options={options} error="Invalid mode." />);

    expect(screen.getByRole('combobox')).toBeInvalid();
  });
});

describe('Field description identifiers', () => {
  it('returns undefined without descriptions', () => {
    expect(getFieldDescriptionId('field')).toBeUndefined();
  });

  it('includes the description identifier', () => {
    expect(getFieldDescriptionId('field', 'Description')).toBe(
      'field-description',
    );
  });

  it('includes the error identifier', () => {
    expect(getFieldDescriptionId('field', undefined, 'Error')).toBe(
      'field-error',
    );
  });

  it('includes both identifiers', () => {
    expect(getFieldDescriptionId('field', 'Description', 'Error')).toBe(
      'field-description field-error',
    );
  });
});
