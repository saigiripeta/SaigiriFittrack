
import { Injectable, inject } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import {
  Firestore,
  doc,
  getDoc,
  setDoc,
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

  private profileRef() {
    const user = this.auth.currentUser;

    if (!user) {
      throw new Error('Please log in first.');
    }

    return doc(
      this.firestore,
      'users',
      user.uid,
      'fitness',
      'profile'
    );
  }

  async saveProfile(profile: FitnessProfile): Promise<void> {
    await setDoc(
      this.profileRef(),
      {
        ...profile,
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  }

  async loadProfile(): Promise<FitnessProfile | null> {
    const snapshot = await getDoc(this.profileRef());

    if (!snapshot.exists()) {
      return null;
    }

    const data = snapshot.data();

    return {
      age: data['age'],
      sex: data['sex'],
      height: data['height'],
      weight: data['weight'],
      waist: data['waist'],
      activity: data['activity'],
      goal: data['goal']
    } as FitnessProfile;
  }
}
