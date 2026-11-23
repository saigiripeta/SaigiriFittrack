import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.services';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.scss'
})
export class Login {
  private authService = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  registerMode = false;

  loading = signal(false);
  error = signal('');

  async submit() {
    if (this.loading()) return;

    this.error.set('');
    this.loading.set(true);

    try {
      if (this.registerMode) {
        await this.authService.register(
          this.email.trim(),
          this.password
        );
      } else {
        await this.authService.login(
          this.email.trim(),
          this.password
        );
      }

      await this.router.navigateByUrl('/calculators');
    } catch (err: any) {
      const code = err?.code;

      const messages: Record<string, string> = {
        'auth/email-already-in-use': 'Email already registered.',
        'auth/invalid-email': 'Enter a valid email address.',
        'auth/weak-password': 'Choose a stronger password.',
        'auth/invalid-credential': 'Incorrect email or password.',
        'auth/too-many-requests': 'Too many attempts. Try later.'
      };

      this.error.set(
        messages[code] || 'Authentication failed. Please try again.'
      );
    } finally {
      this.loading.set(false);
    }
  }
}
