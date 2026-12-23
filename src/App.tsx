import { useState, useEffect, useRef } from 'react';
import type { Tab, WorkoutView, HistoryView, Settings, WorkoutSession } from './types';
import { getSettings, getActiveSession } from './storage';
import WorkoutList from './components/WorkoutList';
import WorkoutEditor from './components/WorkoutEditor';
import ActiveSession from './components/ActiveSession';
import History from './components/History';
import SessionDetail from './components/SessionDetail';
import SettingsView from './components/Settings';
import ExerciseList from './components/ExerciseList';
import ExerciseHistory from './components/ExerciseHistory';
import TabBar from './components/TabBar';
import './App.css';

function App() {
  const [tab, setTab] = useState<Tab>('workouts');
  const [workoutView, setWorkoutView] = useState<WorkoutView>({ type: 'list' });
  // Workout history is a local drill-down, never a view in the History tab.
  const [workoutHistory, setWorkoutHistory] = useState<{ exerciseName: string; sessionId?: string } | null>(null);
  const [historyView, setHistoryView] = useState<HistoryView>({ type: 'list' });
  // Stack of previous history views, so "back" works from any depth
  const historyStackRef = useRef<HistoryView[]>([]);
  const [settings, setSettings] = useState<Settings>(getSettings);

  // Check for active session on mount
  useEffect(() => {
    const active = getActiveSession();
    if (active) {
      setWorkoutView({ type: 'session', sessionId: active.id });
    }
  }, []);

  const handleStartSession = (session: WorkoutSession) => {
    setWorkoutView({ type: 'session', sessionId: session.id });
  };

  const handleEndSession = () => {
    setWorkoutHistory(null);
    setWorkoutView({ type: 'list' });
  };

  const handleHistoryNavigate = (view: HistoryView) => {
    historyStackRef.current.push(historyView);
    setHistoryView(view);
  };

  const handleHistoryBack = () => {
    const previous = historyStackRef.current.pop();
    setHistoryView(previous ?? { type: 'list' });
  };

  const handleViewExerciseHistory = (exerciseName: string) => {
    setWorkoutHistory({ exerciseName });
  };

  const handleTabChange = (nextTab: Tab) => {
    // The bottom menu leaves the temporary workout drill-down. Returning to
    // Workouts always resumes the actual workout, not an old history screen.
    setWorkoutHistory(null);
    // Reselecting History returns to its root; switching away and back keeps
    // its independent position, like a native tab navigation stack.
    if (nextTab === 'history' && tab === 'history') {
      historyStackRef.current = [];
      setHistoryView({ type: 'list' });
    }
    setTab(nextTab);
  };

  const handleSettingsChange = (newSettings: Settings) => {
    setSettings(newSettings);
  };

  const handleImported = () => {
    // Reload so every view picks up the imported data
    window.location.reload();
  };

  const renderWorkoutsTab = () => {
    switch (workoutView.type) {
      case 'list':
        return (
          <WorkoutList
            onCreateNew={() => setWorkoutView({ type: 'editor' })}
            onEdit={(id) => setWorkoutView({ type: 'editor', templateId: id })}
            onStartSession={handleStartSession}
            unit={settings.unit}
          />
        );
      case 'editor':
        return (
          <WorkoutEditor
            templateId={workoutView.templateId}
            onBack={() => setWorkoutView({ type: 'list' })}
            onSave={() => setWorkoutView({ type: 'list' })}
          />
        );
      case 'session':
        return (
          <ActiveSession
            sessionId={workoutView.sessionId}
            unit={settings.unit}
            restTimerSeconds={settings.restTimerSeconds}
            weightStep={settings.weightStep}
            onEnd={handleEndSession}
            onViewExerciseHistory={handleViewExerciseHistory}
          />
        );
    }
  };

  const renderHistoryTab = () => {
    switch (historyView.type) {
      case 'list':
        return (
          <History
            unit={settings.unit}
            onViewSession={(id) => handleHistoryNavigate({ type: 'detail', sessionId: id })}
            onExercises={() => handleHistoryNavigate({ type: 'exercises' })}
          />
        );
      case 'detail':
        return (
          <SessionDetail
            sessionId={historyView.sessionId}
            unit={settings.unit}
            onBack={handleHistoryBack}
          />
        );
      case 'exercises':
        return (
          <ExerciseList
            unit={settings.unit}
            onBack={handleHistoryBack}
            onSelect={(name) =>
              handleHistoryNavigate({ type: 'exercise-detail', exerciseName: name })
            }
          />
        );
      case 'exercise-detail':
        return (
          <ExerciseHistory
            exerciseName={historyView.exerciseName}
            unit={settings.unit}
            onBack={handleHistoryBack}
            onViewSession={(id) => handleHistoryNavigate({ type: 'detail', sessionId: id })}
          />
        );
    }
  };

  return (
    <div className="app">
      <main className="content">
        {/* Keep the workout/editor mounted: drafts, inputs and rest timers must
            survive a tab switch or a quick look at exercise history. */}
        <div hidden={tab !== 'workouts'}>
          <div hidden={workoutHistory !== null}>{renderWorkoutsTab()}</div>
          {workoutHistory && (
            workoutHistory.sessionId ? (
              <SessionDetail
                sessionId={workoutHistory.sessionId}
                unit={settings.unit}
                onBack={() => setWorkoutHistory({ exerciseName: workoutHistory.exerciseName })}
              />
            ) : (
              <ExerciseHistory
                exerciseName={workoutHistory.exerciseName}
                unit={settings.unit}
                backLabel="Back to workout"
                onBack={() => setWorkoutHistory(null)}
                onViewSession={(sessionId) => setWorkoutHistory({ ...workoutHistory, sessionId })}
              />
            )
          )}
        </div>
        {tab === 'history' && renderHistoryTab()}
        {tab === 'settings' && (
          <SettingsView settings={settings} onSettingsChange={handleSettingsChange} onImported={handleImported} />
        )}
      </main>
      <TabBar tab={tab} onChange={handleTabChange} />
    </div>
  );
}

export default App;
