// import { Component } from '@angular/core';

// @Component({
//   selector: 'app-progress',
//   imports: [],
//   templateUrl: './progress.html',
//   styleUrl: './progress.scss',
// })
// export class Progress {}



import {
  Component,
  inject,
  signal,
  computed,
  effect,
  OnInit,
  AfterViewInit,
  OnDestroy,
  ViewChild,
  ElementRef,
  PLATFORM_ID,
  untracked
} from '@angular/core';

import {
  CommonModule,
  isPlatformBrowser
} from '@angular/common';

import { FormsModule } from '@angular/forms';

import Chart from 'chart.js/auto';



// import {ProgressService} from "../../app/core/services/progress.service";

import {
  FitnessProfileService
} from '../../../core/services/fitness-profile.service';

import {
  ThemeService
} from '../../../core/services/theme.service';

import {
  BodyMeasurement,
  ProgressMetric,
  ProgressPeriod
} from '../../../core/models/progress.model';
import { ProgressService } from '../../../core/services/progress.service';

@Component({
  selector: 'app-progress',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './progress.html',
  styleUrl: './progress.scss'
})
export class Progress implements
  OnInit,
  AfterViewInit,
  OnDestroy {

  private progressService =
    inject(ProgressService);

  private profileService =
    inject(FitnessProfileService);

  readonly themeService =
    inject(ThemeService);

  private platformId = inject(PLATFORM_ID);

  private isBrowser =
    isPlatformBrowser(this.platformId);

  @ViewChild('progressChart')
  progressChart!: ElementRef<HTMLCanvasElement>;

  private chart: Chart | null = null;

  private viewReady = signal(false);

  // STATE

  records = signal<BodyMeasurement[]>([]);

  readonly profile =
    this.profileService.profile;

  loading = signal(true);

  saving = signal(false);

  savingGoal = signal(false);

  deletingId = signal<string | null>(null);

  editingId = signal<string | null>(null);

  message = signal('');

  error = signal('');

  // FORM INPUTS

  date = signal(this.today());

  weight = signal<number | null>(null);

  height = signal<number | null>(null);

  chest = signal<number | null>(null);

  waist = signal<number | null>(null);

  hips = signal<number | null>(null);

  shoulders = signal<number | null>(null);

  biceps = signal<number | null>(null);

  thigh = signal<number | null>(null);

  notes = signal('');

  formDirty = signal(false);

  // GOAL

  targetWeight = signal<number | null>(null);

  savedTargetWeight =
    signal<number | null>(null);

  // CHART FILTERS

  period = signal<ProgressPeriod>('month');

  metric = signal<ProgressMetric>('weight');

  periods: {
    value: ProgressPeriod;
    label: string;
  }[] = [

    { value: 'week', label: 'Week' },

    { value: 'month', label: 'Month' },

    { value: 'year', label: 'Year' },

    { value: 'all', label: 'All Time' }

  ];

  metrics: {
    value: ProgressMetric;
    label: string;
    unit: string;
  }[] = [

    {
      value: 'weight',
      label: 'Body Weight',
      unit: 'kg'
    },

    {
      value: 'bmi',
      label: 'BMI',
      unit: ''
    },

    {
      value: 'bodyFat',
      label: 'Estimated Body Fat',
      unit: '%'
    },

    {
      value: 'chest',
      label: 'Chest',
      unit: 'cm'
    },

    {
      value: 'waist',
      label: 'Waist',
      unit: 'cm'
    },

    {
      value: 'hips',
      label: 'Hips',
      unit: 'cm'
    },

    {
      value: 'shoulders',
      label: 'Shoulders',
      unit: 'cm'
    },

    {
      value: 'biceps',
      label: 'Biceps',
      unit: 'cm'
    },

    {
      value: 'thigh',
      label: 'Thigh',
      unit: 'cm'
    }

  ];

  measurementFields = [

    { key: 'chest', label: 'Chest' },

    { key: 'waist', label: 'Waist' },

    { key: 'hips', label: 'Hips' },

    { key: 'shoulders', label: 'Shoulders' },

    { key: 'biceps', label: 'Biceps' },

    { key: 'thigh', label: 'Thigh' }

  ] as const;

  // COMPUTED VALUES

  sortedRecords = computed(() =>

    [...this.records()].sort(
      (a, b) => a.date.localeCompare(b.date)
    )

  );

  history = computed(() =>

    [...this.sortedRecords()].reverse()

  );

  latest = computed(() =>

    this.sortedRecords().at(-1) ?? null

  );

  firstRecord = computed(() =>

    this.sortedRecords()[0] ?? null

  );

  currentWeight = computed(() =>

    this.profile()?.weight ??
    this.latest()?.weight ??
    null

  );

  currentBMI = computed(() =>

    this.profileService.bmi() ??
    this.latest()?.bmi ??
    null

  );

  weightChange = computed(() => {

    const first = this.firstRecord();

    const latest = this.latest();

    if (!first || !latest) return null;

    return latest.weight - first.weight;

  });

  goalProgress = computed(() => {

    const start = this.firstRecord()?.weight;

    const current = this.currentWeight();

    const target = this.savedTargetWeight();

    if (
      start === undefined ||
      current === null ||
      target === null
    ) return 0;

    const total = target - start;

    if (total === 0) {

      return current === target ? 100 : 0;

    }

    const progress =
      ((current - start) / total) * 100;

    return Math.min(
      100,
      Math.max(0, progress)
    );

  });

  remainingWeight = computed(() => {

    const current = this.currentWeight();

    const target = this.savedTargetWeight();

    if (current === null || target === null) {

      return null;

    }

    return Math.abs(current - target);

  });

  goalReached = computed(() => {

    const target = this.savedTargetWeight();

    const current = this.currentWeight();

    const start = this.firstRecord()?.weight;

    if (
      target === null ||
      current === null ||
      start === undefined
    ) return false;

    return target < start

      ? current <= target

      : current >= target;

  });

  bmi = computed(() => {

    const weight = this.weight();

    const height = this.height();

    if (
      weight === null ||
      height === null ||
      weight < 25 ||
      weight > 350 ||
      height < 100 ||
      height > 250
    ) return null;

    return weight / Math.pow(height / 100, 2);

  });

  bodyFat = computed(() => {

    const bmi = this.bmi();

    const profile = this.profile();

    if (
      bmi === null ||
      !profile ||
      profile.age < 18
    ) return null;

    const sex = profile.sex === 'male' ? 1 : 0;

    const result =

      1.2 * bmi +

      0.23 * profile.age -

      10.8 * sex -

      5.4;

    return Math.min(
      100,
      Math.max(0, result)
    );

  });

  bmiCategory = computed(() => {

    const bmi = this.bmi();

    if (bmi === null) return 'Not available';

    if (bmi < 18.5) return 'Underweight';

    if (bmi < 25) return 'Healthy range';

    if (bmi < 30) return 'Overweight';

    return 'Obesity range';

  });

  validMeasurement = computed(() => {

    const weight = this.weight();

    const height = this.height();

    const measurements = [

      this.chest(),

      this.waist(),

      this.hips(),

      this.shoulders(),

      this.biceps(),

      this.thigh()

    ];

    return (

      !!this.date() &&

      this.date() <= this.today() &&

      weight !== null &&

      Number.isFinite(weight) &&

      weight >= 25 &&

      weight <= 350 &&

      height !== null &&

      Number.isFinite(height) &&

      height >= 100 &&

      height <= 250 &&

      measurements.every(value =>

        value === null ||

        (
          Number.isFinite(value) &&
          value > 0 &&
          value <= 300
        )

      )

    );

  });

  validGoal = computed(() => {

    const target = this.targetWeight();

    return target !== null &&

      Number.isFinite(target) &&

      target >= 25 &&

      target <= 350;

  });

  filteredRecords = computed(() => {

    const records = this.sortedRecords();

    const period = this.period();

    if (period === 'all') return records;

    const start = new Date();

    if (period === 'week') {

      start.setDate(start.getDate() - 6);

    } else if (period === 'month') {

      start.setDate(start.getDate() - 29);

    } else {

      start.setDate(start.getDate() - 364);

    }

    const startDate = this.formatDate(start);

    return records.filter(record =>

      record.date >= startDate &&

      record.date <= this.today()

    );

  });

  chartRecords = computed(() => {

    const metric = this.metric();

    return this.filteredRecords().filter(record =>

      typeof record[metric] === 'number' &&

      Number.isFinite(record[metric])

    );

  });

  // CONSTRUCTOR

  constructor() {

    // Synchronize the form with shared profile
    // without overwriting unsaved changes.

    effect(() => {

      const profile = this.profile();

      if (
        !profile ||
        this.formDirty() ||
        this.editingId()
      ) return;

      this.weight.set(profile.weight);

      this.height.set(profile.height);

      this.waist.set(profile.waist || null);

    });

    // Automatically redraw chart when
    // theme, metric, period or records change.

    effect(() => {

      this.themeService.effectiveTheme();

      this.chartRecords();

      this.metric();

      if (
        !this.isBrowser ||
        !this.viewReady()
      ) return;

      untracked(() => this.renderChart());

    });

  }

  // LIFECYCLE

  ngOnInit(): void {

    if (this.isBrowser) {

      void this.loadProgress();

    } else {

      this.loading.set(false);

    }

  }

  ngAfterViewInit(): void {

    if (this.isBrowser) {

      this.viewReady.set(true);

    }

  }

  ngOnDestroy(): void {

    this.chart?.destroy();

    this.chart = null;

  }

  // DATE HELPERS

  private formatDate(date: Date): string {

    const year = date.getFullYear();

    const month = String(
      date.getMonth() + 1
    ).padStart(2, '0');

    const day = String(
      date.getDate()
    ).padStart(2, '0');

    return `${year}-${month}-${day}`;

  }

  today(): string {

    return this.formatDate(new Date());

  }

  // LOAD FIREBASE DATA

  async loadProgress(): Promise<void> {

    this.loading.set(true);

    this.error.set('');

    const results = await Promise.allSettled([

      this.progressService.getMeasurements(),

      this.progressService.getGoal()

    ]);

    const measurements = results[0];

    const goal = results[1];

    const errors: string[] = [];

    if (measurements.status === 'fulfilled') {

      this.records.set(measurements.value);

    } else {

      console.error(
        'Measurement loading error:',
        measurements.reason
      );

      errors.push('Unable to load measurements.');

    }

    if (goal.status === 'fulfilled') {

      const target =
        goal.value?.targetWeight ?? null;

      this.targetWeight.set(target);

      this.savedTargetWeight.set(target);

    } else {

      console.error(
        'Goal loading error:',
        goal.reason
      );

      errors.push('Unable to load weight goal.');

    }

    this.error.set(errors.join(' '));

    this.loading.set(false);

  }

  // BODY MEASUREMENT INPUTS

  getMeasurement(
    key: typeof this.measurementFields[number]['key']
  ): number | null {

    return this[key]();

  }

  setMeasurement(
    key: typeof this.measurementFields[number]['key'],
    value: number | null
  ): void {

    this.formDirty.set(true);

    this[key].set(value);

  }

  // SAVE OR UPDATE MEASUREMENT

  async saveMeasurement(): Promise<void> {

    if (
      !this.validMeasurement() ||
      this.saving() ||
      this.loading()
    ) return;

    this.saving.set(true);

    this.message.set('');

    this.error.set('');

    const measurement: BodyMeasurement = {

      date: this.date(),

      weight: this.weight()!,

      height: this.height()!,

      chest: this.chest(),

      waist: this.waist(),

      hips: this.hips(),

      shoulders: this.shoulders(),

      biceps: this.biceps(),

      thigh: this.thigh(),

      bmi: Number(this.bmi()!.toFixed(2)),

      bodyFat: this.bodyFat() === null

        ? null

        : Number(this.bodyFat()!.toFixed(2)),

      notes: this.notes().trim()

    };

    try {

      const existing = this.records().find(

        record => record.date === measurement.date

      );

      const editingId = this.editingId();

      if (
        editingId &&
        existing?.id &&
        existing.id !== editingId
      ) {

        this.error.set(
          'Another measurement already exists for this date.'
        );

        return;

      }

      const id = editingId ?? existing?.id;

      if (id) {

        if (
          !editingId &&
          !window.confirm(
            'A measurement exists for this date. Replace it?'
          )
        ) return;

        await this.progressService.updateMeasurement(
          id,
          measurement
        );

      } else {

        await this.progressService.addMeasurement(
          measurement
        );

      }

      this.resetForm();

      await this.loadProgress();

      this.message.set(
        id
          ? 'Measurement updated successfully.'
          : 'Measurement saved successfully.'
      );

      // Synchronize only the latest measurement.

      try {

        await this.synchronizeLatestWeight(
          measurement
        );

      } catch (error) {

        console.error(
          'Profile synchronization error:',
          error
        );

        this.error.set(
          'Measurement saved, but profile synchronization failed.'
        );

      }

    } catch (error) {

      console.error(
        'Save measurement error:',
        error
      );

      this.error.set(
        'Unable to save body measurement.'
      );

    } finally {

      this.saving.set(false);

    }

  }

  // SYNCHRONIZE PROFILE WEIGHT

  private async synchronizeLatestWeight(
    measurement: BodyMeasurement
  ): Promise<void> {

    // Fetch current records to avoid relying
    // only on previously loaded history.

    const records =
      await this.progressService.getMeasurements();

    const latestDate = records.reduce(

      (latest, record) =>

        record.date > latest
          ? record.date
          : latest,

      ''

    );

    if (measurement.date < latestDate) return;

    const profile =
      await this.profileService.loadProfile();

    if (!profile) {

      this.message.set(
        'Measurement saved. Create a fitness profile in Settings to enable synchronization.'
      );

      return;

    }

    await this.profileService.updateProfile({

      weight: measurement.weight,

      height: measurement.height,

      ...(measurement.waist !== null
        ? { waist: measurement.waist }
        : {})

    });

  }

  // EDIT MEASUREMENT

  editMeasurement(record: BodyMeasurement): void {

    if (!record.id) return;

    this.editingId.set(record.id);

    this.formDirty.set(true);

    this.date.set(record.date);

    this.weight.set(record.weight);

    this.height.set(record.height);

    this.chest.set(record.chest ?? null);

    this.waist.set(record.waist ?? null);

    this.hips.set(record.hips ?? null);

    this.shoulders.set(record.shoulders ?? null);

    this.biceps.set(record.biceps ?? null);

    this.thigh.set(record.thigh ?? null);

    this.notes.set(record.notes ?? '');

    this.message.set('');

    this.error.set('');

    if (this.isBrowser) {

      document.getElementById(
        'measurement-form'
      )?.scrollIntoView({

        behavior: 'smooth',

        block: 'start'

      });

    }

  }

  // DELETE MEASUREMENT

  async deleteMeasurement(
    record: BodyMeasurement
  ): Promise<void> {

    if (
      !record.id ||
      this.deletingId() ||
      this.saving()
    ) return;

    if (!window.confirm(
      `Delete measurement from ${record.date}?`
    )) return;

    this.deletingId.set(record.id);

    this.message.set('');

    this.error.set('');

    try {

      await this.progressService.deleteMeasurement(
        record.id
      );

      if (this.editingId() === record.id) {

        this.resetForm();

      }

      await this.loadProgress();

      this.message.set(
        'Measurement deleted successfully.'
      );

    } catch (error) {

      console.error(error);

      this.error.set(
        'Unable to delete measurement.'
      );

    } finally {

      this.deletingId.set(null);

    }

  }

  // SAVE TARGET WEIGHT

  async saveGoal(): Promise<void> {

    if (
      !this.validGoal() ||
      this.savingGoal() ||
      this.loading()
    ) return;

    this.savingGoal.set(true);

    this.message.set('');

    this.error.set('');

    const target = this.targetWeight()!;

    try {

      await this.progressService.saveGoal({

        targetWeight: target

      });

      this.savedTargetWeight.set(target);

      this.message.set(
        'Target weight saved successfully.'
      );

    } catch (error) {

      console.error(error);

      this.error.set(
        'Unable to save target weight.'
      );

    } finally {

      this.savingGoal.set(false);

    }

  }

  // RESET FORM

  resetForm(): void {

    const profile = this.profile();

    this.editingId.set(null);

    this.date.set(this.today());

    this.weight.set(
      profile?.weight ?? null
    );

    this.height.set(
      profile?.height ?? null
    );

    this.chest.set(null);

    this.waist.set(profile?.waist || null);

    this.hips.set(null);

    this.shoulders.set(null);

    this.biceps.set(null);

    this.thigh.set(null);

    this.notes.set('');

    this.formDirty.set(false);

  }

  // DYNAMIC CHART WITH THEME SUPPORT

  private renderChart(): void {

    if (
      !this.isBrowser ||
      !this.progressChart
    ) return;

    this.chart?.destroy();

    this.chart = null;

    const records = this.chartRecords();

    const metric = this.metric();

    const selectedMetric = this.metrics.find(

      item => item.value === metric

    );

    const styles = getComputedStyle(
      document.documentElement
    );

    const chartText = styles
      .getPropertyValue('--chart-text')
      .trim() || '#64748b';

    const chartGrid = styles
      .getPropertyValue('--chart-grid')
      .trim() || '#e2e8f0';

    const chartPrimary = styles
      .getPropertyValue('--primary-color')
      .trim() || '#16a34a';

    const cardBackground = styles
      .getPropertyValue('--card-bg')
      .trim() || '#ffffff';

    try {

      this.chart = new Chart(

        this.progressChart.nativeElement,

        {

          type: 'line',

          data: {

            labels: records.map(
              record => record.date
            ),

            datasets: [

              {

                label:
                  selectedMetric?.label ?? metric,

                data: records.map(
                  record => record[metric]
                ),

                borderColor: chartPrimary,

                backgroundColor:
                  this.themeService.isDark()
                    ? 'rgba(74, 222, 128, 0.12)'
                    : 'rgba(22, 163, 74, 0.12)',

                pointBackgroundColor: chartPrimary,

                pointBorderColor: cardBackground,

                pointBorderWidth: 2,

                pointRadius: 4,

                pointHoverRadius: 6,

                borderWidth: 3,

                fill: true,

                tension: 0.3

              }

            ]

          },

          options: {

            responsive: true,

            maintainAspectRatio: false,

            interaction: {

              mode: 'index',

              intersect: false

            },

            plugins: {

              legend: {

                display: true,

                labels: {

                  color: chartText

                }

              },

              tooltip: {

                callbacks: {

                  label: context => {

                    const value = context.parsed.y;

                    return value === null

                      ? 'No data'

                      : `${value.toFixed(1)} ${selectedMetric?.unit ?? ''}`;

                  }

                }

              }

            },

            scales: {

              x: {

                ticks: {

                  color: chartText,

                  maxTicksLimit: 7

                },

                grid: {

                  color: chartGrid

                }

              },

              y: {

                beginAtZero: false,

                ticks: {

                  color: chartText

                },

                grid: {

                  color: chartGrid

                },

                title: {

                  display: true,

                  text: selectedMetric?.unit ?? '',

                  color: chartText

                }

              }

            }

          }

        }

      );

    } catch (error) {

      console.error(
        'Progress chart rendering error:',
        error
      );

    }

  }

}

