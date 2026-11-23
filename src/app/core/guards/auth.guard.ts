
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth, onAuthStateChanged } from '@angular/fire/auth';

export const authGuard: CanActivateFn = async () => {
  const auth = inject(Auth);
  const router = inject(Router);

  const user = await new Promise<unknown>((resolve, reject) => {
    const unsubscribe = onAuthStateChanged(
      auth,
      currentUser => {
        unsubscribe();
        resolve(currentUser);
      },
      error => {
        unsubscribe();
        reject(error);
      }
    );
  });

  return user ? true : router.createUrlTree(['/login']);
};
