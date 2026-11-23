
import { Component } from '@angular/core';
import {
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.services';


@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.scss'
})
export class MainLayout {
  menuOpen = false;

  menuItems = [
    { label: 'Dashboard', icon: '◫', route: '/dashboard' },
    { label: 'Calculators', icon: '⊞', route: '/calculators' },
    { label: 'Workouts', icon: '🏋', route: '/workouts' },
    { label: 'Nutrition', icon: '🥗', route: '/nutrition' },
    { label: 'Progress', icon: '📈', route: '/progress' },
    { label: 'Settings', icon: '⚙', route: '/settings' }
  ];

  closeMenu() {
    this.menuOpen = false;
  }
  private authService = inject(AuthService);
private router = inject(Router);

async logout() {
  await this.authService.logout();
  await this.router.navigateByUrl('/login');
}
}
