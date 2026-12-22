import { useState } from 'react';
import type { LoggedExercise, LoggedSet } from '../types';
import { getLastWeightForExercise, getPersonalBest, getOverloadSuggestion } from '../storage';
import { Dumbbell, Repeat, Moon, ScrollText, Plus, Minus, Check, PenLine } from 'lucide-react';
import RestTimer from './RestTimer';
import { formatWeight, roundWeight } from '../utils';

interface Props {
  exercise: LoggedExercise;
  templateId: string;
  unit: 'kg' | 'lbs';
  restTimerSeconds: number;
  weightStep: number;
  onAddSet: (exerciseId: string, set: LoggedSet) => void;
  onRemoveSet: (exerciseId: string, setIndex: number) => void;
  onViewHistory: (exerciseName: string) => void;
}

interface RowValues {
  weight: string;
  reps: string;
  note: string;
  bodyweight: boolean;
  showNote: boolean;
}

export default function ExerciseCard({
  exercise,
  templateId,
  unit,
  restTimerSeconds,
  weightStep,
  onAddSet,
  onRemoveSet,
  onViewHistory,
}: Props) {
  const lastSets = getLastWeightForExercise(templateId, exercise.exerciseId);
  const lastWeight = lastSets?.[0]?.weight;
  const pr = getPersonalBest(exercise.exerciseName);
  const suggestion = getOverloadSuggestion(
    exercise.exerciseName,
    exercise.targetReps,
    weightStep
  );

  // Per-set draft values, pre-filled from the previous session
  const [drafts, setDrafts] = useState<Record<number, RowValues>>({});
  const [extraCount, setExtraCount] = useState(0);
  const [timerKey, setTimerKey] = useState(0);

  const getDraft = (rowIndex: number): RowValues =>
    drafts[rowIndex] ?? {
      weight: lastWeight !== undefined ? lastWeight.toString() : '',
      reps: exercise.targetReps.toString(),
      note: '',
      bodyweight: false,
      showNote: false,
    };

  const updateDraft = (rowIndex: number, patch: Partial<RowValues>) => {
    setDrafts((d) => ({ ...d, [rowIndex]: { ...getDraft(rowIndex), ...patch } }));
  };

  const adjustWeight = (rowIndex: number, direction: 1 | -1) => {
    const draft = getDraft(rowIndex);
    const current = parseFloat(draft.weight);
    const base = isNaN(current) ? lastWeight ?? 0 : current;
    updateDraft(rowIndex, {
      weight: roundWeight(Math.max(0, base + direction * weightStep)).toString(),
    });
  };

  const adjustReps = (rowIndex: number, direction: 1 | -1) => {
    const draft = getDraft(rowIndex);
    const current = parseInt(draft.reps);
    const base = isNaN(current) ? exercise.targetReps : current;
    updateDraft(rowIndex, { reps: Math.max(1, base + direction).toString() });
  };

  const logRow = (rowIndex: number) => {
    const draft = getDraft(rowIndex);
    const weightNum = draft.bodyweight ? 0 : parseFloat(draft.weight);
    const repsNum = parseInt(draft.reps);

    if (!draft.bodyweight && (isNaN(weightNum) || weightNum < 0)) {
      alert('Please enter a valid weight');
      return;
    }
    if (isNaN(repsNum) || repsNum < 1) {
      alert('Please enter valid reps');
      return;
    }

    const trimmedNote = draft.note.trim();
    onAddSet(exercise.exerciseId, {
      weight: weightNum,
      reps: repsNum,
      ...(trimmedNote ? { note: trimmedNote } : {}),
    });
    // Reset the row for a possible re-log
    updateDraft(rowIndex, {
      note: '',
      showNote: false,
      reps: exercise.targetReps.toString(),
    });
    if (restTimerSeconds > 0) {
      setTimerKey((k) => k + 1);
    }
  };

  const totalRows = exercise.targetSets + extraCount;
  const completedSets = exercise.sets.length;

  const renderRowControls = (rowIndex: number, logged: boolean, logIndex?: number) => {
    const draft = getDraft(rowIndex);

    if (logged && logIndex !== undefined) {
      const set = exercise.sets[logIndex];
      return (
        <>
          <span className="logged-value">
            {formatWeight(set.weight, unit)} × {set.reps}
            {set.note && <span className="set-note"> — {set.note}</span>}
          </span>
          <button
            type="button"
            className="btn icon small danger"
            onClick={() => onRemoveSet(exercise.exerciseId, logIndex)}
            title="Remove set"
          >
            <Minus size={16} aria-hidden="true" />
          </button>
        </>
      );
    }

    return (
      <>
        <div className="input-group mini-stepper">
          <button
            type="button"
            className="btn step small"
            onClick={() => adjustWeight(rowIndex, -1)}
            title={`-${weightStep} ${unit}`}
            disabled={draft.bodyweight}
          >
            <Minus size={16} aria-hidden="true" />
          </button>
          <input
            type="number"
            step={weightStep}
            min="0"
            value={draft.weight}
            onChange={(e) => updateDraft(rowIndex, { weight: e.target.value })}
            placeholder="—"
            className="row-input weight"
            disabled={draft.bodyweight}
          />
          <button
            type="button"
            className="btn step small"
            onClick={() => adjustWeight(rowIndex, 1)}
            title={`+${weightStep} ${unit}`}
            disabled={draft.bodyweight}
          >
            <Plus size={16} aria-hidden="true" />
          </button>
        </div>
        <span className="row-unit">{draft.bodyweight ? 'BW' : unit}</span>
        <div className="input-group mini-stepper">
          <button
            type="button"
            className="btn step small"
            onClick={() => adjustReps(rowIndex, -1)}
            title="-1 rep"
          >
            <Minus size={16} aria-hidden="true" />
          </button>
          <input
            type="number"
            min="1"
            value={draft.reps}
            onChange={(e) => updateDraft(rowIndex, { reps: e.target.value })}
            placeholder="—"
            className="row-input reps"
          />
          <button
            type="button"
            className="btn step small"
            onClick={() => adjustReps(rowIndex, 1)}
            title="+1 rep"
          >
            <Plus size={16} aria-hidden="true" />
          </button>
        </div>
        <button
          type="button"
          className={`btn note-toggle tiny ${draft.showNote ? 'active' : ''}`}
          onClick={() => updateDraft(rowIndex, { showNote: !draft.showNote })}
          title="Add a note"
        >
          <PenLine size={14} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={`btn bodyweight-toggle tiny ${draft.bodyweight ? 'active' : ''}`}
          onClick={() => updateDraft(rowIndex, { bodyweight: !draft.bodyweight })}
          title={draft.bodyweight ? 'Back to weighted set' : 'Bodyweight set (no weight)'}
        >
          BW
        </button>
        <button
          type="button"
          className="btn primary set-check"
          onClick={() => logRow(rowIndex)}
          title="Log set"
        >
          <Check size={18} aria-hidden="true" />
        </button>
        {draft.showNote && (
          <input
            type="text"
            value={draft.note}
            onChange={(e) => updateDraft(rowIndex, { note: e.target.value })}
            placeholder="Note (e.g. belt, felt easy…)"
            className="note-input row-note"
          />
        )}
      </>
    );
  };

  return (
    <div className="exercise-card">
      <div className="exercise-header">
        <h3>
          {exercise.exerciseName}{' '}
          <button
            className="btn history-link"
            onClick={() => onViewHistory(exercise.exerciseName)}
            title="View exercise history"
          >
            <ScrollText size={16} className="inline-icon" aria-hidden="true" />
          </button>
        </h3>
        <span className="target">
          Target: {exercise.targetSets} x {exercise.targetReps}
        </span>
      </div>

      {lastSets && lastSets.length > 0 && (
        <div className="last-session">
          <span className="label">Last:</span>
          <span className="values">
            {lastSets.map((s, i) => (
              <span key={i}>
                {formatWeight(s.weight, unit)}×{s.reps}
                {i < lastSets.length - 1 ? ', ' : ''}
              </span>
            ))}
          </span>
        </div>
      )}

      {pr && (
        <div className="last-session pr">
          <span className="label">PR:</span>
          <span className="values">
            {formatWeight(pr.weight, unit)} × {pr.reps}
          </span>
        </div>
      )}

      {suggestion.kind === 'increase-reps' && (
        <div className="overload-suggestion increase">
          <Dumbbell size={16} className="inline-icon" aria-hidden="true" />
          Bodyweight win! Next session: add 1 rep on every set
        </div>
      )}
      {suggestion.kind === 'increase' && (
        <div className="overload-suggestion increase">
          <Dumbbell size={16} className="inline-icon" aria-hidden="true" />
          <span>
            Next: try <strong>{suggestion.weight} {unit}</strong> — you hit all your
            target reps!
          </span>
        </div>
      )}
      {suggestion.kind === 'hold' && suggestion.reason === 'keep-up' && (
        <div className="overload-suggestion hold">
          <Repeat size={16} className="inline-icon" aria-hidden="true" />
          Repeat last weight — aim for {exercise.targetReps} reps on every set
        </div>
      )}
      {suggestion.kind === 'deload' && (
        <div className="overload-suggestion deload">
          <Moon size={16} className="inline-icon" aria-hidden="true" />
          Tough session — consider dropping ~10% and rebuilding
        </div>
      )}

      <div className="set-rows">
        {exercise.sets.map((_set, logIndex) => (
          <div key={`logged-${logIndex}`} className="set-row done">
            <span className="row-index">Set {logIndex + 1}</span>
            {renderRowControls(exercise.sets.length + logIndex, true, logIndex)}
          </div>
        ))}
        {Array.from({ length: totalRows - completedSets }).map((_, i) => {
          const rowIndex = completedSets + i;
          return (
            <div key={`pending-${rowIndex}`} className="set-row pending">
              <span className="row-index">Set {completedSets + i + 1}</span>
              {renderRowControls(rowIndex, false)}
            </div>
          );
        })}
        {extraCount > 0 && (
          <button
            type="button"
            className="btn ghost remove-extra"
            onClick={() => setExtraCount((c) => c - 1)}
          >
            Remove last extra set
          </button>
        )}
      </div>

      <button
        type="button"
        className="btn ghost add-set"
        onClick={() => setExtraCount((c) => c + 1)}
      >
        <Plus size={16} aria-hidden="true" />
        Add Set
      </button>

      {timerKey > 0 && restTimerSeconds > 0 && (
        <RestTimer key={timerKey} duration={restTimerSeconds} />
      )}
    </div>
  );
}