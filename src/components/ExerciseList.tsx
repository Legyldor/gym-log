import { getExercisedNames, getExerciseHistory, getPersonalBest } from '../storage';
import { formatDateShort } from '../utils';

interface Props {
  unit: 'kg' | 'lbs';
  onBack: () => void;
  onSelect: (exerciseName: string) => void;
}

export default function ExerciseList({ unit, onBack, onSelect }: Props) {
  const names = getExercisedNames();

  return (
    <div className="exercise-list-view">
      <div className="header">
        <button className="btn back" onClick={onBack}>&larr; Back</button>
        <h1>Exercises</h1>
      </div>
      {names.length === 0 ? (
        <div className="empty-state">
          <p className="empty-text">
            Complete a workout to start building exercise history.
          </p>
        </div>
      ) : (
        <div className="exercise-tiles">
          {names.map((name) => {
            const history = getExerciseHistory(name);
            const pr = getPersonalBest(name);
            const last = history[0];
            return (
              <button
                key={name}
                className="exercise-tile"
                onClick={() => onSelect(name)}
              >
                <span className="exercise-tile-name">{name}</span>
                <span className="exercise-tile-stats">
                  {history.length} session{history.length > 1 ? 's' : ''}
                  {pr && (
                    <>
                      {' · '}
                      <span className="pr-text">
                        PR {pr.weight}
                        {unit} x {pr.reps}
                      </span>
                    </>
                  )}
                </span>
                {last && (
                  <span className="exercise-tile-last">
                    Last: {formatDateShort(last.date)} —{' '}
                    {last.sets.map((s) => `${s.weight}x${s.reps}`).join(', ')}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}