
import {
  Injectable,
  inject,
  signal,
  PLATFORM_ID,
  DestroyRef
} from '@angular/core';

import {
  isPlatformBrowser
} from '@angular/common';

import {
  Auth,
  onAuthStateChanged
} from '@angular/fire/auth';

import {
  Firestore,
  doc,
  getDoc,
  setDoc,
  onSnapshot,
  serverTimestamp
} from '@angular/fire/firestore';

import {
  UserSettings,
  DEFAULT_SETTINGS
} from '../models/settings.model';

import {
  ThemeService
} from './theme.service';

@Injectable({
  providedIn: 'root'
})
export class SettingsService {

  private auth = inject(Auth);

  private firestore = inject(Firestore);

  private themeService = inject(ThemeService);

  private platformId = inject(PLATFORM_ID);

  private destroyRef = inject(DestroyRef);

  private settingsState = signal<UserSettings>({
    ...DEFAULT_SETTINGS
  });

  readonly settings =
    this.settingsState.asReadonly();

  readonly loading = signal(true);

  readonly error = signal('');

  private activeUid: string | null = null;

  private unsubscribeSettings:
    (() => void) | null = null;

  constructor() {

    if (!isPlatformBrowser(this.platformId)) {

      this.loading.set(false);

      return;
    }

    // Listen for Firebase authentication changes

    const unsubscribeAuth = onAuthStateChanged(

      this.auth,

      user => {

        this.unsubscribeSettings?.();

        this.unsubscribeSettings = null;

        this.activeUid = user?.uid ?? null;

        this.settingsState.set({
          ...DEFAULT_SETTINGS
        });

        this.error.set('');

        if (!user) {

          this.loading.set(false);

          return;
        }

        this.loading.set(true);

        this.listenToSettings(user.uid);

      },

      error => {

        this.unsubscribeSettings?.();

        this.unsubscribeSettings = null;

        this.activeUid = null;

        this.settingsState.set({
          ...DEFAULT_SETTINGS
        });

        console.error(
          'Authentication listener error:',
          error
        );

        this.error.set(
          'Unable to initialize user settings.'
        );

        this.loading.set(false);

      }

    );

    // Cleanup Firebase listeners

    this.destroyRef.onDestroy(() => {

      unsubscribeAuth();

      this.unsubscribeSettings?.();

    });
  }

  // GET AUTHENTICATED USER

  private async getUserId(): Promise<string> {

    await this.auth.authStateReady();

    const user = this.auth.currentUser;

    if (!user) {

      throw new Error(
        'User not authenticated'
      );

    }

    return user.uid;
  }

  // FIREBASE DOCUMENT REFERENCE

  private settingsDocument(uid: string) {

    return doc(

      this.firestore,

      'users',

      uid,

      'settings',

      'preferences'

    );
  }

  // NORMALIZE EXISTING FIREBASE DATA

  private normalizeSettings(
    data: Partial<UserSettings>
  ): UserSettings {

    const theme =

      data.theme === 'light' ||
      data.theme === 'dark' ||
      data.theme === 'system'

        ? data.theme

        : DEFAULT_SETTINGS.theme;

    const restSeconds = Number(
      data.defaultRestSeconds
    );

    return {

      theme,

      defaultRestSeconds:

        Number.isInteger(restSeconds) &&
        restSeconds >= 5 &&
        restSeconds <= 1800

          ? restSeconds

          : DEFAULT_SETTINGS.defaultRestSeconds,

      autoRestTimer:

        typeof data.autoRestTimer === 'boolean'

          ? data.autoRestTimer

          : DEFAULT_SETTINGS.autoRestTimer

    };
  }

  // REAL-TIME FIREBASE SYNCHRONIZATION

  private listenToSettings(uid: string): void {

    const reference =
      this.settingsDocument(uid);

    this.unsubscribeSettings = onSnapshot(

      reference,

      snapshot => {

        // Ignore updates from a previous account

        if (this.activeUid !== uid) return;

        const data = snapshot.exists()

          ? snapshot.data() as Partial<UserSettings>

          : {
              ...DEFAULT_SETTINGS
            };

        const settings =
          this.normalizeSettings(data);

        this.settingsState.set(settings);

        this.themeService.setTheme(
          settings.theme
        );

        this.loading.set(false);

        this.error.set('');

      },

      error => {

        if (this.activeUid !== uid) return;

        console.error(
          'Firebase settings loading error:',
          error
        );

        this.error.set(
          'Unable to load user settings.'
        );

        this.loading.set(false);

      }

    );
  }

  // LOAD SETTINGS MANUALLY

  async loadSettings(): Promise<UserSettings> {

    try {

      const uid = await this.getUserId();

      const reference =
        this.settingsDocument(uid);

      const snapshot = await getDoc(reference);

      const settings = this.normalizeSettings(

        snapshot.exists()

          ? snapshot.data() as Partial<UserSettings>

          : DEFAULT_SETTINGS

      );

      if (this.auth.currentUser?.uid === uid) {

        this.settingsState.set(settings);

        this.themeService.setTheme(
          settings.theme
        );

      }

      return settings;

    } catch (error) {

      console.error(
        'Load Settings Error:',
        error
      );

      throw error;
    }
  }

  // SAVE SETTINGS

  async saveSettings(
    changes: Partial<UserSettings>
  ): Promise<void> {

    try {

      const uid = await this.getUserId();

      const reference =
        this.settingsDocument(uid);

      const updates: Partial<UserSettings> = {};

      // Validate theme

      if (changes.theme !== undefined) {

        if (
          changes.theme !== 'light' &&
          changes.theme !== 'dark' &&
          changes.theme !== 'system'
        ) {

          throw new Error('Invalid theme');

        }

        updates.theme = changes.theme;

      }

      // Validate rest duration

      if (
        changes.defaultRestSeconds !== undefined
      ) {

        const seconds =
          changes.defaultRestSeconds;

        if (
          !Number.isInteger(seconds) ||
          seconds < 5 ||
          seconds > 1800
        ) {

          throw new Error(
            'Rest duration must be 5 to 1800 seconds'
          );

        }

        updates.defaultRestSeconds = seconds;

      }

      // Validate automatic rest timer

      if (changes.autoRestTimer !== undefined) {

        if (
          typeof changes.autoRestTimer !== 'boolean'
        ) {

          throw new Error(
            'Invalid automatic rest timer preference'
          );

        }

        updates.autoRestTimer =
          changes.autoRestTimer;

      }

      if (Object.keys(updates).length === 0) {

        return;

      }

      await setDoc(

        reference,

        {

          ...updates,

          updatedAt: serverTimestamp()

        },

        { merge: true }

      );

      if (this.auth.currentUser?.uid === uid) {

        this.settingsState.update(current => ({

          ...current,

          ...updates

        }));

        if (updates.theme !== undefined) {

          this.themeService.setTheme(
            updates.theme
          );

        }

      }

      console.log(
        'Settings saved successfully'
      );

    } catch (error) {

      console.error(
        'Firebase Settings Save Error:',
        error
      );

      throw error;

    }
  }

  // RESET TO DEFAULT SETTINGS

  async resetSettings(): Promise<void> {

    await this.saveSettings({

      ...DEFAULT_SETTINGS

    });

  }

}
