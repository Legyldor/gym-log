import type { Tab } from '../types';

interface Props {
  tab: Tab;
  onChange: (tab: Tab) => void;
}

interface TabItem {
  id: Tab;
  label: string;
  icon: React.ReactNode;
}

const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

const tabs: TabItem[] = [
  {
    id: 'workouts',
    label: 'Workouts',
    icon: (
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <g {...stroke}>
          <path d="M6.5 6.5v11M17.5 6.5v11" />
          <path d="M3.5 9v6M20.5 9v6" />
          <path d="M9.5 12h5" />
        </g>
      </svg>
    ),
  },
  {
    id: 'history',
    label: 'History',
    icon: (
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <g {...stroke}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 7.5V12l3 2" />
        </g>
      </svg>
    ),
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: (
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <g {...stroke}>
          <circle cx="12" cy="12" r="3.25" />
          <path d="M12 2.75v3M12 18.25v3M2.75 12h3M18.25 12h3M5.46 5.46l2.12 2.12M16.42 16.42l2.12 2.12M18.54 5.46l-2.12 2.12M7.58 16.42l-2.12 2.12" />
        </g>
      </svg>
    ),
  },
];

export default function TabBar({ tab, onChange }: Props) {
  return (
    <nav className="tabs">
      {tabs.map((item) => (
        <button
          key={item.id}
          className={`tab ${tab === item.id ? 'active' : ''}`}
          onClick={() => onChange(item.id)}
          aria-label={item.label}
          aria-current={tab === item.id ? 'page' : undefined}
        >
          {item.icon}
          <span className="tab-label">{item.label}</span>
        </button>
      ))}
    </nav>
  );
}