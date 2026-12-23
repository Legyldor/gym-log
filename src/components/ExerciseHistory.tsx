import { getExerciseHistory, getPersonalBest } from '../storage';
import { Trophy } from 'lucide-react';
import { formatDateShort, formatTimeAgo, formatWeight } from '../utils';

interface Props {
  exerciseName: string;
  unit: 'kg' | 'lbs';
  // Opened from an active workout: Back label tells the user where they'll go
  fromSession?: boolean;
  onBack: () => void;
  onViewSession: (sessionId: string) => void;
}

export default function ExerciseHistory({
  exerciseName,
  unit,
  fromSession,
  onBack,
  onViewSession,
}: Props) {
  const history = getExerciseHistory(exerciseName);
  const pr = getPersonalBest(exerciseName);
  const totalSets = history.reduce((sum, entry) => sum + entry.sets.length, 0);

  return (
    <div className="exercise-history">
      <div className="header">
        <button className="btn back" onClick={onBack}>
          &larr; {fromSession ? 'Back to workout' : 'Back'}
        </button>
        <h1>{exerciseName}</h1>
      </div>

      {history.length === 0 ? (
        <div className="empty-state">
          <p className="empty-text">No completed sessions yet for this exercise.</p>
        </div>
      ) : (
        <>
          <div className="exercise-history-summary">
            {pr && (
              <span className="pr-badge">
                <Trophy size={14} className="inline-icon" aria-hidden="true" /> PR: {formatWeight(pr.weight, unit)} x {pr.reps} ({formatDateShort(pr.date)})
              </span>
            )}
            <span className="sessions-count">
              {history.length} session{history.length > 1 ? 's' : ''} &middot;{' '}
              {totalSets} sets
            </span>
          </div>

          <div className="exercise-history-list">
            {history.map((entry) => (
              <div
                key={entry.sessionId}
                className="history-entry"
                onClick={() => onViewSession(entry.sessionId)}
              >
                <div className="history-entry-header">
                  <span className="history-entry-date">{formatDateShort(entry.date)}</span>
                  <span className="history-entry-template">
                    {entry.templateName} &middot; {formatTimeAgo(entry.date)}
                  </span>
                </div>
                <div className="history-entry-sets">
                  {entry.sets.map((set, i) => (
                    <span key={i} className="history-set-chip">
                      {formatWeight(set.weight, unit)}x{set.reps}
                    </span>
                  ))}
                </div>
                {entry.sets.some((s) => s.note) && (
                  <div className="history-entry-notes">
                    {entry.sets
                      .map((set, i) => (set.note ? `#${i + 1}: ${set.note}` : null))
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}