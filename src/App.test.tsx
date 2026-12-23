import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { getActiveSession, saveActiveSession, saveSession } from './storage';
import type { WorkoutSession } from './types';

const active: WorkoutSession = {
  id: 'active', templateId: 'template', templateName: 'Current workout',
  date: '2026-12-22T12:00:00Z', completed: false,
  exercises: [{ exerciseId: 'bench', exerciseName: 'Bench Press', targetSets: 3,
    targetReps: 8, sets: [{ weight: 50, reps: 8 }] }],
};

function clickTab(name: string) {
  fireEvent.click(screen.getByRole('button', { name }));
}
function openWorkoutHistory() {
  fireEvent.click(screen.getByRole('button', { name: 'View exercise history' }));
}
function back() {
  fireEvent.click(screen.getByRole('button', { name: /Back$/ }));
}
function openHistoryExercise() {
  clickTab('History');
  fireEvent.click(screen.getByRole('button', { name: 'Exercises' }));
  fireEvent.click(screen.getByRole('button', { name: /Bench Press/ }));
}

describe('App navigation', () => {
  beforeEach(() => {
    saveActiveSession(active);
    saveSession({ ...active, id: 'previous', templateName: 'Previous workout', completed: true });
  });
  afterEach(() => vi.useRealTimers());

  it('opens workout history locally and returns without losing sets or input', () => {
    render(<App />);
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Weight' }), { target: { value: '57.5' } });
    openWorkoutHistory();
    expect(screen.getByRole('button', { name: 'Workouts' })).toHaveAttribute('aria-current', 'page');
    expect(screen.queryByRole('button', { name: 'Finish Workout' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Back to workout$/ })).toHaveClass('btn', 'back');
    fireEvent.click(screen.getByRole('button', { name: /Back to workout/ }));
    expect(screen.getByRole('heading', { name: 'Current workout' })).toBeVisible();
    expect(screen.getByRole('spinbutton', { name: 'Weight' })).toHaveValue(57.5);
    expect(screen.getByText('1 sets logged')).toBeVisible();
    expect(getActiveSession()).toEqual(active);
  });

  it('never leaks Back to workout into History via the bottom menu', () => {
    render(<App />);
    openWorkoutHistory();
    clickTab('History');
    expect(screen.getByRole('heading', { name: 'History' })).toBeVisible();
    expect(screen.queryByRole('button', { name: /Back to workout/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Exercises' }));
    fireEvent.click(screen.getByRole('button', { name: /Bench Press/ }));
    expect(screen.getByRole('button', { name: /Back$/ })).toBeVisible();
    expect(screen.queryByRole('button', { name: /Back to workout/ })).not.toBeInTheDocument();
    clickTab('Workouts');
    expect(screen.getByRole('heading', { name: 'Current workout' })).toBeVisible();
  });

  it('unwinds the History drill-down all the way back to its root', () => {
    render(<App />);
    openHistoryExercise();
    fireEvent.click(screen.getByText(/Previous workout ·/));
    expect(screen.getByRole('heading', { name: 'Previous workout' })).toBeVisible();
    back();
    expect(screen.getByRole('heading', { name: 'Bench Press' })).toBeVisible();
    back();
    expect(screen.getByRole('heading', { name: 'Exercises' })).toBeVisible();
    back();
    expect(screen.getByRole('heading', { name: 'History' })).toBeVisible();
    expect(screen.queryByRole('button', { name: /Back/ })).not.toBeInTheDocument();
  });

  it('preserves the independent History position when consulting history from a workout', () => {
    render(<App />);
    openHistoryExercise();
    clickTab('Workouts');
    openWorkoutHistory();
    fireEvent.click(screen.getByText(/Previous workout ·/));
    back();
    fireEvent.click(screen.getByRole('button', { name: /Back to workout/ }));
    clickTab('History');
    expect(screen.getByRole('heading', { name: 'Bench Press' })).toBeVisible();
    expect(screen.queryByRole('button', { name: /Back to workout/ })).not.toBeInTheDocument();
    back();
    expect(screen.getByRole('heading', { name: 'Exercises' })).toBeVisible();
  });

  it('leaves the temporary workout drill-down when using any bottom tab', () => {
    render(<App />);
    openWorkoutHistory();
    clickTab('Workouts');
    expect(screen.getByRole('button', { name: 'Finish Workout' })).toBeVisible();
    openWorkoutHistory();
    fireEvent.click(screen.getByText(/Previous workout ·/));
    clickTab('Settings');
    clickTab('Workouts');
    expect(screen.getByRole('button', { name: 'Finish Workout' })).toBeVisible();
    expect(screen.queryByRole('button', { name: /Back to workout/ })).not.toBeInTheDocument();
  });

  it('reselecting History returns to its root and clears the old back stack', () => {
    render(<App />);
    openHistoryExercise();
    clickTab('History');
    expect(screen.getByRole('heading', { name: 'History' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Exercises' }));
    back();
    expect(screen.getByRole('heading', { name: 'History' })).toBeVisible();
    expect(screen.queryByRole('button', { name: /Back/ })).not.toBeInTheDocument();
  });

  it('does not lose an editor draft on a tab switch', () => {
    saveActiveSession(null);
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: '+ New' }));
    const name = screen.getByPlaceholderText('e.g., Push Day, Leg Day');
    fireEvent.change(name, { target: { value: 'Unsaved draft' } });
    clickTab('History');
    clickTab('Workouts');
    expect(screen.getByPlaceholderText('e.g., Push Day, Leg Day')).toHaveValue('Unsaved draft');
  });

  it('keeps the rest timer running across history and tab switches', () => {
    vi.useFakeTimers();
    render(<App />);
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Weight' }), { target: { value: '55' } });
    fireEvent.click(screen.getByRole('button', { name: 'Log Set' }));
    expect(screen.getByText('1:30')).toBeVisible();
    openWorkoutHistory();
    act(() => vi.advanceTimersByTime(10_000));
    fireEvent.click(screen.getByRole('button', { name: /Back to workout/ }));
    expect(screen.getByText('1:20')).toBeVisible();
    clickTab('History');
    act(() => vi.advanceTimersByTime(10_000));
    clickTab('Workouts');
    expect(screen.getByText('1:10')).toBeVisible();
    expect(screen.getByText('2 sets logged')).toBeVisible();
    expect(getActiveSession()?.exercises[0].sets).toHaveLength(2);
  });

  it('does not retain a workout return after the workout ends', () => {
    render(<App />);
    openWorkoutHistory();
    fireEvent.click(screen.getByRole('button', { name: /Back to workout/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Finish Workout' }));
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    clickTab('History');
    expect(screen.getByRole('heading', { name: 'History' })).toBeVisible();
    expect(screen.queryByRole('button', { name: /Back to workout/ })).not.toBeInTheDocument();
    expect(getActiveSession()).toBeNull();
  });
});
