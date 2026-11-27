
import {
  Injectable,
  inject,
  signal,
  computed,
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

export interface FitnessProfile {

  age: number;

  sex: 'male' | 'female';

  height: number;

  weight: number;

  waist: number;

  activity: number;

  goal: 'cut' | 'maintain' | 'bulk';

}

@Injectable({
  providedIn: 'root'
})
export class FitnessProfileService {

  private auth = inject(Auth);

  private firestore = inject(Firestore);

  private platformId = inject(PLATFORM_ID);

  private destroyRef = inject(DestroyRef);

  private profileState =
    signal<FitnessProfile | null>(null);

  readonly profile = this.profileState.asReadonly();

  readonly loading = signal(true);

  readonly error = signal('');

  private activeUid: string | null = null;

  private stopProfileListener:
    (() => void) | null = null;

  // Shared dynamic calculations

  readonly bmi = computed(() => {

    const p = this.profile();

    if (!p || p.height <= 0 || p.weight <= 0) {
      return null;
    }

    return p.weight /
      Math.pow(p.height / 100, 2);
  });

  readonly bmr = computed(() => {

    const p = this.profile();

    if (
      !p ||
      p.height <= 0 ||
      p.weight <= 0 ||
      p.age < 18
    ) return null;

    const base =
      10 * p.weight +
      6.25 * p.height -
      5 * p.age;

    return p.sex === 'male'
      ? base + 5
      : base - 161;
  });

  readonly tdee = computed(() => {

    const p = this.profile();

    const bmr = this.bmr();

    if (!p || bmr === null) return null;

    return bmr * p.activity;
  });

  readonly calorieTarget = computed(() => {

    const p = this.profile();

    const tdee = this.tdee();

    if (!p || tdee === null) return null;

    if (p.goal === 'cut') return tdee - 300;

    if (p.goal === 'bulk') return tdee + 250;

    return tdee;
  });

  readonly proteinTarget = computed(() => {

    const p = this.profile();

    return p && p.weight > 0
      ? p.weight * 1.6
      : null;
  });

  constructor() {

    if (!isPlatformBrowser(this.platformId)) {

      this.loading.set(false);
      return;
    }

    const stopAuthListener = onAuthStateChanged(
      this.auth,
      user => {

        this.stopProfileListener?.();

        this.stopProfileListener = null;

        this.activeUid = user?.uid ?? null;

        this.profileState.set(null);

        this.error.set('');

        if (!user) {

          this.loading.set(false);
          return;
        }

        this.loading.set(true);

        const uid = user.uid;

        const reference = doc(
          this.firestore,
          'users',
          uid,
          'fitness',
          'profile'
        );

        this.stopProfileListener = onSnapshot(

          reference,

          snapshot => {

            if (this.activeUid !== uid) return;

            this.profileState.set(

              snapshot.exists()

                ? snapshot.data() as FitnessProfile

                : null
            );

            this.loading.set(false);
            this.error.set('');

          },

          error => {

            if (this.activeUid !== uid) return;

            console.error(
              'Profile synchronization error:',
              error
            );

            this.error.set(
              'Unable to synchronize fitness profile.'
            );

            this.loading.set(false);
          }
        );
      }
    );

    this.destroyRef.onDestroy(() => {

      stopAuthListener();

      this.stopProfileListener?.();

    });
  }

  private async getProfileDocument() {

    await this.auth.authStateReady();

    const user = this.auth.currentUser;

    if (!user) {

      throw new Error('User not authenticated');
    }

    return doc(
      this.firestore,
      'users',
      user.uid,
      'fitness',
      'profile'
    );
  }

  // Existing method retained

  async saveProfile(
    profile: FitnessProfile
  ): Promise<void> {

    const reference =
      await this.getProfileDocument();

    await setDoc(

      reference,

      {
        ...profile,
        updatedAt: serverTimestamp()
      },

      { merge: true }

    );
  }

  // Existing method retained

  async loadProfile(): Promise<FitnessProfile | null> {

    const reference =
      await this.getProfileDocument();

    const snapshot = await getDoc(reference);

    return snapshot.exists()

      ? snapshot.data() as FitnessProfile

      : null;
  }

  // Update selected fields without replacing profile

  async updateProfile(
    changes: Partial<FitnessProfile>
  ): Promise<void> {

    const reference =
      await this.getProfileDocument();

    const snapshot = await getDoc(reference);

    if (!snapshot.exists()) {

      throw new Error(
        'Create your fitness profile first.'
      );
    }

    await setDoc(

      reference,

      {
        ...changes,
        updatedAt: serverTimestamp()
      },

      { merge: true }

    );
  }
}
