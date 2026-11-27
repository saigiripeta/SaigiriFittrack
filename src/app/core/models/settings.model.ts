
export type ThemeMode = 'light' | 'dark' | 'system';

export type FitnessGoal = 'cut' | 'maintain' | 'bulk';

export interface UserSettings {

  theme: ThemeMode;

  defaultRestSeconds: number;

  autoRestTimer: boolean;

}

export const DEFAULT_SETTINGS: UserSettings = {

  theme: 'system',

  defaultRestSeconds: 90,

  autoRestTimer: true

};
