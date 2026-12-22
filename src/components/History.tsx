import { useState, useEffect } from 'react';
import { Flame, ScrollText } from 'lucide-react';
import type { WorkoutSession } from '../types';
import { getSessions, deleteSession } from '../storage';
import { formatDate } from '../utils';
import ConfirmDialog from './ConfirmDialog';

interface Props {
  unit: 'kg' | 'lbs';
  onViewSession: (sessionId: string) => void;
  onExercises: () => void;
}

export default function History({ unit, onViewSession, onExercises }: Props) {
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setSessions(getSessions().filter((s) => s.completed));
  }, []);

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setPendingDeleteId(id);
  };

  const doDelete = () => {
    if (pendingDeleteId) {
      deleteSession(pendingDeleteId);
      setSessions(getSessions().filter((s) => s.completed));
    }
    setPendingDeleteId(null);
  };

  const getTotalVolume = (session: WorkoutSession): number => {
    return session.exercises.reduce((total, ex) => {
      return total + ex.sets.reduce((exTotal, set) => exTotal + set.weight * set.reps, 0);
    }, 0);
  };

  const getTotalSets = (session: WorkoutSession): number => {
    return session.exercises.reduce((total, ex) => total + ex.sets.length, 0);
  };

  // Consecutive-day streak (training streak, fun metric)
  const computeStreak = (): number => {
    if (sessions.length === 0) return 0;
    const dayKey = (iso: string) => {
      const d = new Date(iso);
      return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    };
    const days = new Set(sessions.map((s) => dayKey(s.date)));
    let streak = 0;
    const cursor = new Date();
    // Allow streak to start from yesterday if nothing trained today yet
    if (!days.has(dayKey(cursor.toISOString()))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (days.has(dayKey(cursor.toISOString()))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  };

  const streak = computeStreak();

  return (
    <div className="history">
      <div className="history-header">
        <h1>History</h1>
        <button className="btn secondary small" onClick={onExercises}>
          <ScrollText size={16} className="inline-icon" aria-hidden="true" /> Exercises
        </button>
      </div>

      {sessions.length === 0 ? (
        <div className="empty-state">
          <p>No completed workouts yet.</p>
          <p>Start a workout to see your history here!</p>
        </div>
      ) : (
        <>
          {streak > 0 && (
            <div className="streak-banner">
              <Flame size={18} className="streak-flame inline-icon" aria-hidden="true" />
              <span>
                <strong>{streak}</strong> day training streak — keep it going!
              </span>
            </div>
          )}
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
        </>
      )}
      {pendingDeleteId && (
        <ConfirmDialog
          title="Delete session?"
          message="This session will be permanently removed from your history."
          confirmLabel="Delete"
          onConfirm={doDelete}
          onCancel={() => setPendingDeleteId(null)}
        />
      )}
    </div>
  );
}
