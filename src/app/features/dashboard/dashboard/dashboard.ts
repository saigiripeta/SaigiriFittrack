
// import { DatePipe } from '@angular/common';
// import { Component } from '@angular/core';

// @Component({
//   selector: 'app-dashboard',
//   standalone: true,
//   imports: [DatePipe],
//   templateUrl: './dashboard.html',
//   styleUrl: './dashboard.scss'
// })
// export class Dashboard {

//   today = new Date();

//   stats = [
//     { title: 'Current Weight', value: '66 kg', icon: '⚖️', change: 'Track your weight' },
//     { title: 'Daily Calories', value: '0 kcal', icon: '🔥', change: 'Log your meals' },
//     { title: 'Workouts', value: '0', icon: '🏋️', change: 'Start training' },
//     { title: 'Daily Steps', value: '0', icon: '👟', change: 'Track your activity' }
//   ];

// }


import {
  Component,
  OnInit,
  inject,
  signal,
  computed
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Auth } from '@angular/fire/auth';

import {
  FitnessProfileService,
  FitnessProfile
} from '../../../core/services/fitness-profile.service';

import { WorkoutService } from '../../../core/services/workout.service';
import { Workout } from '../../../core/models/workout.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule,],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class Dashboard implements OnInit {

  private auth = inject(Auth);
  private profileService = inject(FitnessProfileService);
  private workoutService = inject(WorkoutService);

  profile = signal<FitnessProfile | null>(null);
  workouts = signal<Workout[]>([]);

  loading = signal(true);
  error = signal('');

  userName = computed(() => {
    return this.auth.currentUser?.displayName ||
      this.auth.currentUser?.email?.split('@')[0] ||
      'Fitness Enthusiast';
  });

  weight = computed(() => this.profile()?.weight ?? null);

  bmi = computed(() => {
    const p = this.profile();

    if (!p || p.height <= 0) return null;

    return p.weight / Math.pow(p.height / 100, 2);
  });

  bmr = computed(() => {
    const p = this.profile();

    if (!p) return null;

    return (
      10 * p.weight +
      6.25 * p.height -
      5 * p.age +
      (p.sex === 'male' ? 5 : -161)
    );
  });

  tdee = computed(() => {
    const p = this.profile();
    const bmr = this.bmr();

    if (!p || bmr === null) return null;

    return bmr * p.activity;
  });

  calorieGoal = computed(() => {
    const p = this.profile();
    const tdee = this.tdee();

    if (!p || tdee === null) return null;

    if (p.goal === 'cut') return tdee - 300;
    if (p.goal === 'bulk') return tdee + 250;

    return tdee;
  });

  protein = computed(() => {
    const p = this.profile();

    if (!p) return null;

    return {
      min: p.weight * 1.6,
      max: p.weight * 2.2
    };
  });

  fitnessGoal = computed(() => {
    const goal = this.profile()?.goal;

    switch (goal) {
      case 'cut': return 'Fat Loss';
      case 'bulk': return 'Muscle Gain';
      case 'maintain': return 'Maintenance';
      default: return 'Not Set';
    }
  });

  totalWorkouts = computed(() => this.workouts().length);

  totalMinutes = computed(() =>
    this.workouts().reduce(
      (sum, workout) => sum + workout.durationMinutes,
      0
    )
  );

  totalVolume = computed(() =>
    this.workouts().reduce(
      (total, workout) =>
        total + this.workoutVolume(workout),
      0
    )
  );

  recentWorkouts = computed(() =>
    [...this.workouts()]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 5)
  );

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

  async ngOnInit() {
    await this.loadDashboard();
  }

  async loadDashboard() {
    this.loading.set(true);
    this.error.set('');

    try {
      const [profile, workouts] = await Promise.all([
        this.profileService.loadProfile(),
        this.workoutService.getWorkouts()
      ]);

      this.profile.set(profile);
      this.workouts.set(workouts);

    } catch (error) {
      console.error('Dashboard error:', error);
      this.error.set('Unable to load dashboard data.');
    } finally {
      this.loading.set(false);
    }
  }
}
