import { useEffect, useRef, useState } from 'react';
import { Dumbbell } from 'lucide-react';
import { playTimerDone } from '../sound';
import { getSettings } from '../storage';

interface Props {
  duration: number; // seconds, for the initial value
  onDone?: () => void;
}

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function RestTimer({ duration, onDone }: Props) {
  // Store the absolute end time instead of counting down: setInterval is
  // throttled/paused when the tab is in the background or the screen is off,
  // but Date.now() keeps advancing, so the timer stays accurate.
  const endTimeRef = useRef<number>(Date.now() + duration * 1000);
  const [remaining, setRemaining] = useState(duration);
  const [finished, setFinished] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (finished) return;

    const tick = () => {
      const secsLeft = Math.ceil((endTimeRef.current - Date.now()) / 1000);
      if (secsLeft <= 0) {
        setRemaining(0);
        setFinished(true);
      } else {
        setRemaining(secsLeft);
      }
    };

    tick(); // recompute immediately on mount / resume

    const interval = setInterval(tick, 250);

    // Also recompute when the app becomes visible again (mobile resume)
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [finished]);

  useEffect(() => {
    if (finished) {
      playTimerDone();
      onDoneRef.current?.();

      // System notification (works with the screen off when the app is
      // installed as a PWA on iOS 16.4+; harmless no-op otherwise)
      if (getSettings().notifyRestEnd && 'Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification('Rest over!', { body: 'Time for your next set.' });
        } catch {
          // Notification constructor can throw on iOS outside a PWA — ignore
        }
      }
    }
  }, [finished]);

  const skip = () => {
    if (finished) {
      // Timer already ended: remove the 'Go!' banner entirely.
      setDismissed(true);
      return;
    }
    setFinished(true);
    setRemaining(0);
  };

  const addTime = () => {
    // Extend from now (not from the old end time) so +30s is always real
    endTimeRef.current = Date.now() + 30_000;
    setFinished(false);
    setRemaining(30);
  };

  const progress = duration > 0 ? Math.max(0, Math.min(1, remaining / duration)) : 0;

  if (dismissed) return null;

  return (
    <div className={`rest-timer ${finished ? 'finished' : ''}`}>
      <span className="rest-time">{finished ? (
          <span className="go-label">Go! <Dumbbell size={18} className="inline-icon" aria-hidden="true" /></span>
        ) : (
          formatTime(remaining)
        )}</span>
      <div className="rest-actions">
        {!finished && (
          <button className="btn secondary small" onClick={addTime}>
            +30s
          </button>
        )}
        <button className="btn secondary small" onClick={skip}>
          {finished ? 'Dismiss' : 'Skip'}
        </button>
      </div>
      <div
        className="rest-progress"
        style={{ width: `${progress * 100}%` }}
      />
    </div>
  );
}