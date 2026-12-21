import { useState, useEffect } from 'react';
import type { WorkoutSession } from '../types';
import { getSessions, deleteSession } from '../storage';
import { formatDate } from '../utils';

interface Props {
  unit: 'kg' | 'lbs';
  onViewSession: (sessionId: string) => void;
  onExercises: () => void;
}

export default function History({ unit, onViewSession, onExercises }: Props) {
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);

  useEffect(() => {
    setSessions(getSessions().filter((s) => s.completed));
  }, []);

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Delete this session?')) {
      deleteSession(id);
      setSessions(getSessions().filter((s) => s.completed));
    }
  };

  const getTotalVolume = (session: WorkoutSession): number => {
    return session.exercises.reduce((total, ex) => {
      return total + ex.sets.reduce((exTotal, set) => exTotal + set.weight * set.reps, 0);
    }, 0);
  };

  const getTotalSets = (session: WorkoutSession): number => {
    return session.exercises.reduce((total, ex) => total + ex.sets.length, 0);
  };

  return (
    <div className="history">
      <div className="history-header">
        <h1>History</h1>
        <button className="btn secondary small" onClick={onExercises}>
          📜 Exercises
        </button>
      </div>

      {sessions.length === 0 ? (
        <div className="empty-state">
          <p>No completed workouts yet.</p>
          <p>Start a workout to see your history here!</p>
        </div>
      ) : (
        <div className="session-list">
          {sessions.map((session) => (
            <div
              key={session.id}
              className="session-card"
              onClick={() => onViewSession(session.id)}
            >
              <div className="session-info">
                <h2>{session.templateName}</h2>
                <p className="session-date">{formatDate(session.date)}</p>
              </div>
              <div className="session-stats">
                <span>{getTotalSets(session)} sets</span>
                <span className="separator">|</span>
                <span>
                  {Math.round(getTotalVolume(session))} {unit} volume
                </span>
              </div>
              <button
                className="btn icon danger"
                onClick={(e) => handleDelete(session.id, e)}
                title="Delete session"
              >
                X
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
