
import { Injectable, inject } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import {
  Firestore,
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp
} from '@angular/fire/firestore';

import { Workout } from '../models/workout.model';

@Injectable({
  providedIn: 'root'
})
export class WorkoutService {
  private auth = inject(Auth);
  private firestore = inject(Firestore);

  private workoutsCollection() {
    const user = this.auth.currentUser;

    if (!user) {
      throw new Error('Please login first.');
    }

    return collection(
      this.firestore,
      'users',
      user.uid,
      'workouts'
    );
  }

  async saveWorkout(workout: Workout): Promise<string> {
    const { id, createdAt, ...data } = workout;

    const result = await addDoc(
      this.workoutsCollection(),
      {
        ...data,
        createdAt: serverTimestamp()
      }
    );

    return result.id;
  }

  async getWorkouts(): Promise<Workout[]> {
    const workoutQuery = query(
      this.workoutsCollection(),
      orderBy('createdAt', 'desc')
    );

    const snapshot = await getDocs(workoutQuery);

    return snapshot.docs.map(document => ({
      ...document.data(),
      id: document.id
    } as Workout));
  }
}
