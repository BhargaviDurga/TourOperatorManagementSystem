import { Component } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css'
})
export class NavbarComponent {
  constructor(private apiService: ApiService, private router: Router, private authService: AuthService) {}
  
  isLoggedIn(): boolean {
    return this.apiService.isLoggedIn();
  }
  
  isAdmin(): boolean {
    return this.apiService.isAdmin();
  }
  
  getUsername(): string {
    return this.authService.getUsername();
  }
  
  logout(): void {
    this.apiService.logout();
    this.router.navigate(['/home']);
  }
}