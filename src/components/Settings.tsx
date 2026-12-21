import { useRef, useState } from 'react';
import type { Settings } from '../types';
import { saveSettings, exportData, importData } from '../storage';

interface Props {
  settings: Settings;
  onSettingsChange: (settings: Settings) => void;
  onImported: () => void;
}

type ImportStatus =
  | { state: 'idle' }
  | { state: 'success'; templates: number; sessions: number }
  | { state: 'error'; error: string };

export default function SettingsView({ settings, onSettingsChange, onImported }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importStatus, setImportStatus] = useState<ImportStatus>({ state: 'idle' });

  const handleUnitChange = (unit: 'kg' | 'lbs') => {
    const newSettings = { ...settings, unit };
    saveSettings(newSettings);
    onSettingsChange(newSettings);
  };

  const handleRestTimerChange = (seconds: number) => {
    const newSettings = { ...settings, restTimerSeconds: seconds };
    saveSettings(newSettings);
    onSettingsChange(newSettings);
  };

  const handleWeightStepChange = (step: number) => {
    const newSettings = { ...settings, weightStep: step };
    saveSettings(newSettings);
    onSettingsChange(newSettings);
  };

  const handleThemeChange = (theme: 'retro' | 'neon') => {
    const newSettings = { ...settings, theme };
    saveSettings(newSettings);
    onSettingsChange(newSettings);
  };

  const handleNotifyChange = async (enabled: boolean) => {
    if (enabled && 'Notification' in window && Notification.permission !== 'granted') {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setImportStatus({ state: 'error', error: 'Notification permission denied. Enable it in iOS Settings > Notifications.' });
        return;
      }
    }
    const newSettings = { ...settings, notifyRestEnd: enabled };
    saveSettings(newSettings);
    onSettingsChange(newSettings);
  };

  // Suggested step options depend on the unit (kg plates vs lbs plates)
  const weightStepOptions = settings.unit === 'kg' ? [1.25, 2.5, 5] : [2.5, 5, 10];

  const handleExport = () => {
    exportData();
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const text = await file.text();
    const result = importData(text);

    if (result.ok) {
      setImportStatus({
        state: 'success',
        templates: result.templates,
        sessions: result.sessions,
      });
      onImported();
    } else {
      setImportStatus({ state: 'error', error: result.error });
    }

    // Reset so the same file can be re-imported
    e.target.value = '';
  };

  return (
    <div className="settings">
      <h1>Settings</h1>

      <div className="setting-item">
        <label>Weight Unit</label>
        <div className="toggle-group">
          <button
            className={`toggle-btn ${settings.unit === 'kg' ? 'active' : ''}`}
            onClick={() => handleUnitChange('kg')}
          >
            kg
          </button>
          <button
            className={`toggle-btn ${settings.unit === 'lbs' ? 'active' : ''}`}
            onClick={() => handleUnitChange('lbs')}
          >
            lbs
          </button>
        </div>
      </div>

      <div className="setting-item">
        <label>Theme</label>
        <p className="setting-description">
          Pick your vibe: pixel sci-fi or neon green.
        </p>
        <div className="toggle-group">
          <button
            className={`toggle-btn ${settings.theme === 'retro' ? 'active' : ''}`}
            onClick={() => handleThemeChange('retro')}
          >
            👾 Retro
          </button>
          <button
            className={`toggle-btn ${settings.theme === 'neon' ? 'active' : ''}`}
            onClick={() => handleThemeChange('neon')}
          >
            ⚡ Neon
          </button>
        </div>
      </div>

      <div className="setting-item">
        <label>Rest Timer</label>
        <p className="setting-description">
          Duration of the rest timer that starts automatically after logging
          a set. 0 disables it.
        </p>
        <div className="toggle-group">
          {[60, 90, 120, 180, 0].map((seconds) => (
            <button
              key={seconds}
              className={`toggle-btn ${settings.restTimerSeconds === seconds ? 'active' : ''}`}
              onClick={() => handleRestTimerChange(seconds)}
            >
              {seconds === 0 ? 'Off' : `${seconds}s`}
            </button>
          ))}
        </div>
      </div>

      <div className="setting-item">
        <label>Notify When Rest Ends</label>
        <p className="setting-description">
          Sends a system notification when the rest timer finishes — works even
          with the screen off, if you installed the app on your home screen
          (iOS 16.4+). Off by default.
        </p>
        <div className="toggle-group">
          <button
            className={`toggle-btn ${!settings.notifyRestEnd ? 'active' : ''}`}
            onClick={() => handleNotifyChange(false)}
          >
            Off
          </button>
          <button
            className={`toggle-btn ${settings.notifyRestEnd ? 'active' : ''}`}
            onClick={() => handleNotifyChange(true)}
          >
            🔔 On
          </button>
        </div>
      </div>

      <div className="setting-item">
        <label>Weight Step</label>
        <p className="setting-description">
          Increment used by the +/− buttons around the weight input, and by the
          overload suggestion.
        </p>
        <div className="toggle-group">
          {weightStepOptions.map((step) => (
            <button
              key={step}
              className={`toggle-btn ${settings.weightStep === step ? 'active' : ''}`}
              onClick={() => handleWeightStepChange(step)}
            >
              ±{step} {settings.unit}
            </button>
          ))}
        </div>
        {/* Keep a sane step when switching units (e.g. 2.5 kg has no direct lbs equivalent) */}
        {!weightStepOptions.includes(settings.weightStep) && (
          <p className="setting-description">
            Current: ±{settings.weightStep} {settings.unit} — pick an option above
            to reset it for {settings.unit}.
          </p>
        )}
      </div>

      <div className="setting-item">
        <label>Backup</label>
        <p className="setting-description">
          Export all your workouts, templates and settings as a JSON file,
          or restore from a previous backup.
        </p>
        <div className="backup-actions">
          <button className="btn primary" onClick={handleExport}>
            Export JSON
          </button>
          <button
            className="btn secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            Import JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            style={{ display: 'none' }}
            onChange={handleImportFile}
          />
        </div>
        {importStatus.state === 'success' && (
          <p className="import-message success">
            ✅ Import successful: {importStatus.sessions} session
            {importStatus.sessions > 1 ? 's' : ''} and {importStatus.templates}{' '}
            template{importStatus.templates > 1 ? 's' : ''} restored.
          </p>
        )}
        {importStatus.state === 'error' && (
          <p className="import-message error">❌ {importStatus.error}</p>
        )}
      </div>
    </div>
  );
}