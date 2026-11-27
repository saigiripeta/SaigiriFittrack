
// export interface WorkoutSet {
//   reps: number;
//   weight: number;
// }

// export interface WorkoutExercise {
//   name: string;
//   muscleGroup: string;
//   sets: WorkoutSet[];
// }

// export interface Workout {
//   id?: string;
//   date: string;
//   durationMinutes: number;
//   exercises: WorkoutExercise[];
//   createdAt?: unknown;
// }



export interface WorkoutSet {
  reps: number;
  weight: number;

  // Optional for backward compatibility
  completed?: boolean;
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

  // New optional fields
  title?: string;
  notes?: string;
  durationSeconds?: number;

  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ExerciseDefinition {
  name: string;
  muscleGroup: string;
}

export interface PersonalRecord {
  exercise: string;
  muscleGroup: string;
  maxWeight: number;
  maxReps: number;
  estimatedOneRepMax: number;
}

export interface WorkoutSuggestion {
  weight: number;
  reps: number;
  message: string;
}
