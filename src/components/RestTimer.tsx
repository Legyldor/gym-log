import { useEffect, useRef, useState } from 'react';
import { playTimerDone } from '../sound';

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
  const [remaining, setRemaining] = useState(duration);
  const [finished, setFinished] = useState(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (finished) return;

    const interval = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [finished]);

  useEffect(() => {
    if (finished) {
      playTimerDone();
      onDoneRef.current?.();
    }
  }, [finished]);

  const skip = () => {
    setFinished(true);
    setRemaining(0);
  };

  const addTime = () => {
    setFinished(false);
    setRemaining((prev) => prev + 30);
  };

  const progress = duration > 0 ? Math.max(0, Math.min(1, remaining / duration)) : 0;

  return (
    <div className={`rest-timer ${finished ? 'finished' : ''}`}>
      <span className="rest-time">{finished ? 'Go! 💪' : formatTime(remaining)}</span>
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