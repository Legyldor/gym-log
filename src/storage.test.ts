import { describe, it, expect, beforeEach } from 'vitest';
import {
  // templates
  getTemplates,
  saveTemplates,
  getTemplate,
  saveTemplate,
  deleteTemplate,
  // sessions
  getSessions,
  getSession,
  saveSession,
  deleteSession,
  getLastSessionForTemplate,
  getLastWeightForExercise,
  // history / PRs
  getExerciseHistory,
  getExercisedNames,
  getPersonalBest,
  // overload
  getOverloadSuggestion,
  // favorites
  getFavoriteTemplateIds,
  toggleFavoriteTemplate,
  isFavoriteTemplate,
  // active session
  getActiveSession,
  saveActiveSession,
  clearActiveSession,
  // settings
  getSettings,
  saveSettings,
  // import / export validation
  importData,
} from './storage';
import type { WorkoutTemplate, WorkoutSession } from './types';

function makeTemplate(id: string, name = 'Push Day'): WorkoutTemplate {
  return {
    id,
    name,
    exercises: [
      { id: `${id}-ex1`, name: 'Bench Press', targetSets: 3, targetReps: 10 },
      { id: `${id}-ex2`, name: 'Overhead Press', targetSets: 3, targetReps: 8 },
    ],
  };
}

function makeSession(
  id: string,
  templateId: string,
  opts: { completed?: boolean; date?: string; benchSets?: { weight: number; reps: number }[] } = {}
): WorkoutSession {
  const { completed = true, date = new Date().toISOString(), benchSets = [{ weight: 80, reps: 10 }] } = opts;
  return {
    id,
    templateId,
    templateName: 'Push Day',
    date,
    completed,
    exercises: [
      {
        exerciseId: `${templateId}-ex1`,
        exerciseName: 'Bench Press',
        targetSets: 3,
        targetReps: 10,
        sets: benchSets,
      },
    ],
  };
}

beforeEach(() => {
  localStorage.clear();
});

describe('templates', () => {
  it('starts empty', () => {
    expect(getTemplates()).toEqual([]);
  });

  it('saves, finds and deletes a template', () => {
    saveTemplate(makeTemplate('t1'));
    expect(getTemplates()).toHaveLength(1);
    expect(getTemplate('t1')?.name).toBe('Push Day');

    deleteTemplate('t1');
    expect(getTemplates()).toHaveLength(0);
    expect(getTemplate('t1')).toBeUndefined();
  });

  it('saveTemplate updates in place instead of duplicating', () => {
    saveTemplate(makeTemplate('t1'));
    saveTemplate(makeTemplate('t1', 'Leg Day'));
    expect(getTemplates()).toHaveLength(1);
    expect(getTemplate('t1')?.name).toBe('Leg Day');
  });

  it('saveTemplates replaces the whole list', () => {
    saveTemplates([makeTemplate('t1'), makeTemplate('t2')]);
    saveTemplates([makeTemplate('t3')]);
    expect(getTemplates().map((t) => t.id)).toEqual(['t3']);
  });

  it('survives corrupted JSON without throwing', () => {
    localStorage.setItem('gym-log-templates', '{not json');
    expect(getTemplates()).toEqual([]);
  });
});

describe('sessions', () => {
  it('new sessions go to the top (most recent first)', () => {
    saveSession(makeSession('s1', 't1'));
    saveSession(makeSession('s2', 't1'));
    expect(getSessions().map((s) => s.id)).toEqual(['s2', 's1']);
  });

  it('saveSession updates in place instead of duplicating', () => {
    saveSession(makeSession('s1', 't1'));
    saveSession(makeSession('s1', 't1', { completed: false }));
    expect(getSessions()).toHaveLength(1);
    expect(getSession('s1')?.completed).toBe(false);
  });

  it('deletes a session', () => {
    saveSession(makeSession('s1', 't1'));
    deleteSession('s1');
    expect(getSessions()).toHaveLength(0);
  });

  it('getLastSessionForTemplate ignores incomplete sessions', () => {
    saveSession(makeSession('s1', 't1', { completed: false }));
    saveSession(makeSession('s2', 't1', { completed: true }));
    expect(getLastSessionForTemplate('t1')?.id).toBe('s2');
  });

  it('getLastWeightForExercise returns the sets of that exercise', () => {
    saveSession(makeSession('s1', 't1', { benchSets: [{ weight: 80, reps: 10 }, { weight: 80, reps: 8 }] }));
    expect(getLastWeightForExercise('t1', 't1-ex1')).toEqual([
      { weight: 80, reps: 10 },
      { weight: 80, reps: 8 },
    ]);
    expect(getLastWeightForExercise('t1', 'nope')).toBeUndefined();
  });
});

describe('exercise history and PRs', () => {
  beforeEach(() => {
    saveSession(makeSession('s1', 't1', { date: '2026-01-01T12:00:00.000Z', benchSets: [{ weight: 80, reps: 10 }] }));
    saveSession(makeSession('s2', 't2', { date: '2026-02-01T12:00:00.000Z', benchSets: [{ weight: 85, reps: 5 }] }));
    saveSession(makeSession('s3', 't3', { date: '2026-03-01T12:00:00.000Z', completed: false })); // ignored
  });

  it('matches exercise names case-insensitively and newest first', () => {
    const history = getExerciseHistory('bench press');
    expect(history).toHaveLength(2);
    expect(history[0].date).toBe('2026-02-01T12:00:00.000Z');
    expect(history[1].date).toBe('2026-01-01T12:00:00.000Z');
  });

  it('skips incomplete sessions', () => {
    expect(getExerciseHistory('Bench Press').every((e) => e.sessionId !== 's3')).toBe(true);
  });

  it('lists distinct exercised names alphabetically', () => {
    expect(getExercisedNames()).toEqual(['Bench Press']);
  });

  it('personal best: heaviest weight, tie-break on reps', () => {
    saveSession(
      makeSession('s4', 't4', {
        date: '2026-04-01T12:00:00.000Z',
        benchSets: [
          { weight: 85, reps: 8 }, // same weight as s2, more reps
          { weight: 70, reps: 10 },
        ],
      })
    );
    const pb = getPersonalBest('Bench Press');
    expect(pb).toEqual({ weight: 85, reps: 8, date: '2026-04-01T12:00:00.000Z' });
  });

  it('no personal best for an unknown exercise', () => {
    expect(getPersonalBest('Squat')).toBeUndefined();
  });
});

describe('overload suggestion', () => {
  it('first time: hold (first-time)', () => {
    expect(getOverloadSuggestion('Squat', 10, 2.5)).toEqual({ kind: 'hold', reason: 'first-time' });
  });

  it('hit target on all sets: increase by the weight step', () => {
    saveSession(makeSession('s1', 't1', { benchSets: [{ weight: 80, reps: 10 }, { weight: 80, reps: 12 }] }));
    expect(getOverloadSuggestion('Bench Press', 10, 2.5)).toEqual({ kind: 'increase', weight: 82.5 });
  });

  it('bodyweight exercise: push for one more rep', () => {
    saveSession(makeSession('s1', 't1', { benchSets: [{ weight: 0, reps: 10 }] }));
    expect(getOverloadSuggestion('Bench Press', 10, 2.5)).toEqual({ kind: 'increase-reps', weight: 0 });
  });

  it('missed a bit (within 2 reps): keep up', () => {
    saveSession(makeSession('s1', 't1', { benchSets: [{ weight: 80, reps: 9 }] }));
    expect(getOverloadSuggestion('Bench Press', 10, 2.5)).toEqual({ kind: 'hold', reason: 'keep-up' });
  });

  it('missed badly (more than 2 reps short): deload', () => {
    saveSession(makeSession('s1', 't1', { benchSets: [{ weight: 80, reps: 7 }] }));
    expect(getOverloadSuggestion('Bench Press', 10, 2.5)).toEqual({ kind: 'deload' });
  });
});

describe('favorites', () => {
  it('toggles and reports the new state', () => {
    expect(isFavoriteTemplate('t1')).toBe(false);
    expect(toggleFavoriteTemplate('t1')).toBe(true);
    expect(getFavoriteTemplateIds()).toEqual(['t1']);
    expect(toggleFavoriteTemplate('t1')).toBe(false);
    expect(getFavoriteTemplateIds()).toEqual([]);
  });
});

describe('active session', () => {
  it('save / get / clear', () => {
    expect(getActiveSession()).toBeNull();
    saveSession(makeSession('s1', 't1', { completed: false }));
    saveActiveSession(makeSession('live', 't1', { completed: false }));
    expect(getActiveSession()?.id).toBe('live');
    clearActiveSession();
    expect(getActiveSession()).toBeNull();
  });
});

describe('settings and migration', () => {
  it('defaults when nothing is stored', () => {
    expect(getSettings()).toEqual({ unit: 'kg', restTimerSeconds: 90, weightStep: 2.5 });
  });

  it('keeps valid stored settings', () => {
    saveSettings({ unit: 'lbs', restTimerSeconds: 120, weightStep: 5 });
    expect(getSettings()).toEqual({ unit: 'lbs', restTimerSeconds: 120, weightStep: 5 });
  });

  it('migrates old/partial settings objects', () => {
    localStorage.setItem('gym-log-settings', JSON.stringify({ unit: 'lbs' }));
    expect(getSettings()).toEqual({ unit: 'lbs', restTimerSeconds: 90, weightStep: 2.5 });
  });

  it('drops unknown fields like the removed notifyRestEnd', () => {
    localStorage.setItem(
      'gym-log-settings',
      JSON.stringify({ unit: 'kg', restTimerSeconds: 90, weightStep: 2.5, notifyRestEnd: true })
    );
    expect(getSettings()).toEqual({ unit: 'kg', restTimerSeconds: 90, weightStep: 2.5 });
  });

  it('rejects invalid weightStep values', () => {
    localStorage.setItem('gym-log-settings', JSON.stringify({ unit: 'kg', restTimerSeconds: 90, weightStep: -3 }));
    expect(getSettings().weightStep).toBe(2.5);
  });
});

describe('import', () => {
  it('rejects invalid JSON', () => {
    const result = importData('{nope');
    expect(result.ok).toBe(false);
  });

  it('rejects files that are not gym-log backups', () => {
    const result = importData(JSON.stringify({ app: 'other-app', templates: [], sessions: [], settings: { unit: 'kg' } }));
    expect(result.ok).toBe(false);
  });

  it('rejects files with missing templates/sessions arrays', () => {
    const result = importData(JSON.stringify({ app: 'gym-log', templates: {}, sessions: [], settings: { unit: 'kg' } }));
    expect(result.ok).toBe(false);
  });

  it('rejects invalid settings', () => {
    const result = importData(JSON.stringify({ app: 'gym-log', templates: [], sessions: [], settings: { unit: 'stones' } }));
    expect(result.ok).toBe(false);
  });

  it('imports a valid backup', () => {
    const backup = {
      app: 'gym-log',
      version: 2,
      exportedAt: '2026-01-01T00:00:00.000Z',
      templates: [makeTemplate('t1')],
      sessions: [makeSession('s1', 't1')],
      settings: { unit: 'lbs', restTimerSeconds: 60, weightStep: 10 },
      activeSession: null,
    };
    const result = importData(JSON.stringify(backup));
    expect(result).toEqual({ ok: true, templates: 1, sessions: 1 });
    expect(getTemplate('t1')).toBeDefined();
    expect(getSessions()).toHaveLength(1);
    expect(getSettings()).toEqual({ unit: 'lbs', restTimerSeconds: 60, weightStep: 10 });
    expect(getActiveSession()).toBeNull();
  });

  it('accepts old backups without favorites', () => {
    const backup = {
      app: 'gym-log',
      version: 2,
      exportedAt: '2025-01-01T00:00:00.000Z',
      templates: [makeTemplate('t1')],
      sessions: [],
      settings: { unit: 'kg', restTimerSeconds: 90, weightStep: 2.5 },
      activeSession: null,
    };
    expect(importData(JSON.stringify(backup)).ok).toBe(true);
  });
});
