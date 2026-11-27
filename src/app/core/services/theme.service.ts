
import {
  Injectable,
  inject,
  signal,
  computed,
  PLATFORM_ID,
  DestroyRef
} from '@angular/core';

import {
  DOCUMENT,
  isPlatformBrowser
} from '@angular/common';

import {
  ThemeMode
} from '../models/settings.model';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {

  private document = inject(DOCUMENT);

  private platformId = inject(PLATFORM_ID);

  private destroyRef = inject(DestroyRef);

  private isBrowser =
    isPlatformBrowser(this.platformId);

  private readonly storageKey =
    'saigiri-fittrack-theme';

  private themeState =
    signal<ThemeMode>('system');

  private systemDark = signal(false);

  readonly theme =
    this.themeState.asReadonly();

  readonly effectiveTheme = computed(() => {

    const theme = this.themeState();

    if (theme === 'system') {

      return this.systemDark()
        ? 'dark'
        : 'light';

    }

    return theme;
  });

  readonly isDark = computed(() =>

    this.effectiveTheme() === 'dark'

  );

  constructor() {

    if (!this.isBrowser) return;

    const mediaQuery = window.matchMedia(
      '(prefers-color-scheme: dark)'
    );

    this.systemDark.set(
      mediaQuery.matches
    );

    this.themeState.set(
      this.loadLocalTheme()
    );

    this.applyTheme();

    // Detect device theme changes

    const listener = (
      event: MediaQueryListEvent
    ) => {

      this.systemDark.set(event.matches);

      if (this.themeState() === 'system') {

        this.applyTheme();

      }

    };

    mediaQuery.addEventListener(
      'change',
      listener
    );

    this.destroyRef.onDestroy(() => {

      mediaQuery.removeEventListener(
        'change',
        listener
      );

    });
  }

  // LOAD THEME FROM LOCAL STORAGE

  private loadLocalTheme(): ThemeMode {

    try {

      const theme = localStorage.getItem(
        this.storageKey
      );

      if (
        theme === 'light' ||
        theme === 'dark' ||
        theme === 'system'
      ) {

        return theme;

      }

    } catch (error) {

      console.warn(
        'Unable to load local theme:',
        error
      );

    }

    return 'system';
  }

  // SET THEME

  setTheme(theme: ThemeMode): void {

    if (
      theme !== 'light' &&
      theme !== 'dark' &&
      theme !== 'system'
    ) return;

    this.themeState.set(theme);

    if (!this.isBrowser) return;

    try {

      localStorage.setItem(

        this.storageKey,

        theme

      );

    } catch (error) {

      console.warn(
        'Unable to save local theme:',
        error
      );

    }

    this.applyTheme();
  }

  // LIGHT MODE

  setLightMode(): void {

    this.setTheme('light');

  }

  // DARK MODE

  setDarkMode(): void {

    this.setTheme('dark');

  }

  // SYSTEM MODE

  setSystemMode(): void {

    this.setTheme('system');

  }

  // TOGGLE THEME LOCALLY

  toggleTheme(): void {

    this.setTheme(

      this.isDark()
        ? 'light'
        : 'dark'

    );
  }

  // APPLY GLOBAL THEME

  private applyTheme(): void {

    if (!this.isBrowser) return;

    const theme = this.effectiveTheme();

    const root =
      this.document.documentElement;

    root.setAttribute(

      'data-theme',

      theme

    );

    root.style.colorScheme = theme;

  }
}
