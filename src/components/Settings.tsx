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