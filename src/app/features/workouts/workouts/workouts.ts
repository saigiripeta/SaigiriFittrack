// import { Component } from '@angular/core';

// @Component({
//   selector: 'app-workouts',
//   imports: [],
//   templateUrl: './workouts.html',
//   styleUrl: './workouts.scss',
// })
// export class Workouts {}



import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { WorkoutService } from '../../../core/services/workout.service';
import {
  Workout,
  WorkoutExercise,
  WorkoutSet
} from '../../../core/models/workout.model';

@Component({
  selector: 'app-workouts',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './workouts.html',
  styleUrl: './workouts.scss'
})
export class Workouts implements OnInit {
  private workoutService = inject(WorkoutService);

  muscleGroups = [
    'Chest', 'Back', 'Shoulders', 'Biceps',
    'Triceps', 'Legs', 'Abs', 'Forearms', 'Cardio'
  ];

  exerciseLibrary: Record<string, string[]> = {
    Chest: [
      'Bench Press', 'Incline Dumbbell Press',
      'Chest Fly', 'Push Ups', 'Cable Crossover'
    ],
    Back: [
      'Lat Pulldown', 'Pull Ups', 'Barbell Row',
      'Seated Cable Row', 'Deadlift'
    ],
    Shoulders: [
      'Shoulder Press', 'Lateral Raise',
      'Front Raise', 'Rear Delt Fly'
    ],
    Biceps: [
      'Barbell Curl', 'Dumbbell Curl',
      'Hammer Curl', 'Preacher Curl'
    ],
    Triceps: [
      'Triceps Pushdown', 'Overhead Extension',
      'Skull Crushers', 'Dips'
    ],
    Legs: [
      'Squat', 'Leg Press', 'Leg Extension',
      'Leg Curl', 'Calf Raise', 'Lunges'
    ],
    Abs: [
      'Crunches', 'Leg Raises', 'Plank',
      'Cable Crunch'
    ],
    Forearms: [
      'Wrist Curl', 'Reverse Wrist Curl',
      'Farmer Carry'
    ],
    Cardio: [
      'Treadmill', 'Cycling', 'Elliptical'
    ]
  };

  selectedMuscle = 'Chest';
  selectedExercise = 'Bench Press';

  workoutDate = this.localDate();
  durationMinutes = 45;

  exercises: WorkoutExercise[] = [];
  history: Workout[] = [];

  loading = false;
  saving = false;
  message = '';
  error = '';

  async ngOnInit() {
    await this.loadHistory();
  }

  private localDate(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  get availableExercises(): string[] {
    return this.exerciseLibrary[this.selectedMuscle] ?? [];
  }

  changeMuscle() {
    this.selectedExercise = this.availableExercises[0] ?? '';
  }

  addExercise() {
    if (!this.selectedExercise) return;

    const existing = this.exercises.find(
      exercise => exercise.name === this.selectedExercise
    );

    if (existing) {
      this.message = 'Exercise already added.';
      return;
    }

    this.exercises.push({
      name: this.selectedExercise,
      muscleGroup: this.selectedMuscle,
      sets: [{ reps: 10, weight: 0 }]
    });

    this.message = '';
  }

  addSet(exercise: WorkoutExercise) {
    const previous = exercise.sets.at(-1);

    exercise.sets.push({
      reps: previous?.reps ?? 10,
      weight: previous?.weight ?? 0
    });
  }

  removeSet(exercise: WorkoutExercise, index: number) {
    exercise.sets.splice(index, 1);
  }

  removeExercise(index: number) {
    this.exercises.splice(index, 1);
  }

  get totalSets(): number {
    return this.exercises.reduce(
      (total, exercise) => total + exercise.sets.length,
      0
    );
  }

  get totalVolume(): number {
    return this.exercises.reduce(
      (total, exercise) =>
        total + exercise.sets.reduce(
          (sum, set) => sum + set.reps * set.weight,
          0
        ),
      0
    );
  }

  workoutVolume(workout: Workout): number {
    return workout.exercises.reduce(
      (total, exercise) =>
        total + exercise.sets.reduce(
          (sum, set) => sum + set.reps * set.weight,
          0
        ),
      0
    );
  }

  get personalRecords(): {
    name: string;
    weight: number;
  }[] {
    const records = new Map<string, number>();

    for (const workout of this.history) {
      for (const exercise of workout.exercises) {
        for (const set of exercise.sets) {
          const previous = records.get(exercise.name) ?? 0;

          if (set.weight > previous && set.reps > 0) {
            records.set(exercise.name, set.weight);
          }
        }
      }
    }

    return Array.from(records, ([name, weight]) => ({
      name,
      weight
    })).sort((a, b) => a.name.localeCompare(b.name));
  }

  // Simple double-progression suggestion
  progressionSuggestion(name: string): string {
    const previous = this.history.find(workout =>
      workout.exercises.some(exercise => exercise.name === name)
    );

    const exercise = previous?.exercises.find(
      item => item.name === name
    );

    if (!exercise || !exercise.sets.length) {
      return 'No previous workout recorded';
    }

    const sets = exercise.sets;

    const allReached12 = sets.every(
      set => set.reps >= 12 && set.weight > 0
    );

    if (allReached12) {
      const maxWeight = Math.max(...sets.map(set => set.weight));
      return `Target approximately ${(
        maxWeight * 1.025
      ).toFixed(1)} kg next session, if technique is solid`;
    }

    return 'Keep the same weight and work toward 12 reps per set';
  }

  async saveWorkout() {
    this.error = '';
    this.message = '';

    if (!/^\d{4}-\d{2}-\d{2}$/.test(this.workoutDate)) {
      this.error = 'Select a valid workout date.';
      return;
    }

    if (!Number.isInteger(this.durationMinutes) ||
        this.durationMinutes < 1 ||
        this.durationMinutes > 600) {
      this.error = 'Duration must be between 1 and 600 minutes.';
      return;
    }

    if (!this.exercises.length ||
        this.exercises.some(exercise => !exercise.sets.length)) {
      this.error = 'Add an exercise with at least one set.';
      return;
    }

    const validSets = this.exercises.every(exercise =>
      exercise.sets.every(set =>
        Number.isInteger(set.reps) &&
        set.reps >= 1 && set.reps <= 1000 &&
        Number.isFinite(set.weight) &&
        set.weight >= 0 && set.weight <= 1000
      )
    );

    if (!validSets) {
      this.error = 'Enter valid reps and weights for every set.';
      return;
    }

    const workout: Workout = {
      date: this.workoutDate,
      durationMinutes: this.durationMinutes,
      exercises: this.exercises.map(exercise => ({
        name: exercise.name,
        muscleGroup: exercise.muscleGroup,
        sets: exercise.sets.map(set => ({ ...set }))
      }))
    };

    this.saving = true;

    try {
      await this.workoutService.saveWorkout(workout);

      this.message = 'Workout saved successfully!';
      this.exercises = [];

      await this.loadHistory();
    } catch (error) {
      console.error(error);
      this.error = 'Could not save workout. Please try again.';
    } finally {
      this.saving = false;
    }
  }

  async loadHistory() {
    this.loading = true;

    try {
      this.history = await this.workoutService.getWorkouts();
    } catch (error) {
      console.error(error);
      this.error = 'Could not load workout history.';
    } finally {
      this.loading = false;
    }
  }
}
