import { useState } from 'react';
import type { LoggedSet } from '../types';
import RestTimer from './RestTimer';

interface Props {
  unit: 'kg' | 'lbs';
  lastWeight?: number;
  targetReps: number;
  onAddSet: (set: LoggedSet) => void;
  restTimerSeconds: number;
}

export default function SetInput({
  unit,
  lastWeight,
  targetReps,
  onAddSet,
  restTimerSeconds,
}: Props) {
  const [weight, setWeight] = useState(lastWeight?.toString() || '');
  const [reps, setReps] = useState(targetReps.toString());
  const [note, setNote] = useState('');
  const [showNote, setShowNote] = useState(false);
  const [timerKey, setTimerKey] = useState(0); // bump to restart the timer

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const weightNum = parseFloat(weight);
    const repsNum = parseInt(reps);

    if (isNaN(weightNum) || weightNum < 0) {
      alert('Please enter a valid weight');
      return;
    }

    if (isNaN(repsNum) || repsNum < 1) {
      alert('Please enter valid reps');
      return;
    }

    const trimmedNote = note.trim();
    onAddSet({
      weight: weightNum,
      reps: repsNum,
      ...(trimmedNote ? { note: trimmedNote } : {}),
    });
    // Keep weight for next set, reset reps to target and clear note
    setReps(targetReps.toString());
    setNote('');
    setShowNote(false);
    // Start the rest timer
    if (restTimerSeconds > 0) {
      setTimerKey((k) => k + 1);
    }
  };

  return (
    <div className="set-input-block">
      <form className="set-input" onSubmit={handleSubmit}>
        <div className="input-group">
          <input
            type="number"
            step="0.5"
            min="0"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            placeholder="Weight"
            className="weight-input"
          />
          <span className="unit">{unit}</span>
        </div>
        <div className="input-group">
          <input
            type="number"
            min="1"
            value={reps}
            onChange={(e) => setReps(e.target.value)}
            placeholder="Reps"
            className="reps-input"
          />
          <span className="unit">reps</span>
        </div>
        <button
          type="button"
          className={`btn note-toggle ${showNote ? 'active' : ''}`}
          onClick={() => setShowNote((v) => !v)}
          title="Add a note"
        >
          ✎
        </button>
        <button type="submit" className="btn primary">
          + Add
        </button>
        {showNote && (
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Note (e.g. belt, felt easy…)"
            className="note-input"
          />
        )}
      </form>
      {timerKey > 0 && restTimerSeconds > 0 && (
        <RestTimer key={timerKey} duration={restTimerSeconds} />
      )}
    </div>
  );
}