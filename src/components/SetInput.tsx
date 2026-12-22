import { useState, useEffect, useRef } from 'react';
import { Plus, Minus, Check, PenLine } from 'lucide-react';
import type { LoggedSet } from '../types';
import { roundWeight } from '../utils';
import RestTimer from './RestTimer';

interface Props {
  unit: 'kg' | 'lbs';
  lastWeight?: number;
  targetReps: number;
  weightStep: number;
  onAddSet: (set: LoggedSet) => void;
  restTimerSeconds: number;
}

export default function SetInput({
  unit,
  lastWeight,
  targetReps,
  weightStep,
  onAddSet,
  restTimerSeconds,
}: Props) {
  const [weight, setWeight] = useState(lastWeight?.toString() || '');
  const [reps, setReps] = useState(targetReps.toString());
  const [note, setNote] = useState('');
  const [showNote, setShowNote] = useState(false);
  const [timerKey, setTimerKey] = useState(0); // bump to restart the timer
  const [bodyweight, setBodyweight] = useState(false);
  const [justLogged, setJustLogged] = useState(false);
  const flashTimeout = useRef<number | undefined>(undefined);

  // Clean up the flash timer on unmount
  useEffect(() => () => window.clearTimeout(flashTimeout.current), []);

  // Pre-fill the weight when it becomes known (e.g. after loading last session)
  useEffect(() => {
    if (lastWeight !== undefined && weight === '') {
      setWeight(lastWeight.toString());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastWeight]);

  const adjustWeight = (direction: 1 | -1) => {
    const current = parseFloat(weight);
    const base = isNaN(current) ? lastWeight ?? 0 : current;
    setWeight(roundWeight(Math.max(0, base + direction * weightStep)).toString());
  };

  const adjustReps = (direction: 1 | -1) => {
    const current = parseInt(reps);
    const base = isNaN(current) ? targetReps : current;
    setReps(Math.max(1, base + direction).toString());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const weightNum = bodyweight ? 0 : parseFloat(weight);
    const repsNum = parseInt(reps);

    if (!bodyweight && (isNaN(weightNum) || weightNum < 0)) {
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

    // Brief "Logged!" confirmation on the button
    setJustLogged(true);
    window.clearTimeout(flashTimeout.current);
    flashTimeout.current = window.setTimeout(() => setJustLogged(false), 1200);
  };

  return (
    <div className="set-input-block">
      <form className="set-input" onSubmit={handleSubmit}>
        <div className="set-row">
          <span className="field-label">Weight</span>
          {!bodyweight && (
            <div className="input-group weight-stepper">
              <button
                type="button"
                className="btn step"
                onClick={() => adjustWeight(-1)}
                title={`-${weightStep} ${unit}`}
              >
                <Minus size={18} aria-hidden="true" />
              </button>
              <input
                type="number"
                step={weightStep}
                min="0"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="Weight"
                className="weight-input"
                aria-label="Weight"
              />
              <button
                type="button"
                className="btn step"
                onClick={() => adjustWeight(1)}
                title={`+${weightStep} ${unit}`}
              >
                <Plus size={18} aria-hidden="true" />
              </button>
            </div>
          )}
          <span className="unit">{bodyweight ? 'BW' : unit}</span>
        </div>
        <div className="set-row">
          <span className="field-label">Reps</span>
          <div className="input-group weight-stepper">
            <button
              type="button"
              className="btn step"
              onClick={() => adjustReps(-1)}
              title="-1 rep"
            >
              <Minus size={18} aria-hidden="true" />
            </button>
            <input
              type="number"
              min="1"
              value={reps}
              onChange={(e) => setReps(e.target.value)}
              placeholder="Reps"
              className="weight-input reps-input"
              aria-label="Reps"
            />
            <button
              type="button"
              className="btn step"
              onClick={() => adjustReps(1)}
              title="+1 rep"
            >
              <Plus size={18} aria-hidden="true" />
            </button>
          </div>
          <span className="unit spacer" aria-hidden="true" />
        </div>
        {showNote && (
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Note (e.g. belt, felt easy…)"
            className="note-input"
            aria-label="Set note"
          />
        )}
        <div className="set-row options-row">
          <button
            type="button"
            className={`btn bodyweight-toggle ${bodyweight ? 'active' : ''}`}
            onClick={() => setBodyweight((v) => !v)}
            title={bodyweight ? 'Back to weighted sets' : 'Bodyweight set (no weight)'}
          >
            BW
          </button>
          <button
            type="button"
            className={`btn note-toggle ${showNote ? 'active' : ''}`}
            onClick={() => setShowNote((v) => !v)}
            title="Add a note"
          >
            <PenLine size={16} aria-hidden="true" />
            <span>{showNote ? 'Hide note' : 'Add note'}</span>
          </button>
        </div>
        <button
          type="submit"
          className={`btn primary log-set-btn${justLogged ? ' logged' : ''}`}
        >
          <Check size={20} aria-hidden="true" />
          {justLogged ? 'Logged!' : 'Log Set'}
        </button>
      </form>
      {timerKey > 0 && restTimerSeconds > 0 && (
        <RestTimer key={timerKey} duration={restTimerSeconds} />
      )}
    </div>
  );
}