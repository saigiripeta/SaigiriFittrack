
// import {
//   Injectable,
//   inject,
//   signal,
//   PLATFORM_ID,
//   DestroyRef
// } from '@angular/core';

// import {
//   isPlatformBrowser
// } from '@angular/common';

// import {
//   Auth,
//   onAuthStateChanged
// } from '@angular/fire/auth';

// import {
//   Firestore,
//   doc,
//   setDoc,
//   onSnapshot,
//   serverTimestamp
// } from '@angular/fire/firestore';

// import {
//   UserSettings,
//   DEFAULT_SETTINGS
// } from '../../../../app/core/models/settings.model';

// import {
//   ThemeService
// } from '../../../../app/core/services/theme.service';

// @Injectable({
//   providedIn: 'root'
// })


import {
  Component,
  inject,
  signal,
  computed,
  effect,
  PLATFORM_ID
} from '@angular/core';

import {
  CommonModule,
  isPlatformBrowser
} from '@angular/common';

import {
  FormsModule
} from '@angular/forms';

import {
  Router
} from '@angular/router';

import {
  Auth,
  user,
  updateProfile as updateAuthProfile,
  signOut
} from '@angular/fire/auth';

import {
  toSignal
} from '@angular/core/rxjs-interop';

import {
  ThemeService
} from '../../../core/services/theme.service';

import {
  SettingsService
} from '../../../../app/core/services/settings.service';

import {
  FitnessProfile,
  FitnessProfileService
} from '../../../../app/core/services/fitness-profile.service';

import {
  ThemeMode
} from '../../../core/models/settings.model';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './settings.html',
  styleUrl: './settings.scss'
})
export class Settings {

  private auth = inject(Auth);

  private router = inject(Router);

  private platformId = inject(PLATFORM_ID);

  private isBrowser =
    isPlatformBrowser(this.platformId);

  readonly themeService =
    inject(ThemeService);

  readonly settingsService =
    inject(SettingsService);

  readonly profileService =
    inject(FitnessProfileService);

  readonly currentUser = toSignal(
    user(this.auth),
    { initialValue: null }
  );

  displayName = signal('');

  age = signal<number | null>(null);

  sex = signal<'male' | 'female'>('male');

  height = signal<number | null>(null);

  weight = signal<number | null>(null);

  waist = signal<number | null>(null);

  activity = signal(1.2);

  goal = signal<'cut' | 'maintain' | 'bulk'>(
    'maintain'
  );

  defaultRestSeconds = signal(90);

  autoRestTimer = signal(true);

  savingAccount = signal(false);

  savingProfile = signal(false);

  savingPreferences = signal(false);

  loggingOut = signal(false);

  accountDirty = signal(false);

  profileDirty = signal(false);

  preferencesDirty = signal(false);

  message = signal('');

  error = signal('');

  themes: {
    value: ThemeMode;
    label: string;
    icon: string;
    description: string;
  }[] = [

    {
      value: 'light',
      label: 'Light Mode',
      icon: '☀️',
      description: 'Bright and clean appearance'
    },

    {
      value: 'dark',
      label: 'Dark Mode',
      icon: '🌙',
      description: 'Comfortable low-light appearance'
    },

    {
      value: 'system',
      label: 'System',
      icon: '💻',
      description: 'Follow your device settings'
    }

  ];

  activityLevels = [

    {
      value: 1.2,
      label: 'Sedentary'
    },

    {
      value: 1.375,
      label: 'Lightly active'
    },

    {
      value: 1.55,
      label: 'Moderately active'
    },

    {
      value: 1.725,
      label: 'Very active'
    },

    {
      value: 1.9,
      label: 'Extra active'
    }

  ];

  restOptions = [30, 60, 90, 120, 180];

  email = computed(() =>
    this.currentUser()?.email ?? ''
  );

  avatar = computed(() => {

    const name = this.displayName().trim();

    return name

      ? name.charAt(0).toUpperCase()

      : this.email().charAt(0).toUpperCase() || 'U';
  });

  validProfile = computed(() => {

    const age = this.age();
    const height = this.height();
    const weight = this.weight();
    const waist = this.waist();

    return (

      age !== null &&
      Number.isInteger(age) &&
      age >= 18 &&
      age <= 100 &&

      height !== null &&
      Number.isFinite(height) &&
      height >= 100 &&
      height <= 250 &&

      weight !== null &&
      Number.isFinite(weight) &&
      weight >= 25 &&
      weight <= 350 &&

      (
        waist === null ||
        waist === 0 ||
        (
          Number.isFinite(waist) &&
          waist >= 40 &&
          waist <= 250
        )
      )

    );
  });

  validPreferences = computed(() => {

    const seconds = this.defaultRestSeconds();

    return Number.isInteger(seconds) &&
      seconds >= 5 &&
      seconds <= 1800;
  });

  previewBMI = computed(() => {

    const height = this.height();
    const weight = this.weight();

    if (
      height === null ||
      weight === null ||
      height < 100 ||
      height > 250 ||
      weight < 25 ||
      weight > 350
    ) return null;

    return weight /
      Math.pow(height / 100, 2);
  });

  constructor() {

    // Synchronize account data

    effect(() => {

      const account = this.currentUser();

      if (!this.accountDirty()) {

        this.displayName.set(
          account?.displayName ?? ''
        );
      }
    });

    // Synchronize fitness profile

    effect(() => {

      const profile = this.profileService.profile();

      if (!profile || this.profileDirty()) return;

      this.age.set(profile.age);

      this.sex.set(profile.sex);

      this.height.set(profile.height);

      this.weight.set(profile.weight);

      this.waist.set(profile.waist || null);

      this.activity.set(profile.activity);

      this.goal.set(profile.goal);
    });

    // Synchronize user preferences

    effect(() => {

      const settings =
        this.settingsService.settings();

      if (this.preferencesDirty()) return;

      this.defaultRestSeconds.set(
        settings.defaultRestSeconds
      );

      this.autoRestTimer.set(
        settings.autoRestTimer
      );
    });
  }

  private clearMessages(): void {

    this.message.set('');
    this.error.set('');
  }

  // Change theme immediately and save to Firebase

  async changeTheme(theme: ThemeMode): Promise<void> {

    if (
      this.savingPreferences() ||
      this.settingsService.loading()
    ) return;

    this.clearMessages();

    const previousTheme =
      this.themeService.theme();

    this.themeService.setTheme(theme);

    this.savingPreferences.set(true);

    try {

      await this.settingsService.saveSettings({
        theme
      });

      this.message.set('Theme updated.');

    } catch (error) {

      console.error(error);

      this.themeService.setTheme(previousTheme);

      this.error.set(
        'Unable to save theme preference.'
      );

    } finally {

      this.savingPreferences.set(false);
    }
  }

  // Update Firebase Authentication display name

  async saveAccount(): Promise<void> {

    if (this.savingAccount()) return;

    const name = this.displayName().trim();

    if (!name || name.length > 80) {

      this.error.set(
        'Enter a valid display name.'
      );

      return;
    }

    this.clearMessages();

    this.savingAccount.set(true);

    try {

      await this.auth.authStateReady();

      const account = this.auth.currentUser;

      if (!account) {

        throw new Error('User not authenticated');
      }

      await updateAuthProfile(account, {
        displayName: name
      });

      this.displayName.set(name);

      this.accountDirty.set(false);

      this.message.set(
        'Account profile updated successfully.'
      );

    } catch (error) {

      console.error(error);

      this.error.set(
        'Unable to update account profile.'
      );

    } finally {

      this.savingAccount.set(false);
    }
  }

  // Save fitness information

  async saveFitnessProfile(): Promise<void> {

    if (
      !this.validProfile() ||
      this.savingProfile() ||
      this.profileService.loading()
    ) return;

    this.clearMessages();

    this.savingProfile.set(true);

    const profile: FitnessProfile = {

      age: this.age()!,

      sex: this.sex(),

      height: this.height()!,

      weight: this.weight()!,

      waist: this.waist() ?? 0,

      activity: this.activity(),

      goal: this.goal()

    };

    try {

      await this.profileService.saveProfile(
        profile
      );

      this.profileDirty.set(false);

      this.message.set(
        'Fitness profile saved successfully.'
      );

    } catch (error) {

      console.error(error);

      this.error.set(
        'Unable to save fitness profile.'
      );

    } finally {

      this.savingProfile.set(false);
    }
  }

  // Save workout preferences

  async saveWorkoutPreferences(): Promise<void> {

    if (
      !this.validPreferences() ||
      this.savingPreferences() ||
      this.settingsService.loading()
    ) return;

    this.clearMessages();

    this.savingPreferences.set(true);

    try {

      await this.settingsService.saveSettings({

        defaultRestSeconds:
          this.defaultRestSeconds(),

        autoRestTimer:
          this.autoRestTimer()

      });

      this.preferencesDirty.set(false);

      this.message.set(
        'Workout preferences saved successfully.'
      );

    } catch (error) {

      console.error(error);

      this.error.set(
        'Unable to save workout preferences.'
      );

    } finally {

      this.savingPreferences.set(false);
    }
  }

  // Restore saved fitness profile

  resetFitnessForm(): void {

    const profile =
      this.profileService.profile();

    this.age.set(profile?.age ?? null);

    this.sex.set(profile?.sex ?? 'male');

    this.height.set(profile?.height ?? null);

    this.weight.set(profile?.weight ?? null);

    this.waist.set(profile?.waist || null);

    this.activity.set(profile?.activity ?? 1.2);

    this.goal.set(profile?.goal ?? 'maintain');

    this.profileDirty.set(false);

    this.clearMessages();
  }

  // Logout

  async logout(): Promise<void> {

    if (
      !this.isBrowser ||
      this.loggingOut() ||
      this.savingAccount() ||
      this.savingProfile() ||
      this.savingPreferences()
    ) return;

    if (!window.confirm(
      'Are you sure you want to log out?'
    )) return;

    this.loggingOut.set(true);

    try {

      await signOut(this.auth);

      await this.router.navigateByUrl('/login');

    } catch (error) {

      console.error(error);

      this.error.set('Unable to log out.');

    } finally {

      this.loggingOut.set(false);
    }
  }
}
