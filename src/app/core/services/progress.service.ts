import { Injectable, inject } from '@angular/core';

import { Auth } from '@angular/fire/auth';

import {
  Firestore,
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from '@angular/fire/firestore';

import {
  BodyMeasurement,
  ProgressGoal
} from '../models/progress.model';

@Injectable({
  providedIn: 'root'
})
export class ProgressService {

  private auth = inject(Auth);

  private firestore = inject(Firestore);

  // GET AUTHENTICATED USER ID

  private async getUserId(): Promise<string> {

    await this.auth.authStateReady();

    const user = this.auth.currentUser;

    if (!user) {
      throw new Error('User not authenticated');
    }

    return user.uid;
  }

  // MEASUREMENT COLLECTION REFERENCE

  private async measurementCollection() {

    const uid = await this.getUserId();

    return collection(
      this.firestore,
      'users',
      uid,
      'measurements'
    );
  }

  // SINGLE MEASUREMENT DOCUMENT

  private async measurementDocument(id: string) {

    const uid = await this.getUserId();

    return doc(
      this.firestore,
      'users',
      uid,
      'measurements',
      id
    );
  }

  // PROGRESS GOAL DOCUMENT

  private async goalDocument() {

    const uid = await this.getUserId();

    return doc(
      this.firestore,
      'users',
      uid,
      'fitness',
      'progressGoal'
    );
  }

  // VALIDATE OPTIONAL MEASUREMENTS

  private optionalNumber(
    value: unknown
  ): number | null {

    if (
      value === null ||
      value === undefined ||
      value === ''
    ) {
      return null;
    }

    const number = Number(value);

    return Number.isFinite(number) && number >= 0
      ? number
      : null;
  }

  // PREPARE MEASUREMENT FOR FIREBASE

  private prepareMeasurement(
    measurement: BodyMeasurement
  ) {

    const weight = Number(measurement.weight);

    const height = Number(measurement.height);

    if (
      !Number.isFinite(weight) ||
      weight < 25 ||
      weight > 350
    ) {
      throw new Error('Invalid body weight');
    }

    if (
      !Number.isFinite(height) ||
      height < 100 ||
      height > 250
    ) {
      throw new Error('Invalid height');
    }

    if (
      !measurement.date ||
      !/^\d{4}-\d{2}-\d{2}$/.test(measurement.date)
    ) {
      throw new Error('Invalid measurement date');
    }

    const bmi = weight / Math.pow(height / 100, 2);

    return {

      date: measurement.date,

      weight,

      height,

      chest: this.optionalNumber(measurement.chest),

      waist: this.optionalNumber(measurement.waist),

      hips: this.optionalNumber(measurement.hips),

      shoulders: this.optionalNumber(
        measurement.shoulders
      ),

      biceps: this.optionalNumber(measurement.biceps),

      thigh: this.optionalNumber(measurement.thigh),

      bmi: Number(bmi.toFixed(2)),

      bodyFat: this.optionalNumber(
        measurement.bodyFat
      ),

      notes: measurement.notes?.trim() ?? ''

    };
  }

  // ADD NEW BODY MEASUREMENT

  async addMeasurement(
    measurement: BodyMeasurement
  ): Promise<string> {

    try {

      const collectionRef =
        await this.measurementCollection();

      const result = await addDoc(
        collectionRef,
        {
          ...this.prepareMeasurement(measurement),

          createdAt: serverTimestamp(),

          updatedAt: serverTimestamp()
        }
      );

      console.log(
        'Measurement saved successfully:',
        result.id
      );

      return result.id;

    } catch (error) {

      console.error(
        'Add Measurement Error:',
        error
      );

      throw error;
    }
  }

  // GET ALL BODY MEASUREMENTS

  async getMeasurements(): Promise<BodyMeasurement[]> {

    try {

      const collectionRef =
        await this.measurementCollection();

      const snapshot = await getDocs(collectionRef);

      const measurements = snapshot.docs.map(item =>

        this.normalizeMeasurement(
          item.id,
          item.data() as BodyMeasurement
        )

      );

      // Sort oldest to newest

      measurements.sort(
        (a, b) => a.date.localeCompare(b.date)
      );

      console.log(
        'Total measurements:',
        measurements.length
      );

      return measurements;

    } catch (error) {

      console.error(
        'Get Measurements Error:',
        error
      );

      throw error;
    }
  }

  // GET SINGLE MEASUREMENT

  async getMeasurement(
    id: string
  ): Promise<BodyMeasurement | null> {

    try {

      const documentRef =
        await this.measurementDocument(id);

      const snapshot = await getDoc(documentRef);

      if (!snapshot.exists()) {
        return null;
      }

      return this.normalizeMeasurement(
        snapshot.id,
        snapshot.data() as BodyMeasurement
      );

    } catch (error) {

      console.error(
        'Get Measurement Error:',
        error
      );

      throw error;
    }
  }

  // GET LATEST MEASUREMENT

  async getLatestMeasurement():
    Promise<BodyMeasurement | null> {

    const measurements =
      await this.getMeasurements();

    if (measurements.length === 0) {
      return null;
    }

    return measurements[measurements.length - 1];
  }

  // UPDATE EXISTING MEASUREMENT

  async updateMeasurement(
    id: string,
    measurement: BodyMeasurement
  ): Promise<void> {

    try {

      const documentRef =
        await this.measurementDocument(id);

      await updateDoc(
        documentRef,
        {
          ...this.prepareMeasurement(measurement),

          updatedAt: serverTimestamp()
        }
      );

      console.log(
        'Measurement updated successfully'
      );

    } catch (error) {

      console.error(
        'Update Measurement Error:',
        error
      );

      throw error;
    }
  }

  // DELETE MEASUREMENT

  async deleteMeasurement(
    id: string
  ): Promise<void> {

    try {

      const documentRef =
        await this.measurementDocument(id);

      await deleteDoc(documentRef);

      console.log(
        'Measurement deleted successfully'
      );

    } catch (error) {

      console.error(
        'Delete Measurement Error:',
        error
      );

      throw error;
    }
  }

  // SAVE TARGET WEIGHT

  async saveGoal(
    goal: ProgressGoal
  ): Promise<void> {

    try {

      const targetWeight = Number(goal.targetWeight);

      if (
        !Number.isFinite(targetWeight) ||
        targetWeight < 25 ||
        targetWeight > 350
      ) {
        throw new Error('Invalid target weight');
      }

      const documentRef =
        await this.goalDocument();

      await setDoc(
        documentRef,
        {
          targetWeight,

          updatedAt: serverTimestamp()
        },
        {
          merge: true
        }
      );

      console.log(
        'Progress goal saved successfully'
      );

    } catch (error) {

      console.error(
        'Save Progress Goal Error:',
        error
      );

      throw error;
    }
  }

  // GET TARGET WEIGHT

  async getGoal(): Promise<ProgressGoal | null> {

    try {

      const documentRef =
        await this.goalDocument();

      const snapshot = await getDoc(documentRef);

      if (!snapshot.exists()) {
        return null;
      }

      const data = snapshot.data();

      const targetWeight = Number(data['targetWeight']);

      if (
        !Number.isFinite(targetWeight) ||
        targetWeight < 25 ||
        targetWeight > 350
      ) {
        return null;
      }

      return {
        targetWeight
      };

    } catch (error) {

      console.error(
        'Get Progress Goal Error:',
        error
      );

      throw error;
    }
  }

  // DELETE TARGET WEIGHT

  async deleteGoal(): Promise<void> {

    try {

      const documentRef =
        await this.goalDocument();

      await deleteDoc(documentRef);

      console.log(
        'Progress goal deleted successfully'
      );

    } catch (error) {

      console.error(
        'Delete Progress Goal Error:',
        error
      );

      throw error;
    }
  }

  // NORMALIZE EXISTING FIREBASE RECORDS

  private normalizeMeasurement(
    id: string,
    measurement: BodyMeasurement
  ): BodyMeasurement {

    const weight = Number(measurement.weight);

    const height = Number(measurement.height);

    const bmi =
      Number.isFinite(weight) &&
      Number.isFinite(height) &&
      weight > 0 &&
      height > 0

        ? weight / Math.pow(height / 100, 2)

        : 0;

    return {

      ...measurement,

      id,

      date: this.normalizeDate(measurement.date),

      weight: Number.isFinite(weight)
        ? weight
        : 0,

      height: Number.isFinite(height)
        ? height
        : 0,

      chest: this.optionalNumber(measurement.chest),

      waist: this.optionalNumber(measurement.waist),

      hips: this.optionalNumber(measurement.hips),

      shoulders: this.optionalNumber(
        measurement.shoulders
      ),

      biceps: this.optionalNumber(measurement.biceps),

      thigh: this.optionalNumber(measurement.thigh),

      bmi: Number(bmi.toFixed(2)),

      bodyFat: this.optionalNumber(
        measurement.bodyFat
      ),

      notes: typeof measurement.notes === 'string'
        ? measurement.notes
        : ''

    };
  }

  // NORMALIZE FIREBASE DATE

  private normalizeDate(value: unknown): string {

    if (typeof value === 'string') {
      return value;
    }

    if (
      value &&
      typeof value === 'object' &&
      'toDate' in value &&
      typeof value.toDate === 'function'
    ) {

      const date = value.toDate() as Date;

      const year = date.getFullYear();

      const month = String(
        date.getMonth() + 1
      ).padStart(2, '0');

      const day = String(
        date.getDate()
      ).padStart(2, '0');

      return `${year}-${month}-${day}`;
    }

    return '';
  }

}