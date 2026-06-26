import type { Settings } from '../types';
import { saveSettings } from '../storage';

interface Props {
  settings: Settings;
  onSettingsChange: (settings: Settings) => void;
}

export default function SettingsView({ settings, onSettingsChange }: Props) {
  const handleUnitChange = (unit: 'kg' | 'lbs') => {
    const newSettings = { ...settings, unit };
    saveSettings(newSettings);
    onSettingsChange(newSettings);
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
    </div>
  );
}
