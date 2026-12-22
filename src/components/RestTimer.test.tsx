import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { act } from 'react';
import RestTimer from '../components/RestTimer';
import { playTimerDone } from '../sound';

// Wrap in act() so React flushes state updates around fake timer advancement.
function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

// fireEvent wrapped in act() so React flushes the click's state update.
function clickText(text: string) {
  act(() => {
    fireEvent.click(screen.getByText(text));
  });
}

function timeShown(): string {
  return document.querySelector('.rest-time')?.textContent ?? '';
}

describe('RestTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(playTimerDone).mockClear();
  });

  it('counts down and shows the remaining time', () => {
    render(<RestTimer duration={90} />);
    expect(screen.getByText('1:30')).toBeInTheDocument();

    advance(10_000);
    expect(screen.getByText('1:20')).toBeInTheDocument();
  });

  it('shows Go! and plays the sound when time is up', () => {
    render(<RestTimer duration={60} />);

    advance(61_000);

    expect(screen.getByText(/Go!/)).toBeInTheDocument();
    expect(playTimerDone).toHaveBeenCalledTimes(1);
  });

  it('calls onDone exactly once when finished', () => {
    const onDone = vi.fn();
    render(<RestTimer duration={60} onDone={onDone} />);

    advance(61_000);
    // A few extra ticks must not re-fire it
    advance(5_000);

    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('Skip ends the timer immediately without playing the sound', () => {
    const onDone = vi.fn();
    render(<RestTimer duration={60} onDone={onDone} />);

    clickText('Skip');

    expect(screen.getByText(/Go!/)).toBeInTheDocument();
    expect(playTimerDone).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('Dismiss removes the finished banner entirely', () => {
    render(<RestTimer duration={60} />);

    advance(61_000);
    expect(screen.getByText(/Go!/)).toBeInTheDocument();

    clickText('Dismiss');

    expect(screen.queryByText(/Go!/)).not.toBeInTheDocument();
    expect(screen.queryByText('Dismiss')).not.toBeInTheDocument();
  });

  it('+30s extends the timer from now', () => {
    render(<RestTimer duration={60} />);

    advance(10_000); // 50s left
    expect(timeShown()).toBe('0:50');

    clickText('+30s');

    // +30s from now, not from the old end time
    expect(timeShown()).toBe('0:30');

    advance(25_000);
    expect(timeShown()).toBe('0:05');
  });

  it('+30s is hidden once finished', () => {
    render(<RestTimer duration={60} />);

    advance(61_000);

    expect(screen.queryByText('+30s')).not.toBeInTheDocument();
  });
});
