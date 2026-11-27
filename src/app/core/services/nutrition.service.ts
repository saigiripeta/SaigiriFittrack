
import { Injectable, inject } from '@angular/core';
import { Auth } from '@angular/fire/auth';

import {
  Firestore,
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  query,
  where,
  serverTimestamp
} from '@angular/fire/firestore';

import { FoodLog } from '../models/nutrition.model';

@Injectable({
  providedIn: 'root'
})
export class NutritionService {

  private auth = inject(Auth);
  private firestore = inject(Firestore);

  private getUserId(): string {
    const user = this.auth.currentUser;

    if (!user) {
      throw new Error('User not authenticated');
    }

    return user.uid;
  }

  private nutritionCollection() {
    return collection(
      this.firestore,
      'users',
      this.getUserId(),
      'nutrition'
    );
  }

  async addFood(food: FoodLog): Promise<string> {
    const { id, createdAt, ...data } = food;

    const result = await addDoc(
      this.nutritionCollection(),
      {
        ...data,
        createdAt: serverTimestamp()
      }
    );

    return result.id;
  }

  async getFoodsByDate(date: string): Promise<FoodLog[]> {

    const foodQuery = query(
      this.nutritionCollection(),
      where('date', '==', date)
    );

    const snapshot = await getDocs(foodQuery);

    return snapshot.docs.map(item => ({
      ...item.data(),
      id: item.id
    } as FoodLog));
  }

  async deleteFood(id: string): Promise<void> {
    const foodRef = doc(
      this.firestore,
      'users',
      this.getUserId(),
      'nutrition',
      id
    );

    await deleteDoc(foodRef);
  }
}
