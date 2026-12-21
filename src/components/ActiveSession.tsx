import { useState, useEffect } from 'react';
import type { WorkoutSession, LoggedSet } from '../types';
import { getActiveSession, saveActiveSession, clearActiveSession, saveSession } from '../storage';
import { formatDate } from '../utils';
import { unlockAudio } from '../sound';
import ExerciseCard from './ExerciseCard';

interface Props {
  sessionId: string;
  unit: 'kg' | 'lbs';
  restTimerSeconds: number;
  onEnd: () => void;
  onViewExerciseHistory: (exerciseName: string) => void;
}

export default function ActiveSession({
  sessionId,
  unit,
  restTimerSeconds,
  onEnd,
  onViewExerciseHistory,
}: Props) {
  const [session, setSession] = useState<WorkoutSession | null>(null);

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

  const handleFinish = () => {
    if (!session) return;

    const hasAnySets = session.exercises.some((ex) => ex.sets.length > 0);
    if (!hasAnySets) {
      if (confirm('No sets logged. Discard this session?')) {
        clearActiveSession();
        onEnd();
      }
      return;
    }

    const completedSession: WorkoutSession = {
      ...session,
      completed: true,
    };

    saveSession(completedSession);
    clearActiveSession();
    onEnd();
  };

  const handleCancel = () => {
    if (confirm('Discard this workout session?')) {
      clearActiveSession();
      onEnd();
    }
  };

  if (!session) {
    return <div className="loading">Loading...</div>;
  }

  const totalSets = session.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);

  const handleFirstInteraction = () => {
    unlockAudio(); // required by mobile browsers for timer sound
    document.removeEventListener('touchstart', handleFirstInteraction);
    document.removeEventListener('click', handleFirstInteraction);
  };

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
            onAddSet={handleAddSet}
            onRemoveSet={handleRemoveSet}
            onViewHistory={onViewExerciseHistory}
          />
        ))}
      </div>

      <div className="session-actions">
        <button className="btn danger" onClick={handleCancel}>
          Cancel
        </button>
        <button className="btn primary large" onClick={handleFinish}>
          Finish Workout
        </button>
      </div>
    </div>
  );
}
