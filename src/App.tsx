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
    historyStackRef.current = [];
    setHistoryView({ type: 'exercise-detail', exerciseName, fromSession: true });
    setTab('history');
  };

  // Back from exercise history: if we came from an active workout, go back there
  const handleExerciseHistoryBack = () => {
    if (historyView.type === 'exercise-detail' && historyView.fromSession && workoutView.type === 'session') {
      setTab('workouts');
      return;
    }
    handleHistoryBack();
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
            fromSession={historyView.fromSession}
            onBack={handleExerciseHistoryBack}
            onViewSession={(id) => handleHistoryNavigate({ type: 'detail', sessionId: id })}
          />
        );
    }
  };

  const renderContent = () => {
    switch (tab) {
      case 'workouts':
        return renderWorkoutsTab();
      case 'history':
        return renderHistoryTab();
      case 'settings':
        return <SettingsView settings={settings} onSettingsChange={handleSettingsChange} onImported={handleImported} />;
    }
  };

  return (
    <div className="app">
      <main className="content">{renderContent()}</main>
      <TabBar tab={tab} onChange={setTab} />
    </div>
  );
}

export default App;
