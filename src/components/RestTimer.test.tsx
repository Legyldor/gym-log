import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import RestTimer from '../components/RestTimer';
import { playTimerDone } from '../sound';

// Wrap in act() so React flushes state updates around fake timer advancement,
// then flush pending work. With fake timers the React scheduler is frozen, so
// use RTL's environment-free act(); it must be awaited or later act scopes
// interleave with it and React misbehaves.
async function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
  await act(async () => {});
}

// fireEvent wrapped in act() so React flushes the click's state update, then
// flush pending work (same reasoning as in advance()).
async function clickText(text: string) {
  act(() => {
    fireEvent.click(screen.getByText(text));
  });
  await act(async () => {});
}

function timeShown(): string {
  return document.querySelector('.rest-time')?.textContent ?? '';
}

describe('RestTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(playTimerDone).mockClear();
  });

  it('counts down and shows the remaining time', async () => {
    render(<RestTimer duration={90} />);
    expect(screen.getByText('1:30')).toBeInTheDocument();

    await advance(10_000);
    expect(screen.getByText('1:20')).toBeInTheDocument();
  });

  it('shows Go! and plays the sound when time is up', async () => {
    render(<RestTimer duration={60} />);

    await advance(61_000);

    expect(screen.getByText(/Go!/)).toBeInTheDocument();
    expect(playTimerDone).toHaveBeenCalledTimes(1);
  });

  it('calls onDone exactly once when finished', async () => {
    const onDone = vi.fn();
    render(<RestTimer duration={60} onDone={onDone} />);

    await advance(61_000);
    // A few extra ticks must not re-fire it
    await advance(5_000);

    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('Skip ends the timer immediately without playing the sound', async () => {
    const onDone = vi.fn();
    render(<RestTimer duration={60} onDone={onDone} />);

    await clickText('Skip');

    expect(screen.getByText(/Go!/)).toBeInTheDocument();
    expect(playTimerDone).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('Dismiss removes the finished banner entirely', async () => {
    render(<RestTimer duration={60} />);

    await advance(61_000);
    expect(screen.getByText(/Go!/)).toBeInTheDocument();

    await clickText('Dismiss');

    expect(screen.queryByText(/Go!/)).not.toBeInTheDocument();
    expect(screen.queryByText('Dismiss')).not.toBeInTheDocument();
  });

  it('+30s extends the timer from now', async () => {
    render(<RestTimer duration={60} />);

    await advance(10_000); // 50s left
    expect(timeShown()).toBe('0:50');

    await clickText('+30s');

    // +30s from now, not from the old end time
    expect(timeShown()).toBe('0:30');

    await advance(25_000);
    expect(timeShown()).toBe('0:05');
  });

  it('+30s is hidden once finished', async () => {
    render(<RestTimer duration={60} />);

    await advance(61_000);

    expect(screen.queryByText('+30s')).not.toBeInTheDocument();
  });
});
