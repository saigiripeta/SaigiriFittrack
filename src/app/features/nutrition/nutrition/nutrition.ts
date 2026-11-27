// import { Component } from '@angular/core';

// @Component({
//   selector: 'app-nutrition',
//   imports: [],
//   templateUrl: './nutrition.html',
//   styleUrl: './nutrition.scss',
// })
// export class Nutrition {}


import {
  Component,
  OnInit,
  inject,
  signal,
  computed
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  Food,
  FoodLog,
  MealType,
  Nutrients
} from '../../../core/models/nutrition.model';

import {
  FOOD_LIBRARY
} from '../../../core/data/food-library';

import {
  NutritionService
} from '../../../core/services/nutrition.service';

import {
  FitnessProfile,
  FitnessProfileService
} from '../../../core/services/fitness-profile.service';

@Component({
  selector: 'app-nutrition',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './nutrition.html',
  styleUrl: './nutrition.scss'
})
export class Nutrition implements OnInit {

  private nutritionService = inject(NutritionService);
  private profileService = inject(FitnessProfileService);

  foods = FOOD_LIBRARY;

  meals: MealType[] = [
    'Breakfast',
    'Lunch',
    'Snacks',
    'Dinner'
  ];

  selectedDate = signal(this.localDate());
  selectedFoodId = signal('');
  selectedMeal = signal<MealType>('Breakfast');
  quantity = signal<number | null>(100);

  customMode = signal(false);
  customName = signal('');
  customCalories = signal<number | null>(null);
  customProtein = signal<number | null>(null);
  customCarbs = signal<number | null>(null);
  customFat = signal<number | null>(null);

  logs = signal<FoodLog[]>([]);
  profile = signal<FitnessProfile | null>(null);

  loading = signal(false);
  saving = signal(false);
  deletingId = signal<string | null>(null);

  message = signal('');
  error = signal('');

  private requestId = 0;

  private localDate(): string {
    const date = new Date();

    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0')
    ].join('-');
  }

  selectedFood = computed<Food | null>(() => {

    if (this.customMode()) {
      const name = this.customName().trim();
      const calories = this.customCalories();
      const protein = this.customProtein();
      const carbs = this.customCarbs();
      const fat = this.customFat();

      if (!name ||
          calories === null ||
          protein === null ||
          carbs === null ||
          fat === null) {
        return null;
      }

      const values = [calories, protein, carbs, fat];

      if (values.some(value =>
        !Number.isFinite(value) || value < 0
      )) {
        return null;
      }

      if (calories > 1000 ||
          protein + carbs + fat > 101) {
        return null;
      }

      return {
        id: 'custom',
        name,
        calories,
        protein,
        carbs,
        fat
      };
    }

    return this.foods.find(
      food => food.id === this.selectedFoodId()
    ) ?? null;
  });

  // Dynamic nutrition calculation
  preview = computed<Nutrients | null>(() => {

    const food = this.selectedFood();
    const quantity = this.quantity();

    if (!food ||
        quantity === null ||
        !Number.isFinite(quantity) ||
        quantity <= 0 ||
        quantity > 5000) {
      return null;
    }

    const multiplier = quantity / 100;

    return {
      calories: food.calories * multiplier,
      protein: food.protein * multiplier,
      carbs: food.carbs * multiplier,
      fat: food.fat * multiplier
    };
  });

  // Total nutrition for the selected date
  totals = computed<Nutrients>(() => {

    return this.logs().reduce(
      (total, food) => ({
        calories: total.calories + food.calories,
        protein: total.protein + food.protein,
        carbs: total.carbs + food.carbs,
        fat: total.fat + food.fat
      }),
      {
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0
      }
    );
  });

  // Dynamic calorie goal from saved fitness profile
  calorieTarget = computed<number | null>(() => {

    const profile = this.profile();

    if (!profile) return null;

    const bmr =
      10 * profile.weight +
      6.25 * profile.height -
      5 * profile.age +
      (profile.sex === 'male' ? 5 : -161);

    const tdee = bmr * profile.activity;

    if (profile.goal === 'cut') return tdee - 300;
    if (profile.goal === 'bulk') return tdee + 250;

    return tdee;
  });

  proteinTarget = computed<number | null>(() => {
    const profile = this.profile();

    return profile ? profile.weight * 1.6 : null;
  });

  remainingCalories = computed<number | null>(() => {
    const target = this.calorieTarget();

    return target === null
      ? null
      : target - this.totals().calories;
  });

  calorieProgress = computed(() => {
    const target = this.calorieTarget();

    if (!target || target <= 0) return 0;

    return Math.min(
      100,
      this.totals().calories / target * 100
    );
  });

  proteinProgress = computed(() => {
    const target = this.proteinTarget();

    if (!target || target <= 0) return 0;

    return Math.min(
      100,
      this.totals().protein / target * 100
    );
  });

  groupedMeals = computed(() =>
    this.meals.map(meal => ({
      name: meal,
      foods: this.logs().filter(
        food => food.meal === meal
      ),
      calories: this.logs()
        .filter(food => food.meal === meal)
        .reduce((sum, food) => sum + food.calories, 0)
    }))
  );

  async ngOnInit(): Promise<void> {

    try {
      this.profile.set(
        await this.profileService.loadProfile()
      );
    } catch (error) {
      console.error('Profile error:', error);
    }

    await this.loadFoods();
  }

  async changeDate(date: string): Promise<void> {

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;

    this.selectedDate.set(date);
    this.message.set('');

    await this.loadFoods();
  }

  async loadFoods(): Promise<void> {

    const request = ++this.requestId;
    const date = this.selectedDate();

    this.loading.set(true);
    this.error.set('');
    this.logs.set([]);

    try {
      const foods =
        await this.nutritionService.getFoodsByDate(date);

      if (request === this.requestId) {
        this.logs.set(foods);
      }

    } catch (error) {
      console.error(error);

      if (request === this.requestId) {
        this.error.set('Unable to load food history.');
      }

    } finally {
      if (request === this.requestId) {
        this.loading.set(false);
      }
    }
  }

  async addFood(): Promise<void> {

    const food = this.selectedFood();
    const nutrients = this.preview();

    if (!food || !nutrients ||
        this.saving() || this.loading()) return;

    this.saving.set(true);
    this.message.set('');
    this.error.set('');

    const log: FoodLog = {
      foodName: food.name,
      quantity: this.quantity()!,
      meal: this.selectedMeal(),
      date: this.selectedDate(),
      ...nutrients
    };

    try {
      await this.nutritionService.addFood(log);

      this.message.set('Food added successfully!');

      this.selectedFoodId.set('');
      this.quantity.set(100);
      this.customName.set('');

      await this.loadFoods();

    } catch (error) {
      console.error(error);
      this.error.set('Unable to save food.');

    } finally {
      this.saving.set(false);
    }
  }

  async removeFood(id: string): Promise<void> {

    if (!id || this.deletingId() || this.saving()) return;

    if (!window.confirm('Remove this food entry?')) return;

    this.deletingId.set(id);
    this.message.set('');
    this.error.set('');

    try {
      await this.nutritionService.deleteFood(id);

      this.message.set('Food removed successfully.');

      await this.loadFoods();

    } catch (error) {
      console.error(error);
      this.error.set('Unable to remove food.');

    } finally {
      this.deletingId.set(null);
    }
  }
}
