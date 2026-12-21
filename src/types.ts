// Exercise template - defines what you plan to do
export interface ExerciseTemplate {
  id: string;
  name: string;
  targetSets: number;
  targetReps: number;
}

// Workout template - a reusable workout plan
export interface WorkoutTemplate {
  id: string;
  name: string;
  exercises: ExerciseTemplate[];
}

// A single logged set - what you actually did
export interface LoggedSet {
  weight: number;
  reps: number;
  note?: string; // optional free-form note (e.g. "belt", "shoulder tweak")
}

// Logged exercise in a session
export interface LoggedExercise {
  exerciseId: string;
  exerciseName: string;
  targetSets: number;
  targetReps: number;
  sets: LoggedSet[];
}

// A completed workout session
export interface WorkoutSession {
  id: string;
  templateId: string;
  templateName: string;
  date: string; // ISO string
  exercises: LoggedExercise[];
  completed: boolean;
}

// User preferences
export interface Settings {
  unit: 'kg' | 'lbs';
  restTimerSeconds: number; // default rest timer duration
  weightStep: number; // weight increment for +/- buttons (kg or lbs depending on unit)
  theme: 'retro' | 'neon'; // color theme (pixel sci-fi 'retro' or green 'neon')
  notifyRestEnd: boolean; // fire a system notification when the rest timer ends
}

// App view state
export type Tab = 'workouts' | 'history' | 'settings';

export type WorkoutView = 
  | { type: 'list' }
  | { type: 'editor'; templateId?: string }
  | { type: 'session'; sessionId: string };

export type HistoryView =
  | { type: 'list' }
  | { type: 'detail'; sessionId: string }
  | { type: 'exercises' } // list of exercises with history
  | { type: 'exercise-detail'; exerciseName: string };
