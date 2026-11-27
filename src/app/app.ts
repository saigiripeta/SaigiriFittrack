// import { Component, signal } from '@angular/core';
// import { RouterOutlet } from '@angular/router';
// import {
//   ThemeService
// } from '../app/core/services/theme.service';

// import {
//   SettingsService
// } from '../app/core/services/settings.service';



// import {FitnessProfileService} from "../app/core/services/fitness-profile.service";


// @Component({
//   selector: 'app-root',
//   imports: [RouterOutlet],
//   templateUrl: './app.html',
//   styleUrl: './app.scss'
// })
// export class App {
//   protected readonly title = signal('saigiri-fittrack');

//   readonly themeService = inject(ThemeService);

// readonly settingsService = inject(SettingsService);

// readonly fitnessProfileService =
//   inject(FitnessProfileService);
// }



import {
  Component,
  inject
} from '@angular/core';

import {
  RouterOutlet
} from '@angular/router';

import {
  ThemeService
} from './../app/core/services/theme.service';

import {
  SettingsService
} from './../app/core/services/settings.service';

import {
  FitnessProfileService
} from './../app/core/services/fitness-profile.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {

  readonly themeService =
    inject(ThemeService);

  readonly settingsService =
    inject(SettingsService);

  readonly fitnessProfileService =
    inject(FitnessProfileService);

}
