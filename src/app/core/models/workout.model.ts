
export interface WorkoutSet {
  reps: number;
  weight: number;
}

export interface WorkoutExercise {
  name: string;
  muscleGroup: string;
  sets: WorkoutSet[];
}

export interface Workout {
  id?: string;
  date: string;
  durationMinutes: number;
  exercises: WorkoutExercise[];
  createdAt?: unknown;
}
