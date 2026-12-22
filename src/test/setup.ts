import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

// Unmount components and clear stored data after each test so state can't
// leak between tests.
afterEach(() => {
  cleanup();
  localStorage.clear();
});

// jsdom has no Web Audio API; stub the sound module so timer tests never
// touch it. The module factory references a vi.hoisted mock so tests can
// import and inspect it (vi.mocked(playTimerDone)).
const soundMocks = vi.hoisted(() => ({
  playTimerDone: vi.fn(),
  playTick: vi.fn(),
  unlockAudio: vi.fn(),
}));

vi.mock('../sound', () => soundMocks);
