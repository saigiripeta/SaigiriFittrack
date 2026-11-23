
import { DatePipe } from '@angular/common';
import { Component } from '@angular/core';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class Dashboard {

  today = new Date();

  stats = [
    { title: 'Current Weight', value: '66 kg', icon: '⚖️', change: 'Track your weight' },
    { title: 'Daily Calories', value: '0 kcal', icon: '🔥', change: 'Log your meals' },
    { title: 'Workouts', value: '0', icon: '🏋️', change: 'Start training' },
    { title: 'Daily Steps', value: '0', icon: '👟', change: 'Track your activity' }
  ];

}
