import { useState, useEffect } from 'react';
import type { Tab, WorkoutView, HistoryView, Settings, WorkoutSession } from './types';
import { getSettings, getActiveSession } from './storage';
import WorkoutList from './components/WorkoutList';
import WorkoutEditor from './components/WorkoutEditor';
import ActiveSession from './components/ActiveSession';
import History from './components/History';
import SessionDetail from './components/SessionDetail';
import SettingsView from './components/Settings';
import './App.css';

function App() {
  const [tab, setTab] = useState<Tab>('workouts');
  const [workoutView, setWorkoutView] = useState<WorkoutView>({ type: 'list' });
  const [historyView, setHistoryView] = useState<HistoryView>({ type: 'list' });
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
            onEnd={handleEndSession}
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
            onViewSession={(id) => setHistoryView({ type: 'detail', sessionId: id })}
          />
        );
      case 'detail':
        return (
          <SessionDetail
            sessionId={historyView.sessionId}
            unit={settings.unit}
            onBack={() => setHistoryView({ type: 'list' })}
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
      <nav className="tabs">
        <button
          className={`tab ${tab === 'workouts' ? 'active' : ''}`}
          onClick={() => setTab('workouts')}
        >
          Workouts
        </button>
        <button
          className={`tab ${tab === 'history' ? 'active' : ''}`}
          onClick={() => setTab('history')}
        >
          History
        </button>
        <button
          className={`tab ${tab === 'settings' ? 'active' : ''}`}
          onClick={() => setTab('settings')}
        >
          Settings
        </button>
      </nav>
    </div>
  );
}

export default App;
