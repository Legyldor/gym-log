import type { LoggedExercise, LoggedSet } from '../types';
import { getLastWeightForExercise } from '../storage';
import SetInput from './SetInput';

interface Props {
  exercise: LoggedExercise;
  templateId: string;
  unit: 'kg' | 'lbs';
  onAddSet: (exerciseId: string, set: LoggedSet) => void;
  onRemoveSet: (exerciseId: string, setIndex: number) => void;
}

export default function ExerciseCard({
  exercise,
  templateId,
  unit,
  onAddSet,
  onRemoveSet,
}: Props) {
  const lastSets = getLastWeightForExercise(templateId, exercise.exerciseId);
  const lastWeight = lastSets?.[0]?.weight;

  const completedSets = exercise.sets.length;
  const remainingSets = Math.max(0, exercise.targetSets - completedSets);

  return (
    <div className="exercise-card">
      <div className="exercise-header">
        <h3>{exercise.exerciseName}</h3>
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
                {s.weight}{unit}x{s.reps}
                {i < lastSets.length - 1 ? ', ' : ''}
              </span>
            ))}
          </span>
        </div>
      )}

      <div className="sets-list">
        {exercise.sets.map((set, index) => (
          <div key={index} className="logged-set">
            <span className="set-number">Set {index + 1}:</span>
            <span className="set-value">
              {set.weight} {unit} x {set.reps} reps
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
        onAddSet={(set) => onAddSet(exercise.exerciseId, set)}
      />
    </div>
  );
}
