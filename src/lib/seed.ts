import type { AppData } from './types';

// A fresh install starts empty. AppProvider hydrates the user's saved data
// over these defaults, including tasks from earlier versions.
export function createSeed(): AppData {
  return {
    tasks: [],
    countdowns: [],
    notes: [],
    habits: [],
    sessions: [],
    settings: { name: '', themeMode: 'system', dailyGoalMinutes: 60, scratchpad: '' },
  };
}
