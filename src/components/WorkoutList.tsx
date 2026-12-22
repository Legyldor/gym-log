import { useState, useEffect } from 'react';
import { Star } from 'lucide-react';
import type { WorkoutTemplate, WorkoutSession, LoggedExercise } from '../types';
import {
  getTemplates,
  deleteTemplate,
  saveActiveSession,
  getFavoriteTemplateIds,
  toggleFavoriteTemplate,
} from '../storage';
import { generateId } from '../utils';
import ConfirmDialog from './ConfirmDialog';

interface Props {
  onCreateNew: () => void;
  onEdit: (templateId: string) => void;
  onStartSession: (session: WorkoutSession) => void;
  unit: 'kg' | 'lbs';
}

export default function WorkoutList({ onCreateNew, onEdit, onStartSession }: Props) {
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [showOthers, setShowOthers] = useState(false);

  useEffect(() => {
    setTemplates(getTemplates());
    setFavorites(getFavoriteTemplateIds());
  }, []);

  const handleDelete = (id: string) => {
    setPendingDeleteId(id);
  };

  const doDelete = () => {
    if (pendingDeleteId) {
      deleteTemplate(pendingDeleteId);
      setTemplates(getTemplates());
      setFavorites(getFavoriteTemplateIds().filter((favId) => favId !== pendingDeleteId));
    }
    setPendingDeleteId(null);
  };

  const handleToggleFavorite = (templateId: string) => {
    toggleFavoriteTemplate(templateId);
    setFavorites(getFavoriteTemplateIds());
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

  // Favorites first; non-favorites can be hidden to focus on the current program
  const favoriteTemplates = templates.filter((t) => favorites.includes(t.id));
  const otherTemplates = templates.filter((t) => !favorites.includes(t.id));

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
          {favoriteTemplates.map((template) => (
            <TemplateCard
              key={template.id}
              template={template}
              isFavorite
              onToggleFavorite={handleToggleFavorite}
              onStart={handleStartSession}
              onEdit={onEdit}
              onDelete={handleDelete}
            />
          ))}

          {otherTemplates.length > 0 && (
            <button
              className="btn show-more"
              onClick={() => setShowOthers((v) => !v)}
            >
              {showOthers
                ? 'Hide other workouts'
                : `Show ${otherTemplates.length} other workout${
                    otherTemplates.length > 1 ? 's' : ''
                  }`}
            </button>
          )}

          {showOthers &&
            otherTemplates.map((template) => (
              <TemplateCard
                key={template.id}
                template={template}
                isFavorite={false}
                onToggleFavorite={handleToggleFavorite}
                onStart={handleStartSession}
                onEdit={onEdit}
                onDelete={handleDelete}
              />
            ))}
        </div>
      )}

      {pendingDeleteId && (
        <ConfirmDialog
          title="Delete workout?"
          message="This workout template will be permanently removed."
          confirmLabel="Delete"
          onConfirm={doDelete}
          onCancel={() => setPendingDeleteId(null)}
        />
      )}
    </div>
  );
}

interface CardProps {
  template: WorkoutTemplate;
  isFavorite: boolean;
  onToggleFavorite: (templateId: string) => void;
  onStart: (template: WorkoutTemplate) => void;
  onEdit: (templateId: string) => void;
  onDelete: (templateId: string) => void;
}

function TemplateCard({
  template,
  isFavorite,
  onToggleFavorite,
  onStart,
  onEdit,
  onDelete,
}: CardProps) {
  return (
    <div className={`template-card ${isFavorite ? 'favorite' : ''}`}>
      <div className="template-info">
        <div className="template-title-row">
          <h2>{template.name}</h2>
          <button
            className={`btn favorite-toggle ${isFavorite ? 'active' : ''}`}
            onClick={() => onToggleFavorite(template.id)}
            title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Star size={18} fill={isFavorite ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
        </div>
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
          onClick={() => onStart(template)}
        >
          Start
        </button>
        <button className="btn secondary" onClick={() => onEdit(template.id)}>
          Edit
        </button>
        <button className="btn danger" onClick={() => onDelete(template.id)}>
          Delete
        </button>
      </div>
    </div>
  );
}