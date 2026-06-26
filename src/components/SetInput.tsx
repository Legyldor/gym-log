import { useState } from 'react';
import type { LoggedSet } from '../types';

interface Props {
  unit: 'kg' | 'lbs';
  lastWeight?: number;
  targetReps: number;
  onAddSet: (set: LoggedSet) => void;
}

export default function SetInput({ unit, lastWeight, targetReps, onAddSet }: Props) {
  const [weight, setWeight] = useState(lastWeight?.toString() || '');
  const [reps, setReps] = useState(targetReps.toString());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const weightNum = parseFloat(weight);
    const repsNum = parseInt(reps);

    if (isNaN(weightNum) || weightNum < 0) {
      alert('Please enter a valid weight');
      return;
    }

    if (isNaN(repsNum) || repsNum < 1) {
      alert('Please enter valid reps');
      return;
    }

    onAddSet({ weight: weightNum, reps: repsNum });
    // Keep weight for next set, reset reps to target
    setReps(targetReps.toString());
  };

  return (
    <form className="set-input" onSubmit={handleSubmit}>
      <div className="input-group">
        <input
          type="number"
          step="0.5"
          min="0"
          value={weight}
          onChange={(e) => setWeight(e.target.value)}
          placeholder="Weight"
          className="weight-input"
        />
        <span className="unit">{unit}</span>
      </div>
      <div className="input-group">
        <input
          type="number"
          min="1"
          value={reps}
          onChange={(e) => setReps(e.target.value)}
          placeholder="Reps"
          className="reps-input"
        />
        <span className="unit">reps</span>
      </div>
      <button type="submit" className="btn primary">
        + Add
      </button>
    </form>
  );
}
