import { getSession } from '../storage';
import { formatDate, formatWeight } from '../utils';

interface Props {
  sessionId: string;
  unit: 'kg' | 'lbs';
  onBack: () => void;
}

export default function SessionDetail({ sessionId, unit, onBack }: Props) {
  const session = getSession(sessionId);

  if (!session) {
    return (
      <div className="session-detail">
        <button className="btn back" onClick={onBack}>
          &larr; Back
        </button>
        <p>Session not found.</p>
      </div>
    );
  }

  const getTotalVolume = (): number => {
    return session.exercises.reduce((total, ex) => {
      return total + ex.sets.reduce((exTotal, set) => exTotal + set.weight * set.reps, 0);
    }, 0);
  };

  const getTotalSets = (): number => {
    return session.exercises.reduce((total, ex) => total + ex.sets.length, 0);
  };

  return (
    <div className="session-detail">
      <div className="header">
        <button className="btn back" onClick={onBack}>
          &larr; Back
        </button>
        <h1>{session.templateName}</h1>
      </div>

      <div className="session-meta">
        <p className="date">{formatDate(session.date)}</p>
        <div className="stats">
          <span>{getTotalSets()} total sets</span>
          <span className="separator">|</span>
          <span>{Math.round(getTotalVolume())} {unit} total volume</span>
        </div>
      </div>

      <div className="exercises">
        {session.exercises.map((exercise) => (
          <div key={exercise.exerciseId} className="exercise-detail">
            <h3>{exercise.exerciseName}</h3>
            {exercise.sets.length === 0 ? (
              <p className="no-sets">No sets logged</p>
            ) : (
              <ul className="sets-list">
                {exercise.sets.map((set, index) => (
                  <li key={index}>
                    <span className="set-number">Set {index + 1}:</span>
                    <span className="set-value">
                      {formatWeight(set.weight, unit)} x {set.reps} reps
                      {set.note && <span className="set-note"> — {set.note}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
