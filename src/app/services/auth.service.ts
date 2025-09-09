import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { User } from '../models/user';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  constructor(private router: Router) {}

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  // Get JWT token from localStorage
  getToken(): string | null {
    return localStorage.getItem('authToken');
  }

  // Set JWT token in localStorage
  setToken(token: string): void {
    localStorage.setItem('authToken', token);
  }

  removeToken(): void {
    localStorage.removeItem('authToken');
  }
  

  // Get current user from localStorage
  getCurrentUser(): User | null {
    const userStr = localStorage.getItem('currentUser');
    return userStr ? JSON.parse(userStr) : null;
  }

  // Set current user in localStorage
  setCurrentUser(user: User): void {
    localStorage.setItem('currentUser', JSON.stringify(user));
  }

  // Logout user by clearing storage and redirecting
  logout(): void {
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    this.router.navigate(['/login']);
  }

  // Check if user has specific role
  hasRole(role: string): boolean {
    const user = this.getCurrentUser();
    return user?.role?.toLowerCase() === role.toLowerCase();
  }

  // Check if user is admin
  isAdmin(): boolean {
    return this.hasRole('Admin');
  }

  // Check if user is regular user
  isUser(): boolean {
    return this.hasRole('User');
  }

  // Get user role
  getUserRole(): string {
    const user = this.getCurrentUser();
    return user?.role || '';
  }

  // Get username
  getUsername(): string {
    const user = this.getCurrentUser();
    return user?.username || '';
  }

  // Get user ID
  getUserId(): string {
    const user = this.getCurrentUser();
    return user?.id || '';
  }
}