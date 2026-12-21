import type { WorkoutTemplate, WorkoutSession, Settings } from './types';
import { roundWeight } from './utils';

const KEYS = {
  templates: 'gym-log-templates',
  sessions: 'gym-log-sessions',
  settings: 'gym-log-settings',
  activeSession: 'gym-log-active',
  favorites: 'gym-log-favorites',
} as const;

// Default settings
const defaultSettings: Settings = {
  unit: 'kg',
  restTimerSeconds: 90,
  weightStep: 2.5,
  theme: 'retro',
  notifyRestEnd: false,
};

// Migrate older settings objects that miss new fields
function normalizeSettings(raw: Settings): Settings {
  return {
    unit: raw.unit === 'lbs' ? 'lbs' : 'kg',
    restTimerSeconds:
      typeof raw.restTimerSeconds === 'number' ? raw.restTimerSeconds : defaultSettings.restTimerSeconds,
    weightStep:
      typeof raw.weightStep === 'number' && raw.weightStep > 0
        ? raw.weightStep
        : defaultSettings.weightStep,
    theme: raw.theme === 'retro' || raw.theme === 'neon' ? raw.theme : defaultSettings.theme,
    notifyRestEnd: raw.notifyRestEnd === true,
  };
}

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

// ---- Progressive overload suggestion ----

export type OverloadSuggestion =
  | { kind: 'increase'; weight: number }
  | { kind: 'increase-reps'; weight: 0 }
  | { kind: 'hold'; reason: 'first-time' | 'keep-up' }
  | { kind: 'deload' };

const REPS_BELOW_TARGET = 2;

/**
 * Suggest what to lift next for an exercise, based on all its past sessions.
 * Classic double-progression style:
 *  - hit the target reps on every set -> add the weight step (+2.5 kg by default)
 *  - missed a set a bit -> repeat the same weight, aim to match it
 *  - missed badly (>2 reps short) -> deload and rebuild
 *  - no history at all -> no suggestion (first time)
 */
export function getOverloadSuggestion(
  exerciseName: string,
  targetReps: number,
  weightStep: number
): OverloadSuggestion {
  const history = getExerciseHistory(exerciseName); // newest first
  const last = history[0];
  if (!last || last.sets.length === 0) {
    return { kind: 'hold', reason: 'first-time' };
  }

  const weight = Math.max(...last.sets.map((s) => s.weight));
  const repsReachedTarget = last.sets.every((s) => s.reps >= targetReps);
  const repsTooClose = last.sets.every(
    (s) => s.reps >= targetReps - REPS_BELOW_TARGET
  );

  if (repsReachedTarget) {
    // Bodyweight exercise: no weight to add, push for one more rep instead
    if (weight === 0) {
      return { kind: 'increase-reps', weight: 0 };
    }
    return { kind: 'increase', weight: roundWeight(weight + weightStep) };
  }
  if (repsTooClose) {
    return { kind: 'hold', reason: 'keep-up' };
  }
  return { kind: 'deload' };
}

// ---- Favorite templates ----

export function getFavoriteTemplateIds(): string[] {
  return getItem<string[]>(KEYS.favorites, []);
}

export function isFavoriteTemplate(templateId: string): boolean {
  return getFavoriteTemplateIds().includes(templateId);
}

export function toggleFavoriteTemplate(templateId: string): boolean {
  const favorites = getFavoriteTemplateIds();
  const index = favorites.indexOf(templateId);
  if (index >= 0) {
    favorites.splice(index, 1);
  } else {
    favorites.push(templateId);
  }
  setItem(KEYS.favorites, favorites);
  return index < 0; // returns true if now favorite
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
  return normalizeSettings(getItem<Settings>(KEYS.settings, defaultSettings));
}

export function saveSettings(settings: Settings): void {
  setItem(KEYS.settings, settings);
}

// ---- Export / Import ----

export interface ExportFile {
  app: 'gym-log';
  version: 2;
  exportedAt: string; // ISO string
  templates: WorkoutTemplate[];
  sessions: WorkoutSession[];
  settings: Settings;
  activeSession: WorkoutSession | null;
  favoriteTemplateIds?: string[]; // workouts marked as favorites
}

export function exportData(): void {
  const data: ExportFile = {
    app: 'gym-log',
    version: 2,
    exportedAt: new Date().toISOString(),
    templates: getTemplates(),
    sessions: getSessions(),
    settings: getSettings(),
    activeSession: getActiveSession(),
    favoriteTemplateIds: getFavoriteTemplateIds(),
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

  // Accept old files that have no favorites field
  if (data.favoriteTemplateIds !== undefined && !Array.isArray(data.favoriteTemplateIds)) {
    return { ok: false, error: 'Fichier invalide : favorites au format inattendu.' };
  }

  return { ok: true, data: data as ExportFile };
}

export function importData(text: string): ImportError {
  const result = parseExportFile(text);
  if (!result.ok) return result;

  const { data } = result;
  setItem(KEYS.templates, data.templates);
  setItem(KEYS.sessions, data.sessions);
  setItem(KEYS.settings, normalizeSettings(data.settings));
  if (data.activeSession) {
    setItem(KEYS.activeSession, data.activeSession);
  } else {
    localStorage.removeItem(KEYS.activeSession);
  }
  // Favorites: restore from the file if present, otherwise clear
  if (Array.isArray(data.favoriteTemplateIds)) {
    setItem(KEYS.favorites, data.favoriteTemplateIds);
  } else {
    localStorage.removeItem(KEYS.favorites);
  }

  return {
    ok: true,
    templates: data.templates.length,
    sessions: data.sessions.length,
  };
}
