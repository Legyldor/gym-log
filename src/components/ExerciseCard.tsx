import type { LoggedExercise, LoggedSet } from '../types';
import { getLastWeightForExercise, getPersonalBest, getOverloadSuggestion } from '../storage';
import { Dumbbell, Repeat, Moon, ScrollText, Trophy } from 'lucide-react';
import SetInput from './SetInput';
import { formatDateShort, formatWeight } from '../utils';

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

  const completedSets = exercise.sets.length;
  const remainingSets = Math.max(0, exercise.targetSets - completedSets);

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
                {formatWeight(s.weight, unit)}x{s.reps}
                {i < lastSets.length - 1 ? ', ' : ''}
              </span>
            ))}
          </span>
        </div>
      )}

      {pr && (
        <span className="pr-badge">
          <Trophy size={14} className="inline-icon" aria-hidden="true" /> PR: {formatWeight(pr.weight, unit)} x {pr.reps} ({formatDateShort(pr.date)})
        </span>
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

      <div className="sets-list">
        {exercise.sets.map((set, index) => (
          <div key={index} className="logged-set">
            <span className="set-number">Set {index + 1}:</span>
            <span className="set-value">
              {formatWeight(set.weight, unit)} x {set.reps} reps
              {set.note && <span className="set-note"> — {set.note}</span>}
            </span>
            <button
              className="btn icon small danger"
              onClick={() => onRemoveSet(exercise.exerciseId, index)}
              title="Remove set"
            >
              x
            </button>
          </div>
        ))}
        {remainingSets > 0 &&
          Array.from({ length: remainingSets }).map((_, i) => (
            <div key={`remaining-${i}`} className="remaining-set">
              <span className="set-number">Set {completedSets + i + 1}:</span>
              <span className="set-placeholder">-</span>
            </div>
          ))}
      </div>

      <SetInput
        unit={unit}
        lastWeight={lastWeight}
        targetReps={exercise.targetReps}
        weightStep={weightStep}
        onAddSet={(set) => onAddSet(exercise.exerciseId, set)}
        restTimerSeconds={restTimerSeconds}
      />
    </div>
  );
}
