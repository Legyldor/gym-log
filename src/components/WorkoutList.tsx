import { useState, useEffect } from 'react';
import type { WorkoutTemplate, WorkoutSession, LoggedExercise } from '../types';
import { getTemplates, deleteTemplate, saveActiveSession } from '../storage';
import { generateId } from '../utils';

interface Props {
  onCreateNew: () => void;
  onEdit: (templateId: string) => void;
  onStartSession: (session: WorkoutSession) => void;
  unit: 'kg' | 'lbs';
}

export default function WorkoutList({ onCreateNew, onEdit, onStartSession }: Props) {
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);

  useEffect(() => {
    setTemplates(getTemplates());
  }, []);

  const handleDelete = (id: string) => {
    if (confirm('Delete this workout template?')) {
      deleteTemplate(id);
      setTemplates(getTemplates());
    }
  };

  const handleStartSession = (template: WorkoutTemplate) => {
    const session: WorkoutSession = {
      id: generateId(),
      templateId: template.id,
      templateName: template.name,
      date: new Date().toISOString(),
      exercises: template.exercises.map((ex): LoggedExercise => ({
        exerciseId: ex.id,
        exerciseName: ex.name,
        targetSets: ex.targetSets,
        targetReps: ex.targetReps,
        sets: [],
      })),
      completed: false,
    };
    saveActiveSession(session);
    onStartSession(session);
  };

  return (
    <div className="workout-list">
      <div className="header">
        <h1>Workouts</h1>
        <button className="btn primary" onClick={onCreateNew}>
          + New
        </button>
      </div>

      {templates.length === 0 ? (
        <div className="empty-state">
          <p>No workout templates yet.</p>
          <p>Create one to get started!</p>
        </div>
      ) : (
        <div className="templates">
          {templates.map((template) => (
            <div key={template.id} className="template-card">
              <div className="template-info">
                <h2>{template.name}</h2>
                <p className="exercise-count">
                  {template.exercises.length} exercise{template.exercises.length !== 1 ? 's' : ''}
                </p>
                <ul className="exercise-preview">
                  {template.exercises.slice(0, 3).map((ex) => (
                    <li key={ex.id}>
                      {ex.name} ({ex.targetSets}x{ex.targetReps})
                    </li>
                  ))}
                  {template.exercises.length > 3 && (
                    <li>+{template.exercises.length - 3} more</li>
                  )}
                </ul>
              </div>
              <div className="template-actions">
                <button
                  className="btn primary"
                  onClick={() => handleStartSession(template)}
                >
                  Start
                </button>
                <button className="btn secondary" onClick={() => onEdit(template.id)}>
                  Edit
                </button>
                <button className="btn danger" onClick={() => handleDelete(template.id)}>
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
