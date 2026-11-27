
export interface Nutrients {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface Food extends Nutrients {
  id: string;
  name: string;
}

export type MealType =
  'Breakfast' | 'Lunch' | 'Snacks' | 'Dinner';

export interface FoodLog extends Nutrients {
  id?: string;
  foodName: string;
  quantity: number;
  meal: MealType;
  date: string;
  createdAt?: unknown;
}
