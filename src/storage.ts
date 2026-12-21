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
  restTimerSeconds: 90,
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

// Per-exercise history across all templates and sessions

// One set as seen in per-exercise history context
export interface HistorySet {
  weight: number;
  reps: number;
  note?: string;
}

// One appearance of an exercise in a completed session
export interface ExerciseHistoryEntry {
  sessionId: string;
  date: string;
  templateName: string;
  targetSets: number;
  targetReps: number;
  sets: HistorySet[];
}

// All past appearances of an exercise (name match, case-insensitive), newest first
export function getExerciseHistory(exerciseName: string): ExerciseHistoryEntry[] {
  const key = exerciseName.trim().toLowerCase();
  return getSessions()
    .filter((s) => s.completed)
    .flatMap((s) =>
      s.exercises
        .filter((ex) => ex.exerciseName.trim().toLowerCase() === key)
        .map((ex) => ({
          sessionId: s.id,
          date: s.date,
          templateName: s.templateName,
          targetSets: ex.targetSets,
          targetReps: ex.targetReps,
          sets: ex.sets,
        }))
    );
}

// Distinct exercise names present in history, sorted alphabetically
export function getExercisedNames(): string[] {
  const names = new Map<string, string>(); // lowercase key -> first-seen name
  for (const session of getSessions()) {
    if (!session.completed) continue;
    for (const ex of session.exercises) {
      const key = ex.exerciseName.trim().toLowerCase();
      if (key && !names.has(key)) names.set(key, ex.exerciseName.trim());
    }
  }
  return Array.from(names.values()).sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: 'base' })
  );
}

// Best-ever set for an exercise (heaviest weight; tie-break: more reps)
export function getPersonalBest(
  exerciseName: string
): { weight: number; reps: number; date: string } | undefined {
  let best: { weight: number; reps: number; date: string } | undefined;
  for (const entry of getExerciseHistory(exerciseName)) {
    for (const set of entry.sets) {
      if (
        !best ||
        set.weight > best.weight ||
        (set.weight === best.weight && set.reps > best.reps)
      ) {
        best = { weight: set.weight, reps: set.reps, date: entry.date };
      }
    }
  }
  return best;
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

// ---- Export / Import ----

export interface ExportFile {
  app: 'gym-log';
  version: 1;
  exportedAt: string; // ISO string
  templates: WorkoutTemplate[];
  sessions: WorkoutSession[];
  settings: Settings;
  activeSession: WorkoutSession | null;
}

export function exportData(): void {
  const data: ExportFile = {
    app: 'gym-log',
    version: 1,
    exportedAt: new Date().toISOString(),
    templates: getTemplates(),
    sessions: getSessions(),
    settings: getSettings(),
    activeSession: getActiveSession(),
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const date = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `gym-log-backup-${date}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export type ImportError =
  | { ok: false; error: string }
  | { ok: true; templates: number; sessions: number };

function isValidSettings(value: unknown): value is Settings {
  return (
    typeof value === 'object' &&
    value !== null &&
    ((value as Settings).unit === 'kg' || (value as Settings).unit === 'lbs')
  );
}

// Validates the file structure and returns the parsed data
function parseExportFile(text: string): { ok: true; data: ExportFile } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Fichier invalide : ce n\'est pas du JSON valide.' };
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return { ok: false, error: 'Fichier invalide : structure inattendue.' };
  }

  const data = parsed as Partial<ExportFile>;
  if (data.app !== 'gym-log') {
    return { ok: false, error: 'Ce fichier n\'est pas une sauvegarde gym-log.' };
  }
  if (!Array.isArray(data.templates) || !Array.isArray(data.sessions)) {
    return { ok: false, error: 'Fichier invalide : templates ou sessions manquants.' };
  }
  if (!isValidSettings(data.settings)) {
    return { ok: false, error: 'Fichier invalide : settings manquants ou invalides.' };
  }

  return { ok: true, data: data as ExportFile };
}

export function importData(text: string): ImportError {
  const result = parseExportFile(text);
  if (!result.ok) return result;

  const { data } = result;
  setItem(KEYS.templates, data.templates);
  setItem(KEYS.sessions, data.sessions);
  setItem(KEYS.settings, data.settings);
  if (data.activeSession) {
    setItem(KEYS.activeSession, data.activeSession);
  } else {
    localStorage.removeItem(KEYS.activeSession);
  }

  return {
    ok: true,
    templates: data.templates.length,
    sessions: data.sessions.length,
  };
}
