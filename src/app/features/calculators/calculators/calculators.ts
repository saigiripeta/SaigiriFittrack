// import { Component, computed, signal,inject,OnInit } from '@angular/core';
// import { DecimalPipe } from '@angular/common';
// import { FormsModule } from '@angular/forms';

// import {
//   FitnessProfileService,
//   FitnessProfile
// } from '../../../core/services/fitness-profile.service';

// type Sex = 'male' | 'female';
// type Goal = 'cut' | 'maintain' | 'bulk';

// @Component({
//   selector: 'app-calculators',
//   standalone: true,
//   imports: [FormsModule, DecimalPipe],
//   templateUrl: './calculators.html',
//   styleUrl: './calculators.scss'
// })
// export class Calculators {
//   age = signal(24);
//   sex = signal<Sex>('male');
//   height = signal(167);
//   weight = signal(66);
//   waist = signal(80);
//   activity = signal(1.55);
//   goal = signal<Goal>('maintain');

//   valid = computed(() =>
//     Number.isFinite(this.age()) &&
//     Number.isFinite(this.height()) &&
//     Number.isFinite(this.weight()) &&
//     Number.isFinite(this.waist()) &&
//     this.age() >= 18 && this.age() <= 100 &&
//     this.height() >= 100 && this.height() <= 250 &&
//     this.weight() >= 25 && this.weight() <= 350 &&
//     this.waist() >= 40 && this.waist() <= 250
//   );

//   // 1. Body Mass Index
//   bmi = computed(() => {
//     if (!this.valid()) return 0;
//     return this.weight() / Math.pow(this.height() / 100, 2);
//   });

//   bmiCategory = computed(() => {
//     const value = this.bmi();
//     if (!this.valid()) return 'Invalid input';
//     if (value < 18.5) return 'Underweight';
//     if (value < 25) return 'Healthy BMI range';
//     if (value < 30) return 'Overweight';
//     return 'Obesity range';
//   });

//   // 2. Healthy BMI-based weight range
//   idealMin = computed(() =>
//     this.valid() ? 18.5 * Math.pow(this.height() / 100, 2) : 0
//   );

//   idealMax = computed(() =>
//     this.valid() ? 24.9 * Math.pow(this.height() / 100, 2) : 0
//   );

//   // 3. Basal Metabolic Rate - Mifflin-St Jeor
//   bmr = computed(() => {
//     if (!this.valid()) return 0;
//     return 10 * this.weight()
//       + 6.25 * this.height()
//       - 5 * this.age()
//       + (this.sex() === 'male' ? 5 : -161);
//   });

//   // 4. Total Daily Energy Expenditure
//   tdee = computed(() => this.bmr() * this.activity());

//   // 5. Goal-based calorie target
//   calorieTarget = computed(() => {
//     if (!this.valid()) return 0;
//     const adjustment = {
//       cut: -300,
//       maintain: 0,
//       bulk: 250
//     };
//     return Math.max(0, this.tdee() + adjustment[this.goal()]);
//   });

//   // 6. Protein target for resistance training
//   proteinMin = computed(() =>
//     this.valid() ? this.weight() * 1.6 : 0
//   );

//   proteinMax = computed(() =>
//     this.valid() ? this.weight() * 2.2 : 0
//   );

//   // 7. Body fat % - Deurenberg adult BMI estimate
//   bodyFat = computed(() => {
//     if (!this.valid()) return 0;
//     const sexCode = this.sex() === 'male' ? 1 : 0;
//     return Math.max(
//       0,
//       Math.min(100,
//         1.2 * this.bmi() +
//         0.23 * this.age() -
//         10.8 * sexCode - 5.4
//       )
//     );
//   });

//   // 8. Estimated lean body mass
//   leanBodyMass = computed(() =>
//     this.valid()
//       ? this.weight() * (1 - this.bodyFat() / 100)
//       : 0
//   );

//   // 9. Estimated fat mass
//   fatMass = computed(() =>
//     this.valid() ? this.weight() * this.bodyFat() / 100 : 0
//   );

//   // 10. Waist-to-height ratio
//   waistHeightRatio = computed(() =>
//     this.valid() ? this.waist() / this.height() : 0
//   );

//   waistCategory = computed(() => {
//     if (!this.valid()) return 'Invalid input';
//     const ratio = this.waistHeightRatio();
//     if (ratio < 0.4) return 'Below usual reference range';
//     if (ratio < 0.5) return 'Lower central adiposity';
//     if (ratio < 0.6) return 'Increased central adiposity';
//     return 'High central adiposity';
//   });

//   // 11. Approximate daily water intake
//   waterMin = computed(() =>
//     this.valid() ? this.weight() * 30 / 1000 : 0
//   );

//   waterMax = computed(() =>
//     this.valid() ? this.weight() * 35 / 1000 : 0
//   );

//   // Form updates
//   setAge(value: number) { this.age.set(value); }
//   setSex(value: Sex) { this.sex.set(value); }
//   setHeight(value: number) { this.height.set(value); }
//   setWeight(value: number) { this.weight.set(value); }
//   setWaist(value: number) { this.waist.set(value); }
//   setActivity(value: number) { this.activity.set(value); }
//   setGoal(value: Goal) { this.goal.set(value); }

//   reset() {
//     this.age.set(24);
//     this.sex.set('male');
//     this.height.set(167);
//     this.weight.set(66);
//     this.waist.set(80);
//     this.activity.set(1.55);
//     this.goal.set('maintain');
//   }



// private profileService = inject(FitnessProfileService);

// saving = signal(false);
// loadingProfile = signal(true);
// saveMessage = signal('');

// async ngOnInit() {
//   try {
//     const profile = await this.profileService.loadProfile();

//     if (profile) {
//       this.age.set(profile.age);
//       this.sex.set(profile.sex);
//       this.height.set(profile.height);
//       this.weight.set(profile.weight);
//       this.waist.set(profile.waist);
//       this.activity.set(profile.activity);
//       this.goal.set(profile.goal);
//     }
//   } catch (error) {
//     console.error('Profile loading failed:', error);
//     this.saveMessage.set('Could not load your saved profile.');
//   } finally {
//     this.loadingProfile.set(false);
//   }
// }

// async saveToFirebase() {
//   if (!this.valid() || this.saving()) return;

//   this.saving.set(true);
//   this.saveMessage.set('');

//   const profile: FitnessProfile = {
//     age: this.age(),
//     sex: this.sex(),
//     height: this.height(),
//     weight: this.weight(),
//     waist: this.waist(),
//     activity: this.activity(),
//     goal: this.goal()
//   };

//   try {
//     await this.profileService.saveProfile(profile);
//     this.saveMessage.set('Profile saved successfully!');
//   } catch (error) {
//     console.error('Profile saving failed:', error);
//     this.saveMessage.set('Unable to save. Please try again.');
//   } finally {
//     this.saving.set(false);
//   }
// }

// }







import {
  Component,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { DecimalPipe, TitleCasePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

// import {
//   FitnessProfileService,
//   FitnessProfile
// } from '../../core/services/fitness-profile.service';


import {
  FitnessProfileService,
  FitnessProfile
} from '../../../core/services/fitness-profile.service';

@Component({
  selector: 'app-calculators',
  standalone: true,
  imports: [FormsModule, DecimalPipe,TitleCasePipe, CommonModule],
  templateUrl: './calculators.html',
  styleUrl: './calculators.scss'
})
export class Calculators implements OnInit {

  private profileService = inject(FitnessProfileService);

  // Empty initially: no fake user measurements
  age = signal<number | null>(null);
  sex = signal<'male' | 'female'>('male');
  height = signal<number | null>(null);
  weight = signal<number | null>(null);
  waist = signal<number | null>(null);

  activity = signal<number>(1.2);
  goal = signal<'cut' | 'maintain' | 'bulk'>('maintain');

  loading = signal(true);
  saving = signal(false);
  message = signal('');
  error = signal('');

  readonly activityLevels = [
    { value: 1.2, label: 'Sedentary (little exercise)' },
    { value: 1.375, label: 'Lightly active (1–3 days/week)' },
    { value: 1.55, label: 'Moderately active (3–5 days/week)' },
    { value: 1.725, label: 'Very active (6–7 days/week)' },
    { value: 1.9, label: 'Extremely active (intense daily training)' }
  ];

  readonly goals = [
    { value: 'cut', label: 'Fat Loss' },
    { value: 'maintain', label: 'Maintenance' },
    { value: 'bulk', label: 'Muscle Gain' }
  ];

  // Input setters
  setAge(value: number | null) {
    this.age.set(this.parseNumber(value));
  }

  setHeight(value: number | null) {
    this.height.set(this.parseNumber(value));
  }

  setWeight(value: number | null) {
    this.weight.set(this.parseNumber(value));
  }

  setWaist(value: number | null) {
    this.waist.set(this.parseNumber(value));
  }

  private parseNumber(value: unknown): number | null {
    if (value === null || value === undefined || value === '') {
      return null;
    }

    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }

  // Validity checks
  valid = computed(() => {
    const age = this.age();
    const height = this.height();
    const weight = this.weight();

    return (
      age !== null &&
      Number.isInteger(age) &&
      age >= 18 && age <= 100 &&
      height !== null &&
      height >= 100 && height <= 250 &&
      weight !== null &&
      weight >= 25 && weight <= 350
    );
  });

  waistValid = computed(() => {
    const waist = this.waist();
    return waist !== null && waist >= 40 && waist <= 250;
  });

  // 1. Body Mass Index
  bmi = computed<number | null>(() => {
    if (!this.valid()) return null;

    const heightM = this.height()! / 100;
    return this.weight()! / (heightM * heightM);
  });

  bmiCategory = computed(() => {
    const bmi = this.bmi();

    if (bmi === null) return 'Enter your measurements';
    if (bmi < 18.5) return 'Underweight';
    if (bmi < 25) return 'Healthy BMI';
    if (bmi < 30) return 'Overweight';
    return 'Obesity range';
  });

  // 2. BMI-based healthy weight range
  healthyWeight = computed(() => {
    if (!this.valid()) return null;

    const heightM = this.height()! / 100;
    const heightSquared = heightM * heightM;

    return {
      min: 18.5 * heightSquared,
      max: 24.9 * heightSquared
    };
  });

  // 3. Basal Metabolic Rate (Mifflin-St Jeor)
  bmr = computed<number | null>(() => {
    if (!this.valid()) return null;

    const base =
      10 * this.weight()! +
      6.25 * this.height()! -
      5 * this.age()!;

    return base + (this.sex() === 'male' ? 5 : -161);
  });

  // 4. Total Daily Energy Expenditure
  tdee = computed<number | null>(() => {
    const bmr = this.bmr();
    return bmr === null ? null : bmr * this.activity();
  });

  // 5. Daily calorie target
  calorieGoal = computed<number | null>(() => {
    const tdee = this.tdee();
    if (tdee === null) return null;

    switch (this.goal()) {
      case 'cut':
        return tdee - 300;
      case 'bulk':
        return tdee + 250;
      default:
        return tdee;
    }
  });

  // 6. Protein range for resistance training
  protein = computed(() => {
    if (!this.valid()) return null;

    return {
      min: this.weight()! * 1.6,
      max: this.weight()! * 2.2
    };
  });

  // 7. Estimated body fat using BMI-based formula
  bodyFat = computed<number | null>(() => {
    const bmi = this.bmi();
    if (bmi === null) return null;

    const estimate =
      1.2 * bmi +
      0.23 * this.age()! -
      10.8 * (this.sex() === 'male' ? 1 : 0) -
      5.4;

    return Math.min(100, Math.max(0, estimate));
  });

  // 8. Estimated lean body mass
  leanMass = computed<number | null>(() => {
    const fat = this.bodyFat();
    if (fat === null) return null;

    return this.weight()! * (1 - fat / 100);
  });

  // 9. Estimated fat mass
  fatMass = computed<number | null>(() => {
    const fat = this.bodyFat();
    if (fat === null) return null;

    return this.weight()! * fat / 100;
  });

  // 10. Waist-to-height ratio
  waistHeightRatio = computed<number | null>(() => {
    if (!this.valid() || !this.waistValid()) return null;
    return this.waist()! / this.height()!;
  });

  waistCategory = computed(() => {
    const ratio = this.waistHeightRatio();

    if (ratio === null) return 'Enter a valid waist measurement';
    if (ratio < 0.4) return 'Below usual reference range';
    if (ratio < 0.5) return 'Lower central adiposity';
    if (ratio < 0.6) return 'Increased central adiposity';
    return 'High central adiposity';
  });

  // 11. Rough daily drinking-water estimate
  water = computed(() => {
    if (!this.valid()) return null;

    return {
      min: this.weight()! * 30 / 1000,
      max: this.weight()! * 35 / 1000
    };
  });

  async ngOnInit(): Promise<void> {
    await this.loadProfile();
  }

  async loadProfile(): Promise<void> {
    this.loading.set(true);
    this.error.set('');

    try {
      const profile = await this.profileService.loadProfile();

      if (profile) {
        this.age.set(profile.age);
        this.sex.set(profile.sex);
        this.height.set(profile.height);
        this.weight.set(profile.weight);
        this.waist.set(profile.waist);
        this.activity.set(profile.activity);
        this.goal.set(profile.goal);
      }
    } catch (error) {
      console.error('Failed to load profile:', error);
      this.error.set('Could not load your saved measurements.');
    } finally {
      this.loading.set(false);
    }
  }

  async saveProfile(): Promise<void> {
    if (!this.valid() || !this.waistValid() ||
        this.saving() || this.loading()) return;

    this.saving.set(true);
    this.message.set('');
    this.error.set('');

    const profile: FitnessProfile = {
      age: this.age()!,
      sex: this.sex(),
      height: this.height()!,
      weight: this.weight()!,
      waist: this.waist()!,
      activity: this.activity(),
      goal: this.goal()
    };

    try {
      await this.profileService.saveProfile(profile);
      this.message.set('Your measurements were saved successfully.');
    } catch (error) {
      console.error('Failed to save profile:', error);
      this.error.set('Failed to save measurements. Please try again.');
    } finally {
      this.saving.set(false);
    }
  }

  reset() {
    this.age.set(null);
    this.sex.set('male');
    this.height.set(null);
    this.weight.set(null);
    this.waist.set(null);
    this.activity.set(1.2);
    this.goal.set('maintain');
    this.message.set('');
    this.error.set('');
  }
}
