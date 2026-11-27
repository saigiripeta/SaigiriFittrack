
import {
  Component,
  OnInit,
  OnDestroy,
  AfterViewInit,
  ElementRef,
  ViewChild,
  PLATFORM_ID,
  inject,
  signal,
  computed
} from '@angular/core';

import {
  CommonModule,
  isPlatformBrowser
} from '@angular/common';

import { FormsModule } from '@angular/forms';

import Chart from 'chart.js/auto';

import {
  Workout,
  WorkoutExercise,
  WorkoutSet,
  PersonalRecord,
  WorkoutSuggestion
} from '../../../core/models/workout.model';

import { effect } from '@angular/core';

import { SettingsService } from '../../../core/services/settings.service';

import {
  WorkoutService
} from '../../../core/services/workout.service';

import {
  EXERCISE_LIBRARY
} from '../../../core/data/exercise-library';

@Component({
  selector: 'app-workouts',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './workouts.html',
  styleUrl: './workouts.scss'
})
export class Workouts
  implements OnInit, AfterViewInit, OnDestroy {

  private workoutService = inject(WorkoutService);

  private platformId = inject(PLATFORM_ID);

  private isBrowser =
    isPlatformBrowser(this.platformId);

  @ViewChild('volumeChart')
  volumeCanvas!: ElementRef<HTMLCanvasElement>;

  @ViewChild('muscleChart')
  muscleCanvas!: ElementRef<HTMLCanvasElement>;

  private volumeChart: Chart | null = null;
  private muscleChart: Chart | null = null;

  private viewReady = false;
  private destroyed = false;

  private settingsService = inject(SettingsService);

  // Application state

  workouts = signal<Workout[]>([]);
  exercises = signal<WorkoutExercise[]>([]);

  loading = signal(true);
  saving = signal(false);

  deletingId = signal<string | null>(null);
  editingId = signal<string | null>(null);

  message = signal('');
  error = signal('');

  workoutTitle = signal('');
  workoutDate = signal(this.localDate());
  notes = signal('');

  today = this.localDate();

  // Exercise selection

  exerciseLibrary = EXERCISE_LIBRARY;

  muscleGroups = [
    ...new Set(
      EXERCISE_LIBRARY.map(item => item.muscleGroup)
    )
  ];

  selectedMuscle = signal('Chest');
  selectedExercise = signal('');

  customExercise = signal('');

  filteredExercises = computed(() =>
    this.exerciseLibrary.filter(
      exercise =>
        exercise.muscleGroup === this.selectedMuscle()
    )
  );


constructor() {

  effect(() => {

    const preferences =
      this.settingsService.settings();

    if (this.settingsService.loading()) return;

    this.autoRest.set(
      preferences.autoRestTimer
    );

    // Do not interrupt an active rest timer

    if (!this.restRunning()) {

      this.setRestDuration(
        preferences.defaultRestSeconds
      );
    }

  });

}


  // Stopwatch state

  workoutSeconds = signal(0);
  workoutRunning = signal(false);

  private workoutStartedAt = 0;
  private accumulatedSeconds = 0;

  private workoutInterval:
    ReturnType<typeof setInterval> | null = null;

  // Rest timer state

  restPresets = [30, 60, 90, 120, 180];

  restDuration = signal(90);
  restRemaining = signal(90);

  restRunning = signal(false);
  restFinished = signal(false);

  autoRest = signal(true);

  private restDeadline = 0;

  private restInterval:
    ReturnType<typeof setInterval> | null = null;

  // Analytics state

  analyticsPeriod = signal(7);

  expandedWorkout = signal<string | null>(null);

  // Date utility

  private localDate(date = new Date()): string {

    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0')
    ].join('-');
  }

  // Set validation

  validSet(set: WorkoutSet): boolean {

    return Number.isFinite(set.weight) &&
      set.weight >= 0 &&
      set.weight <= 1000 &&
      Number.isInteger(set.reps) &&
      set.reps >= 1 &&
      set.reps <= 500;
  }

  // Treat old records as completed

  isCompleted(set: WorkoutSet): boolean {

    return set.completed !== false;
  }

  exerciseVolume(exercise: WorkoutExercise): number {

    return exercise.sets
      .filter(set =>
        this.isCompleted(set) && this.validSet(set)
      )
      .reduce(
        (total, set) =>
          total + set.weight * set.reps,
        0
      );
  }

  getWorkoutVolume(workout: Workout): number {

    return workout.exercises.reduce(
      (total, exercise) =>
        total + this.exerciseVolume(exercise),
      0
    );
  }

  // Live workout calculations

  totalSets = computed(() =>
    this.exercises().reduce(
      (total, exercise) =>
        total + exercise.sets.length,
      0
    )
  );

  completedSets = computed(() =>
    this.exercises().reduce(
      (total, exercise) =>
        total + exercise.sets.filter(
          set => this.isCompleted(set)
            && this.validSet(set)
        ).length,
      0
    )
  );

  currentVolume = computed(() =>
    this.exercises().reduce(
      (total, exercise) =>
        total + this.exerciseVolume(exercise),
      0
    )
  );

  completionPercentage = computed(() => {

    const total = this.totalSets();

    return total
      ? this.completedSets() / total * 100
      : 0;
  });

  // All-time statistics

  totalWorkouts = computed(() =>
    this.workouts().length
  );

  totalVolume = computed(() =>
    this.workouts().reduce(
      (total, workout) =>
        total + this.getWorkoutVolume(workout),
      0
    )
  );

  totalHours = computed(() =>
    this.workouts().reduce(
      (total, workout) =>
        total + (
          workout.durationSeconds ??
          workout.durationMinutes * 60
        ),
      0
    ) / 3600
  );

  // Stopwatch

  formattedWorkoutTime = computed(() =>
    this.formatTime(this.workoutSeconds(), true)
  );

  formattedRestTime = computed(() =>
    this.formatTime(this.restRemaining(), false)
  );

  restProgress = computed(() => {

    const duration = this.restDuration();

    return duration > 0
      ? this.restRemaining() / duration * 100
      : 0;
  });

  private formatTime(
    seconds: number,
    includeHours: boolean
  ): string {

    const hours = Math.floor(seconds / 3600);

    const minutes = includeHours
      ? Math.floor((seconds % 3600) / 60)
      : Math.floor(seconds / 60);

    const remaining = seconds % 60;

    const mm = String(minutes).padStart(2, '0');
    const ss = String(remaining).padStart(2, '0');

    return includeHours
      ? `${String(hours).padStart(2, '0')}:${mm}:${ss}`
      : `${mm}:${ss}`;
  }

  startWorkout(): void {

    if (!this.isBrowser || this.workoutRunning()) {
      return;
    }

    this.accumulatedSeconds = this.workoutSeconds();
    this.workoutStartedAt = Date.now();

    this.workoutRunning.set(true);

    this.workoutInterval = setInterval(() => {

      const elapsed = Math.floor(
        (Date.now() - this.workoutStartedAt) / 1000
      );

      this.workoutSeconds.set(
        this.accumulatedSeconds + elapsed
      );

    }, 250);
  }

  pauseWorkout(): void {

    if (this.workoutRunning()) {

      const elapsed = Math.floor(
        (Date.now() - this.workoutStartedAt) / 1000
      );

      this.workoutSeconds.set(
        this.accumulatedSeconds + elapsed
      );
    }

    if (this.workoutInterval !== null) {
      clearInterval(this.workoutInterval);
      this.workoutInterval = null;
    }

    this.accumulatedSeconds = this.workoutSeconds();
    this.workoutRunning.set(false);
  }

  resetStopwatch(): void {

    this.pauseWorkout();

    this.accumulatedSeconds = 0;
    this.workoutSeconds.set(0);
  }

  setManualDuration(minutes: number | null): void {

    if (this.workoutRunning()) return;

    if (minutes === null ||
        !Number.isFinite(minutes) ||
        minutes < 0 ||
        minutes > 1440) {
      return;
    }

    const seconds = Math.round(minutes * 60);

    this.workoutSeconds.set(seconds);
    this.accumulatedSeconds = seconds;
  }

  // Rest timer

  setRestDuration(seconds: number): void {

    if (!Number.isInteger(seconds) ||
        seconds < 5 ||
        seconds > 1800) {
      return;
    }

    this.stopRestInterval();

    this.restDuration.set(seconds);
    this.restRemaining.set(seconds);
    this.restFinished.set(false);
  }

  startRestTimer(): void {

    if (!this.isBrowser) return;

    this.stopRestInterval();

    this.restRemaining.set(this.restDuration());
    this.restFinished.set(false);

    this.restDeadline =
      Date.now() + this.restDuration() * 1000;

    this.restRunning.set(true);

    this.restInterval = setInterval(() => {

      const remaining = Math.max(
        0,
        Math.ceil(
          (this.restDeadline - Date.now()) / 1000
        )
      );

      this.restRemaining.set(remaining);

      if (remaining === 0) {

        this.stopRestInterval();
        this.restFinished.set(true);

        // Vibrate on supported mobile devices
        if (
          typeof navigator !== 'undefined' &&
          typeof navigator.vibrate === 'function'
        ) {
          navigator.vibrate([200, 100, 200]);
        }
      }

    }, 250);
  }

  private stopRestInterval(): void {

    if (this.restInterval !== null) {

      clearInterval(this.restInterval);
      this.restInterval = null;
    }

    this.restRunning.set(false);
  }

  resetRestTimer(): void {

    this.stopRestInterval();

    this.restRemaining.set(this.restDuration());
    this.restFinished.set(false);
  }

  // Exercise management

  changeMuscle(group: string): void {

    this.selectedMuscle.set(group);
    this.selectedExercise.set('');
  }

  addExercise(): void {

    const name = this.selectedExercise().trim();

    if (!name) return;

    this.insertExercise(
      name,
      this.selectedMuscle()
    );

    this.selectedExercise.set('');
  }

  addCustomExercise(): void {

    const name = this.customExercise().trim();

    if (!name || name.length > 100) return;

    this.insertExercise(
      name,
      this.selectedMuscle()
    );

    this.customExercise.set('');
  }

  private insertExercise(
    name: string,
    muscleGroup: string
  ): void {

    this.error.set('');

    const exists = this.exercises().some(
      item =>
        item.name.toLowerCase() === name.toLowerCase()
    );

    if (exists) {

      this.error.set('Exercise already added.');
      return;
    }

    const previous = this.getPreviousExercise(name);

    const previousSets = previous?.sets.filter(
      set => this.isCompleted(set) && this.validSet(set)
    ) ?? [];

    const sets: WorkoutSet[] = previousSets.length

      ? previousSets.map(set => ({
          weight: set.weight,
          reps: set.reps,
          completed: false
        }))

      : [
          {
            weight: 0,
            reps: 10,
            completed: false
          }
        ];

    this.exercises.update(items => [
      ...items,
      {
        name,
        muscleGroup,
        sets
      }
    ]);
  }

  removeExercise(index: number): void {

    this.exercises.update(items =>
      items.filter((_, i) => i !== index)
    );
  }

  addSet(exerciseIndex: number): void {

    this.exercises.update(items =>
      items.map((exercise, index) => {

        if (index !== exerciseIndex) {
          return exercise;
        }

        const last =
          exercise.sets[exercise.sets.length - 1];

        return {
          ...exercise,

          sets: [
            ...exercise.sets,
            {
              weight: last?.weight ?? 0,
              reps: last?.reps ?? 10,
              completed: false
            }
          ]
        };
      })
    );
  }

  removeSet(
    exerciseIndex: number,
    setIndex: number
  ): void {

    this.exercises.update(items =>
      items.map((exercise, index) => {

        if (index !== exerciseIndex ||
            exercise.sets.length <= 1) {
          return exercise;
        }

        return {
          ...exercise,

          sets: exercise.sets.filter(
            (_, i) => i !== setIndex
          )
        };
      })
    );
  }

  updateSet(
    exerciseIndex: number,
    setIndex: number,
    field: 'weight' | 'reps',
    value: number | null
  ): void {

    this.exercises.update(items =>
      items.map((exercise, index) => {

        if (index !== exerciseIndex) {
          return exercise;
        }

        return {
          ...exercise,

          sets: exercise.sets.map((set, i) =>

            i === setIndex

              ? {
                  ...set,
                  [field]: value ?? 0,
                  completed: false
                }

              : set
          )
        };
      })
    );
  }

  toggleSet(
    exerciseIndex: number,
    setIndex: number,
    completed: boolean
  ): void {

    const set =
      this.exercises()[exerciseIndex]?.sets[setIndex];

    if (!set) return;

    if (completed && !this.validSet(set)) {

      this.error.set(
        'Enter valid weight and repetitions.'
      );

      return;
    }

    this.error.set('');

    this.exercises.update(items =>
      items.map((exercise, index) =>

        index === exerciseIndex

          ? {
              ...exercise,

              sets: exercise.sets.map((item, i) =>

                i === setIndex
                  ? { ...item, completed }
                  : item
              )
            }

          : exercise
      )
    );

    if (completed && this.autoRest() && !this.editingId()) {

      this.startRestTimer();
    }
  }

  // Previous workout comparison

  getPreviousExercise(
    name: string
  ): WorkoutExercise | null {

    const normalizedName = name.trim().toLowerCase();

    for (const workout of this.workouts()) {

      // Exclude current edited workout and future dates

      if (workout.id === this.editingId() ||
          workout.date > this.workoutDate()) {
        continue;
      }

      const exercise = workout.exercises.find(
        item =>
          item.name.trim().toLowerCase() === normalizedName
      );

      if (exercise?.sets.some(
        set => this.isCompleted(set) && this.validSet(set)
      )) {
        return exercise;
      }
    }

    return null;
  }

  // Progressive overload

  getSuggestion(
    exercise: WorkoutExercise
  ): WorkoutSuggestion | null {

    const previous =
      this.getPreviousExercise(exercise.name);

    if (!previous) return null;

    const sets = previous.sets.filter(
      set => this.isCompleted(set) && this.validSet(set)
    );

    if (!sets.length) return null;

    const weights = sets.map(set => set.weight);

    const maxWeight = Math.max(...weights);

    const sameWeight = weights.every(
      weight => weight === maxWeight
    );

    const allSetsReached12 = sets.every(
      set => set.reps >= 12
    );

    // Bodyweight exercise

    if (maxWeight === 0) {

      return {
        weight: 0,
        reps: Math.min(
          500,
          Math.min(...sets.map(set => set.reps)) + 1
        ),
        message:
          'Try one additional rep with controlled form.'
      };
    }

    // Double progression

    if (
      sets.length >= 2 &&
      sameWeight &&
      allSetsReached12
    ) {

      const nextWeight =
        Math.round(maxWeight * 1.025 * 100) / 100;

      return {
        weight: nextWeight,
        reps: 8,
        message:
          'Consider a small weight increase if all sets ' +
          'were comfortable and your form was good.'
      };
    }

    const topSets = sets.filter(
      set => set.weight === maxWeight
    );

    const lowestReps = Math.min(
      ...topSets.map(set => set.reps)
    );

    return {
      weight: maxWeight,
      reps: Math.min(12, Math.max(1, lowestReps + 1)),
      message:
        'Maintain the weight and gradually improve reps.'
    };
  }

  // Personal records

  personalRecords = computed<PersonalRecord[]>(() => {

    const records = new Map<string, PersonalRecord>();

    for (const workout of this.workouts()) {

      for (const exercise of workout.exercises) {

        const key =
          exercise.name.trim().toLowerCase();

        const completed = exercise.sets.filter(
          set => this.isCompleted(set)
            && this.validSet(set)
        );

        if (!completed.length) continue;

        const record = records.get(key) ?? {

          exercise: exercise.name,
          muscleGroup: exercise.muscleGroup,

          maxWeight: 0,
          maxReps: 0,
          estimatedOneRepMax: 0
        };

        for (const set of completed) {

          record.maxWeight = Math.max(
            record.maxWeight,
            set.weight
          );

          record.maxReps = Math.max(
            record.maxReps,
            set.reps
          );

          // Epley estimate for 1–10 repetitions

          if (set.weight > 0 && set.reps <= 10) {

            const estimate = set.reps === 1

              ? set.weight

              : set.weight * (1 + set.reps / 30);

            record.estimatedOneRepMax = Math.max(
              record.estimatedOneRepMax,
              estimate
            );
          }
        }

        records.set(key, record);
      }
    }

    return [...records.values()].sort(
      (a, b) => a.exercise.localeCompare(b.exercise)
    );
  });

  // Analytics

  filteredWorkouts = computed(() => {

    const period = this.analyticsPeriod();

    if (period === 0) {
      return this.workouts();
    }

    const start = new Date();

    start.setDate(
      start.getDate() - (period - 1)
    );

    const startDate = this.localDate(start);

    return this.workouts().filter(
      workout =>
        workout.date >= startDate &&
        workout.date <= this.localDate()
    );
  });

  periodVolume = computed(() =>
    this.filteredWorkouts().reduce(
      (total, workout) =>
        total + this.getWorkoutVolume(workout),
      0
    )
  );

  muscleStatistics = computed(() => {

    const stats = new Map<
      string,
      { muscle: string; volume: number; sets: number }
    >();

    for (const workout of this.filteredWorkouts()) {

      for (const exercise of workout.exercises) {

        const muscle = exercise.muscleGroup;

        const item = stats.get(muscle) ?? {
          muscle,
          volume: 0,
          sets: 0
        };

        item.volume += this.exerciseVolume(exercise);

        item.sets += exercise.sets.filter(
          set => this.isCompleted(set)
            && this.validSet(set)
        ).length;

        stats.set(muscle, item);
      }
    }

    return [...stats.values()].sort(
      (a, b) => b.volume - a.volume
    );
  });

  dailyVolume = computed(() => {

    const data = new Map<string, number>();

    const period = this.analyticsPeriod();

    // Include rest days in 7/30-day charts

    if (period > 0) {

      for (let i = period - 1; i >= 0; i--) {

        const date = new Date();

        date.setDate(date.getDate() - i);

        data.set(this.localDate(date), 0);
      }
    }

    for (const workout of this.filteredWorkouts()) {

      data.set(
        workout.date,
        (data.get(workout.date) ?? 0) +
          this.getWorkoutVolume(workout)
      );
    }

    return [...data.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, volume]) => ({
        date,
        volume
      }));
  });

  changeAnalyticsPeriod(period: number): void {

    this.analyticsPeriod.set(period);
    this.renderCharts();
  }

  // Load Firebase data

  async ngOnInit(): Promise<void> {

    if (!this.isBrowser) {

      this.loading.set(false);
      return;
    }

    await this.loadWorkouts();
  }

  ngAfterViewInit(): void {

    this.viewReady = true;
    this.renderCharts();
  }

  async loadWorkouts(): Promise<void> {

    this.loading.set(true);
    this.error.set('');

    try {

      const workouts =
        await this.workoutService.getWorkouts();

      if (this.destroyed) return;

      this.workouts.set(workouts);
      this.renderCharts();

    } catch (error) {

      console.error(error);
      this.error.set('Unable to load workouts.');

    } finally {

      this.loading.set(false);
    }
  }

  // Form validation

  validWorkout = computed(() => {

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(this.workoutDate()) ||
      this.workoutDate() > this.today ||
      this.completedSets() === 0
    ) {
      return false;
    }

    return this.exercises().every(exercise =>
      exercise.sets
        .filter(set => this.isCompleted(set))
        .every(set => this.validSet(set))
    );
  });

  // Save workout

  async saveWorkout(): Promise<void> {

    if (
      !this.validWorkout() ||
      this.saving() ||
      this.loading() ||
      this.deletingId()
    ) {
      return;
    }

    if (
      this.completedSets() < this.totalSets() &&
      this.isBrowser &&
      !window.confirm(
        'Incomplete sets will not be saved. Continue?'
      )
    ) {
      return;
    }

    this.pauseWorkout();

    this.saving.set(true);
    this.error.set('');
    this.message.set('');

    const editingId = this.editingId();

    const completedExercises =
      this.exercises().map(exercise => ({

        ...exercise,

        sets: exercise.sets
          .filter(set =>
            this.isCompleted(set) &&
            this.validSet(set)
          )
          .map(set => ({
            ...set,
            completed: true
          }))

      })).filter(exercise => exercise.sets.length > 0);

    const workout: Workout = {

      title: this.workoutTitle().trim() || 'Workout',

      date: this.workoutDate(),

      durationMinutes:
        Math.round(this.workoutSeconds() / 60),

      durationSeconds: this.workoutSeconds(),

      exercises: completedExercises,

      notes: this.notes().trim()
    };

    try {

      if (editingId) {

        await this.workoutService.updateWorkout(
          editingId,
          workout
        );

      } else {

        await this.workoutService.saveWorkout(workout);
      }

      this.resetForm();

      await this.loadWorkouts();

      this.message.set(
        editingId
          ? 'Workout updated successfully!'
          : 'Workout saved successfully!'
      );

    } catch (error) {

      console.error(error);
      this.error.set('Unable to save workout.');

    } finally {

      this.saving.set(false);
    }
  }

  // Edit workout

  editWorkout(workout: Workout): void {

    if (
      !workout.id ||
      this.saving() ||
      this.deletingId()
    ) {
      return;
    }

    if (
      this.exercises().length &&
      this.isBrowser &&
      !window.confirm(
        'Replace the current unsaved workout?'
      )
    ) {
      return;
    }

    this.resetForm();

    this.editingId.set(workout.id);

    this.workoutTitle.set(
      workout.title ?? 'Workout'
    );

    this.workoutDate.set(workout.date);
    this.notes.set(workout.notes ?? '');

    this.workoutSeconds.set(
      workout.durationSeconds ??
      workout.durationMinutes * 60
    );

    this.accumulatedSeconds =
      this.workoutSeconds();

    this.exercises.set(
      workout.exercises.map(exercise => ({

        ...exercise,

        sets: exercise.sets.map(set => ({
          ...set,
          completed: set.completed ?? true
        }))

      }))
    );

    if (this.isBrowser) {

      document.getElementById('workout-form')
        ?.scrollIntoView({
          behavior: 'smooth'
        });
    }
  }

  // Delete workout

  async removeWorkout(
    workout: Workout
  ): Promise<void> {

    if (
      !workout.id ||
      this.saving() ||
      this.deletingId()
    ) {
      return;
    }

    if (
      !this.isBrowser ||
      !window.confirm('Delete this workout permanently?')
    ) {
      return;
    }

    this.deletingId.set(workout.id);

    this.message.set('');
    this.error.set('');

    try {

      await this.workoutService.deleteWorkout(
        workout.id
      );

      this.workouts.update(items =>
        items.filter(item => item.id !== workout.id)
      );

      if (this.editingId() === workout.id) {
        this.resetForm();
      }

      this.renderCharts();

      this.message.set('Workout deleted.');

    } catch (error) {

      console.error(error);
      this.error.set('Unable to delete workout.');

    } finally {

      this.deletingId.set(null);
    }
  }

  toggleHistory(id: string | undefined): void {

    if (!id) return;

    this.expandedWorkout.set(
      this.expandedWorkout() === id
        ? null
        : id
    );
  }

  resetForm(): void {

    this.resetStopwatch();
    this.resetRestTimer();

    this.editingId.set(null);

    this.workoutTitle.set('');
    this.workoutDate.set(this.localDate());

    this.exercises.set([]);
    this.notes.set('');

    this.selectedExercise.set('');
    this.customExercise.set('');

    this.message.set('');
    this.error.set('');
  }

  cancelWorkout(): void {

    if (
      this.exercises().length &&
      this.isBrowser &&
      !window.confirm('Discard unsaved workout changes?')
    ) {
      return;
    }

    this.resetForm();
  }

  // Chart.js analytics

  private renderCharts(): void {

    if (
      !this.isBrowser ||
      !this.viewReady ||
      this.destroyed
    ) {
      return;
    }

    this.volumeChart?.destroy();
    this.muscleChart?.destroy();

    this.volumeChart = null;
    this.muscleChart = null;

    const daily = this.dailyVolume();
    const muscles = this.muscleStatistics();

    if (this.volumeCanvas && daily.length) {

      this.volumeChart = new Chart(
        this.volumeCanvas.nativeElement,
        {
          type: 'line',

          data: {

            labels: daily.map(item => item.date),

            datasets: [{
              label: 'Training Volume (kg)',

              data: daily.map(item => item.volume),

              borderColor: '#16a34a',
              backgroundColor: 'rgba(22,163,74,0.12)',

              fill: true,
              tension: 0.25,
              borderWidth: 3,

              pointRadius: 3,
              pointHoverRadius: 6
            }]
          },

          options: {

            responsive: true,
            maintainAspectRatio: false,

            plugins: {
              legend: { display: false }
            },

            scales: {

              x: {
                grid: { display: false },

                ticks: {
                  maxTicksLimit: 7,
                  color: '#64748b'
                }
              },

              y: {
                beginAtZero: true,

                ticks: {
                  color: '#64748b',

                  callback: value => `${value} kg`
                }
              }
            }
          }
        }
      );
    }

    if (this.muscleCanvas && muscles.length) {

      this.muscleChart = new Chart(
        this.muscleCanvas.nativeElement,
        {
          type: 'bar',

          data: {

            labels: muscles.map(item => item.muscle),

            datasets: [{
              label: 'Completed Sets',

              data: muscles.map(item => item.sets),

              backgroundColor: '#16a34a',
              borderRadius: 6
            }]
          },

          options: {

            responsive: true,
            maintainAspectRatio: false,

            indexAxis: 'y',

            plugins: {
              legend: { display: false }
            },

            scales: {

              x: {
                beginAtZero: true,
                ticks: { precision: 0 }
              },

              y: {
                grid: { display: false }
              }
            }
          }
        }
      );
    }
  }

  // Cleanup timers and charts

  ngOnDestroy(): void {

    this.destroyed = true;

    this.pauseWorkout();
    this.stopRestInterval();

    this.volumeChart?.destroy();
    this.muscleChart?.destroy();
  }
}
