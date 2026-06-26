import { useState } from 'react';
import type { ExerciseTemplate } from '../types';
import { generateId } from '../utils';

interface Props {
  exercise?: ExerciseTemplate;
  onSave: (exercise: ExerciseTemplate) => void;
  onCancel: () => void;
}

export default function ExerciseEditor({ exercise, onSave, onCancel }: Props) {
  const [name, setName] = useState(exercise?.name || '');
  const [targetSets, setTargetSets] = useState(exercise?.targetSets?.toString() || '3');
  const [targetReps, setTargetReps] = useState(exercise?.targetReps?.toString() || '10');

  const isEditing = !!exercise;

  const handleSave = () => {
    if (!name.trim()) {
      alert('Please enter an exercise name');
      return;
    }

    const sets = parseInt(targetSets) || 3;
    const reps = parseInt(targetReps) || 10;

    if (sets < 1 || sets > 20) {
      alert('Sets must be between 1 and 20');
      return;
    }

    if (reps < 1 || reps > 100) {
      alert('Reps must be between 1 and 100');
      return;
    }

    onSave({
      id: exercise?.id || generateId(),
      name: name.trim(),
      targetSets: sets,
      targetReps: reps,
    });
  };

  return (
    <div className="exercise-editor">
      <div className="header">
        <button className="btn back" onClick={onCancel}>
          &larr; Back
        </button>
        <h1>{isEditing ? 'Edit Exercise' : 'Add Exercise'}</h1>
      </div>

      <div className="form-group">
        <label htmlFor="exercise-name">Exercise Name</label>
        <input
          id="exercise-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g., Bench Press, Squat"
          autoFocus
        />
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="target-sets">Target Sets</label>
          <input
            id="target-sets"
            type="number"
            min="1"
            max="20"
            value={targetSets}
            onChange={(e) => setTargetSets(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="target-reps">Target Reps</label>
          <input
            id="target-reps"
            type="number"
            min="1"
            max="100"
            value={targetReps}
            onChange={(e) => setTargetReps(e.target.value)}
          />
        </div>
      </div>

      <div className="form-actions">
        <button className="btn secondary" onClick={onCancel}>
          Cancel
        </button>
        <button className="btn primary" onClick={handleSave}>
          {isEditing ? 'Update' : 'Add'} Exercise
        </button>
      </div>
    </div>
  );
}
