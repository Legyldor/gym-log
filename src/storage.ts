import type { WorkoutTemplate, WorkoutSession, Settings } from './types';

const KEYS = {
  templates: 'gym-log-templates',
  sessions: 'gym-log-sessions',
  settings: 'gym-log-settings',
  activeSession: 'gym-log-active',
} as const;

// Default settings
const defaultSettings: Settings = {
  unit: 'kg',
};

// Generic helpers
function getItem<T>(key: string, defaultValue: T): T {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setItem<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

// Templates
export function getTemplates(): WorkoutTemplate[] {
  return getItem<WorkoutTemplate[]>(KEYS.templates, []);
}

export function saveTemplates(templates: WorkoutTemplate[]): void {
  setItem(KEYS.templates, templates);
}

export function getTemplate(id: string): WorkoutTemplate | undefined {
  return getTemplates().find((t) => t.id === id);
}

export function saveTemplate(template: WorkoutTemplate): void {
  const templates = getTemplates();
  const index = templates.findIndex((t) => t.id === template.id);
  if (index >= 0) {
    templates[index] = template;
  } else {
    templates.push(template);
  }
  saveTemplates(templates);
}

export function deleteTemplate(id: string): void {
  const templates = getTemplates().filter((t) => t.id !== id);
  saveTemplates(templates);
}

// Sessions
export function getSessions(): WorkoutSession[] {
  return getItem<WorkoutSession[]>(KEYS.sessions, []);
}

export function saveSessions(sessions: WorkoutSession[]): void {
  setItem(KEYS.sessions, sessions);
}

export function getSession(id: string): WorkoutSession | undefined {
  return getSessions().find((s) => s.id === id);
}

export function saveSession(session: WorkoutSession): void {
  const sessions = getSessions();
  const index = sessions.findIndex((s) => s.id === session.id);
  if (index >= 0) {
    sessions[index] = session;
  } else {
    sessions.unshift(session); // Add to beginning (most recent first)
  }
  saveSessions(sessions);
}

export function deleteSession(id: string): void {
  const sessions = getSessions().filter((s) => s.id !== id);
  saveSessions(sessions);
}

// Get the last session for a specific template (for showing previous weights)
export function getLastSessionForTemplate(templateId: string): WorkoutSession | undefined {
  const sessions = getSessions();
  return sessions.find((s) => s.templateId === templateId && s.completed);
}

// Get last weight used for a specific exercise
export function getLastWeightForExercise(
  templateId: string,
  exerciseId: string
): { weight: number; reps: number }[] | undefined {
  const lastSession = getLastSessionForTemplate(templateId);
  if (!lastSession) return undefined;
  const exercise = lastSession.exercises.find((e) => e.exerciseId === exerciseId);
  return exercise?.sets;
}

// Active session (in progress)
export function getActiveSession(): WorkoutSession | null {
  return getItem<WorkoutSession | null>(KEYS.activeSession, null);
}

export function saveActiveSession(session: WorkoutSession | null): void {
  setItem(KEYS.activeSession, session);
}

export function clearActiveSession(): void {
  localStorage.removeItem(KEYS.activeSession);
}

// Settings
export function getSettings(): Settings {
  return getItem<Settings>(KEYS.settings, defaultSettings);
}

export function saveSettings(settings: Settings): void {
  setItem(KEYS.settings, settings);
}
