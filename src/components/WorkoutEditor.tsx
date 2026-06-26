import { useState, useEffect } from 'react';
import type { WorkoutTemplate, ExerciseTemplate } from '../types';
import { getTemplate, saveTemplate } from '../storage';
import { generateId } from '../utils';
import ExerciseEditor from './ExerciseEditor';

interface Props {
  templateId?: string;
  onBack: () => void;
  onSave: () => void;
}

export default function WorkoutEditor({ templateId, onBack, onSave }: Props) {
  const [name, setName] = useState('');
  const [exercises, setExercises] = useState<ExerciseTemplate[]>([]);
  const [editingExercise, setEditingExercise] = useState<ExerciseTemplate | null>(null);
  const [isAddingExercise, setIsAddingExercise] = useState(false);

  const isEditing = !!templateId;

  useEffect(() => {
    if (templateId) {
      const template = getTemplate(templateId);
      if (template) {
        setName(template.name);
        setExercises(template.exercises);
      }
    }
  }, [templateId]);

  const handleSave = () => {
    if (!name.trim()) {
      alert('Please enter a workout name');
      return;
    }
    if (exercises.length === 0) {
      alert('Please add at least one exercise');
      return;
    }

    const template: WorkoutTemplate = {
      id: templateId || generateId(),
      name: name.trim(),
      exercises,
    };

    saveTemplate(template);
    onSave();
  };

  const handleAddExercise = (exercise: ExerciseTemplate) => {
    setExercises([...exercises, exercise]);
    setIsAddingExercise(false);
  };

  const handleUpdateExercise = (updated: ExerciseTemplate) => {
    setExercises(exercises.map((ex) => (ex.id === updated.id ? updated : ex)));
    setEditingExercise(null);
  };

  const handleDeleteExercise = (id: string) => {
    setExercises(exercises.filter((ex) => ex.id !== id));
  };

  const moveExercise = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= exercises.length) return;
    
    const newExercises = [...exercises];
    [newExercises[index], newExercises[newIndex]] = [newExercises[newIndex], newExercises[index]];
    setExercises(newExercises);
  };

  if (isAddingExercise) {
    return (
      <ExerciseEditor
        onSave={handleAddExercise}
        onCancel={() => setIsAddingExercise(false)}
      />
    );
  }

  if (editingExercise) {
    return (
      <ExerciseEditor
        exercise={editingExercise}
        onSave={handleUpdateExercise}
        onCancel={() => setEditingExercise(null)}
      />
    );
  }

  return (
    <div className="workout-editor">
      <div className="header">
        <button className="btn back" onClick={onBack}>
          &larr; Back
        </button>
        <h1>{isEditing ? 'Edit Workout' : 'New Workout'}</h1>
      </div>

      <div className="form-group">
        <label htmlFor="workout-name">Workout Name</label>
        <input
          id="workout-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g., Push Day, Leg Day"
        />
      </div>

      <div className="exercises-section">
        <div className="section-header">
          <h2>Exercises</h2>
          <button className="btn secondary" onClick={() => setIsAddingExercise(true)}>
            + Add Exercise
          </button>
        </div>

        {exercises.length === 0 ? (
          <p className="empty-text">No exercises yet. Add one to get started.</p>
        ) : (
          <ul className="exercise-list">
            {exercises.map((ex, index) => (
              <li key={ex.id} className="exercise-item">
                <div className="exercise-info">
                  <span className="exercise-name">{ex.name}</span>
                  <span className="exercise-target">
                    {ex.targetSets} sets x {ex.targetReps} reps
                  </span>
                </div>
                <div className="exercise-actions">
                  <button
                    className="btn icon"
                    onClick={() => moveExercise(index, 'up')}
                    disabled={index === 0}
                  >
                    &uarr;
                  </button>
                  <button
                    className="btn icon"
                    onClick={() => moveExercise(index, 'down')}
                    disabled={index === exercises.length - 1}
                  >
                    &darr;
                  </button>
                  <button className="btn icon" onClick={() => setEditingExercise(ex)}>
                    Edit
                  </button>
                  <button
                    className="btn icon danger"
                    onClick={() => handleDeleteExercise(ex.id)}
                  >
                    X
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="form-actions">
        <button className="btn primary large" onClick={handleSave}>
          Save Workout
        </button>
      </div>
    </div>
  );
}
