import React from 'react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { createElfBadge, getWorkshopJob } from './elfBadge';
import { loadElfPortrait } from './elfPortrait';

jest.mock('./elfPortrait');

jest.mock('./elfBadge', () => ({
  ...jest.requireActual('./elfBadge'),
  createElfBadge: jest.fn(),
}));

test('opens the completed employee card flow directly from the form', async () => {
  const user = userEvent.setup();
  let finishPortrait;
  loadElfPortrait.mockReturnValue(new Promise((resolve) => { finishPortrait = resolve; }));
  createElfBadge.mockImplementation((name, portrait, options) => {
    if (options?.reservePortrait) return 'data:image/png;base64,BBBB';
    return portrait ? 'data:image/png;base64,CCCC' : 'data:image/png;base64,AAAA';
  });
  const copy = jest.spyOn(navigator.clipboard, 'writeText');
  render(<App />);

  await act(() => user.selectOptions(screen.getByLabelText('First letter of your first name'), 'g'));
  await act(() => user.selectOptions(screen.getByLabelText('Month you were born'), 'december'));
  await act(() => user.click(screen.getByRole('button', { name: 'Submit' })));

  expect(screen.getByRole('region', { name: 'Your employee card' })).toBeVisible();
  const [[name]] = createElfBadge.mock.calls;
  expect(name).toMatch(/^(Merry|Winter|Flaky|Cocoa) (Snowman-Nose|Pointy-Toes|Jolly-Jingles)$/);
  expect(loadElfPortrait).toHaveBeenCalledWith(name, expect.any(AbortSignal));

  expect(screen.getByText('Creating portrait…').closest('.badge-art')).toContainElement(screen.getByRole('img'));
  expect(screen.getByRole('img')).toHaveAttribute('src', 'data:image/png;base64,BBBB');
  expect(screen.getByRole('link', { name: 'Download PNG' })).toHaveAttribute('href', 'data:image/png;base64,AAAA');
  await act(() => user.click(screen.getByRole('button', { name: 'Copy elf name' })));
  expect(copy).toHaveBeenCalledWith(name);
  expect(await screen.findByText('Elf name copied.')).toBeInTheDocument();

  expect(screen.getByRole('img')).toHaveAccessibleName(/employee number NP-\d{6}/);
  const portrait = new Image();
  await act(async () => finishPortrait(portrait));
  expect(createElfBadge).toHaveBeenLastCalledWith(name, portrait);
  expect(screen.queryByText('Creating portrait…')).not.toBeInTheDocument();
  expect(screen.getByRole('img')).toHaveAttribute('src', 'data:image/png;base64,CCCC');
  expect(screen.getByRole('link', { name: 'Download PNG' })).toHaveAttribute(
    'download', 'north-pole-employee-badge.png'
  );

  expect(screen.getByRole('img')).toHaveAccessibleName(
    expect.stringContaining(`workshop job ${getWorkshopJob(name)}`)
  );
  await act(() => user.click(screen.getByRole('button', { name: 'Make another card' })));
  expect(screen.getByRole('form', { name: 'Elf name generator form' })).toHaveFocus();
  expect(screen.getByRole('combobox', { name: 'First letter of your first name' })).toHaveValue('g');
  expect(screen.getByRole('combobox', { name: 'Month you were born' })).toHaveValue('december');
});
