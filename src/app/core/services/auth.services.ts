
import { Injectable, inject } from '@angular/core';

import {
  Auth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  UserCredential
} from '@angular/fire/auth';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private auth = inject(Auth);

  // Register a new user
  register(
    email: string,
    password: string
  ): Promise<UserCredential> {

    return createUserWithEmailAndPassword(
      this.auth,
      email,
      password
    );
  }

  // Login existing user
  login(
    email: string,
    password: string
  ): Promise<UserCredential> {

    return signInWithEmailAndPassword(
      this.auth,
      email,
      password
    );
  }

  // Logout user
  logout(): Promise<void> {
    return signOut(this.auth);
  }

  // Get currently signed-in user
  getCurrentUser() {
    return this.auth.currentUser;
  }
}
