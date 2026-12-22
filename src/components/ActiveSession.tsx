import { useState, useEffect } from 'react';
import type { WorkoutSession, LoggedSet } from '../types';
import { getActiveSession, saveActiveSession, clearActiveSession, saveSession } from '../storage';
import { formatDate } from '../utils';
import { unlockAudio } from '../sound';
import ExerciseCard from './ExerciseCard';
import ConfirmDialog from './ConfirmDialog';

interface Props {
  sessionId: string;
  unit: 'kg' | 'lbs';
  restTimerSeconds: number;
  weightStep: number;
  onEnd: () => void;
  onViewExerciseHistory: (exerciseName: string) => void;
}

export default function ActiveSession({
  sessionId,
  unit,
  restTimerSeconds,
  weightStep,
  onEnd,
  onViewExerciseHistory,
}: Props) {
  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [dialog, setDialog] = useState<'finish' | 'cancel' | 'empty' | null>(null);

  // Unlock audio on first user interaction (required by mobile browsers)
  useEffect(() => {
    const handler = () => {
      unlockAudio();
      document.removeEventListener('touchstart', handler);
      document.removeEventListener('click', handler);
    };
    document.addEventListener('touchstart', handler);
    document.addEventListener('click', handler);
    return () => {
      document.removeEventListener('touchstart', handler);
      document.removeEventListener('click', handler);
    };
  }, []);

  useEffect(() => {
    const active = getActiveSession();
    if (active && active.id === sessionId) {
      setSession(active);
    }
  }, [sessionId]);

  const updateSession = (updated: WorkoutSession) => {
    setSession(updated);
    saveActiveSession(updated);
  };

  const handleAddSet = (exerciseId: string, set: LoggedSet) => {
    if (!session) return;

    const updated: WorkoutSession = {
      ...session,
      exercises: session.exercises.map((ex) =>
        ex.exerciseId === exerciseId
          ? { ...ex, sets: [...ex.sets, set] }
          : ex
      ),
    };
    updateSession(updated);
  };

  const handleRemoveSet = (exerciseId: string, setIndex: number) => {
    if (!session) return;

    const updated: WorkoutSession = {
      ...session,
      exercises: session.exercises.map((ex) =>
        ex.exerciseId === exerciseId
          ? { ...ex, sets: ex.sets.filter((_, i) => i !== setIndex) }
          : ex
      ),
    };
    updateSession(updated);
  };

  const handleFinishClick = () => {
    if (!session) return;

    const hasAnySets = session.exercises.some((ex) => ex.sets.length > 0);
    setDialog(hasAnySets ? 'finish' : 'empty');
  };

  const doFinish = () => {
    if (!session) return;

    const completedSession: WorkoutSession = {
      ...session,
      completed: true,
    };

    saveSession(completedSession);
    clearActiveSession();
    onEnd();
  };

  const doDiscardEmpty = () => {
    clearActiveSession();
    onEnd();
  };

  const handleCancelClick = () => {
    setDialog('cancel');
  };

  const doCancel = () => {
    clearActiveSession();
    onEnd();
  };

  if (!session) {
    return <div className="loading">Loading...</div>;
  }

  const totalSets = session.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);

  return (
    <div className="active-session">
      <div className="session-header">
        <div className="session-info">
          <h1>{session.templateName}</h1>
          <p className="session-date">{formatDate(session.date)}</p>
        </div>
        <div className="session-stats">
          <span>{totalSets} sets logged</span>
        </div>
      </div>

      <div className="exercises">
        {session.exercises.map((exercise) => (
          <ExerciseCard
            key={exercise.exerciseId}
            exercise={exercise}
            templateId={session.templateId}
            unit={unit}
            restTimerSeconds={restTimerSeconds}
            weightStep={weightStep}
            onAddSet={handleAddSet}
            onRemoveSet={handleRemoveSet}
            onViewHistory={onViewExerciseHistory}
          />
        ))}
      </div>

      <div className="session-actions">
        <button className="btn danger" onClick={handleCancelClick}>
          Cancel
        </button>
        <button className="btn primary large" onClick={handleFinishClick}>
          Finish Workout
        </button>
      </div>

      {dialog === 'finish' && (
        <ConfirmDialog
          title="Finish workout?"
          confirmLabel="Finish"
          tone="primary"
          onConfirm={() => {
            setDialog(null);
            doFinish();
          }}
          onCancel={() => setDialog(null)}
        />
      )}

      {dialog === 'cancel' && (
        <ConfirmDialog
          title="Discard workout?"
          message="All logged sets for this session will be lost. This cannot be undone."
          confirmLabel="Discard"
          onConfirm={() => {
            setDialog(null);
            doCancel();
          }}
          onCancel={() => setDialog(null)}
        />
      )}

      {dialog === 'empty' && (
        <ConfirmDialog
          title="No sets logged"
          message="You haven't logged any sets yet. Discard this session?"
          confirmLabel="Discard"
          onConfirm={() => {
            setDialog(null);
            doDiscardEmpty();
          }}
          onCancel={() => setDialog(null)}
        />
      )}
    </div>
  );
}
