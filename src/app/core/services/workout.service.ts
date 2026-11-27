
import { Injectable, inject } from '@angular/core';

import { Auth } from '@angular/fire/auth';

import {
  Firestore,
  collection,
  doc,
  addDoc,
  getDocs,
  getDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from '@angular/fire/firestore';

import { Workout } from '../models/workout.model';

@Injectable({
  providedIn: 'root'
})
export class WorkoutService {

  private auth = inject(Auth);
  private firestore = inject(Firestore);

  // Wait until Firebase Authentication is initialized

  private async getUserId(): Promise<string> {

    await this.auth.authStateReady();

    const user = this.auth.currentUser;

    if (!user) {
      throw new Error('User not authenticated');
    }

    return user.uid;
  }

  // Get workout collection

  private async workoutCollection() {

    const uid = await this.getUserId();

    return collection(
      this.firestore,
      'users',
      uid,
      'workouts'
    );
  }

  // Get individual workout document

  private async workoutDocument(id: string) {

    const uid = await this.getUserId();

    return doc(
      this.firestore,
      'users',
      uid,
      'workouts',
      id
    );
  }

  // Safely convert numeric values

  private safeNumber(value: unknown): number {

    const number = Number(value ?? 0);

    return Number.isFinite(number) && number >= 0
      ? number
      : 0;
  }

  // Prepare workout before saving

  private prepareWorkout(workout: Workout) {

    const durationMinutes =
      this.safeNumber(workout.durationMinutes);

    return {

      date: workout.date,

      title: workout.title?.trim() || 'Workout',

      notes: workout.notes ?? '',

      durationMinutes,

      durationSeconds: this.safeNumber(
        workout.durationSeconds ??
        durationMinutes * 60
      ),

      exercises: (workout.exercises ?? [])
        .map(exercise => ({

          name: exercise.name,

          muscleGroup: exercise.muscleGroup,

          sets: (exercise.sets ?? []).map(set => ({

            reps: this.safeNumber(set.reps),

            weight: this.safeNumber(set.weight),

            completed: set.completed ?? true

          }))

        }))
    };
  }

  // SAVE WORKOUT

  async saveWorkout(workout: Workout): Promise<string> {

    try {

      const collectionRef =
        await this.workoutCollection();

      const result = await addDoc(
        collectionRef,
        {
          ...this.prepareWorkout(workout),

          createdAt: serverTimestamp(),

          updatedAt: serverTimestamp()
        }
      );

      console.log('Workout saved successfully');

      return result.id;

    } catch (error) {

      console.error('Save Workout Error:', error);

      throw error;
    }
  }

  // GET ALL WORKOUTS

  async getWorkouts(): Promise<Workout[]> {

    try {

      const collectionRef =
        await this.workoutCollection();

      const snapshot = await getDocs(collectionRef);

      console.log(
        'Total workout documents:',
        snapshot.size
      );

      const workouts = snapshot.docs.map(item =>

        this.normalizeWorkout(
          item.id,
          item.data() as Workout
        )

      );

      // Latest workout first

      return workouts.sort((a, b) => {

        const dateComparison =
          b.date.localeCompare(a.date);

        if (dateComparison !== 0) {
          return dateComparison;
        }

        return this.timestampMillis(b.createdAt) -
          this.timestampMillis(a.createdAt);
      });

    } catch (error) {

      console.error('Firebase Workout Loading Error:', error);

      throw error;
    }
  }

  // GET SINGLE WORKOUT

  async getWorkout(id: string): Promise<Workout | null> {

    try {

      const documentRef =
        await this.workoutDocument(id);

      const snapshot = await getDoc(documentRef);

      if (!snapshot.exists()) {
        return null;
      }

      return this.normalizeWorkout(
        snapshot.id,
        snapshot.data() as Workout
      );

    } catch (error) {

      console.error('Get Workout Error:', error);

      throw error;
    }
  }

  // UPDATE WORKOUT

  async updateWorkout(
    id: string,
    workout: Workout
  ): Promise<void> {

    try {

      const documentRef =
        await this.workoutDocument(id);

      await updateDoc(
        documentRef,
        {
          ...this.prepareWorkout(workout),

          updatedAt: serverTimestamp()
        }
      );

      console.log('Workout updated successfully');

    } catch (error) {

      console.error('Update Workout Error:', error);

      throw error;
    }
  }

  // DELETE WORKOUT

  async deleteWorkout(id: string): Promise<void> {

    try {

      const documentRef =
        await this.workoutDocument(id);

      await deleteDoc(documentRef);

      console.log('Workout deleted successfully');

    } catch (error) {

      console.error('Delete Workout Error:', error);

      throw error;
    }
  }

  // Convert Firestore Timestamp for sorting

  private timestampMillis(value: unknown): number {

    if (
      value &&
      typeof value === 'object' &&
      'toMillis' in value &&
      typeof value.toMillis === 'function'
    ) {
      return value.toMillis();
    }

    return 0;
  }

  // Normalize date from existing Firebase records

  private normalizeDate(value: unknown): string {

    if (typeof value === 'string') {
      return value;
    }

    const milliseconds = this.timestampMillis(value);

    if (milliseconds > 0) {

      const date = new Date(milliseconds);

      return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0')
      ].join('-');
    }

    return '';
  }

  // BACKWARD COMPATIBILITY FOR OLD WORKOUTS

  private normalizeWorkout(
    id: string,
    workout: Workout
  ): Workout {

    const durationMinutes =
      this.safeNumber(workout.durationMinutes);

    const exercises = Array.isArray(workout.exercises)
      ? workout.exercises
      : [];

    return {

      ...workout,

      id,

      date: this.normalizeDate(workout.date),

      title: typeof workout.title === 'string'
        ? workout.title
        : 'Workout',

      notes: typeof workout.notes === 'string'
        ? workout.notes
        : '',

      durationMinutes,

      durationSeconds: this.safeNumber(
        workout.durationSeconds ??
        durationMinutes * 60
      ),

      exercises: exercises
        .filter(exercise =>
          exercise && typeof exercise === 'object'
        )
        .map(exercise => ({

          ...exercise,

          name: typeof exercise.name === 'string'
            ? exercise.name
            : 'Unknown Exercise',

          muscleGroup:
            typeof exercise.muscleGroup === 'string'
              ? exercise.muscleGroup
              : 'Other',

          sets: (
            Array.isArray(exercise.sets)
              ? exercise.sets
              : []
          )
            .filter(set =>
              set && typeof set === 'object'
            )
            .map(set => ({

              ...set,

              weight: this.safeNumber(set.weight),

              reps: this.safeNumber(set.reps),

              completed: set.completed ?? true

            }))

        }))
    };
  }
}
