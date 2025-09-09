import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { Bus } from '../../models/bus';
import { Trip } from '../../models/trip';
import { TripMaster } from '../../models/trip-master';
import { User } from '../../models/user';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css'
})
export class AdminComponent implements OnInit{
  @ViewChild('employeesModal') employeesModal!: ElementRef;
  
  // Dashboard statistics
  totalBuses: number = 0;
  totalTrips: number = 0;
  totalAssignments: number = 0;
  totalEmployees: number = 0;
  
  // Advanced KPIs
  totalRevenue: number = 0;
  totalPassengers: number = 0;
  fleetUtilization: number = 0;
  revenuePeriod: string = 'thisMonth'; // thisWeek, thisMonth, thisYear
  
  // Upcoming schedule
  todayAssignments: TripMaster[] = [];
  tomorrowAssignments: TripMaster[] = [];
  
  // User management
  newAdmin: User = {
    username: '',
    email: '',
    password: '',
    role: 'admin'
  };
  confirmPassword: string = '';
  userErrorMessage: string = '';
  userSuccessMessage: string = '';
  isCreatingAdmin: boolean = false;
  showAdminModal: boolean = false;
  
  // Employee management
  employees: User[] = [];
  isLoadingEmployees: boolean = false;
  employeeSuccessMessage: string = '';
  employeeErrorMessage: string = '';
  currentUser: User | null = null;
  showEmployeesModal: boolean = false;

  // System info
  systemInfo = {
    angularVersion: '14.0.0',
    bootstrapVersion: '5.3.0',
    apiStatus: 'Online',
    lastUpdated: new Date().toLocaleDateString()
  };

  isLoading: boolean = false;

  constructor(private apiService: ApiService, private router: Router, private authService: AuthService) { }

  ngOnInit(): void {
    // Check if we have a token
    const token = localStorage.getItem('authToken');
    if (!token) {
      // Redirect to login if no token
      this.router.navigate(['/login']);
      return;
    }
  
    this.loadDashboardData();
    this.loadCurrentUser();
  }

  loadDashboardData(): void {
    this.isLoading = true;
    
    // Load all data in parallel
    Promise.all([
      this.loadBuses(),
      this.loadTrips(),
      this.loadTripMasters(),
      this.loadEmployees()
    ]).finally(() => {
      this.isLoading = false;
      this.calculateKPIs();
      this.loadUpcomingSchedule();
    });
  }

  loadBuses(): Promise<void> {
    return new Promise((resolve) => {
      this.apiService.getBuses().subscribe({
        next: (data: Bus[]) => {
          this.totalBuses = data.length;
          resolve();
        },
        error: (error: any) => {
          console.error('Error loading buses:', error);
          resolve();
        }
      });
    });
  }

  loadTrips(): Promise<void> {
    return new Promise((resolve) => {
      this.apiService.getTrips().subscribe({
        next: (data: Trip[]) => {
          this.totalTrips = data.length;
          resolve();
        },
        error: (error: any) => {
          console.error('Error loading trips:', error);
          resolve();
        }
      });
    });
  }

  loadTripMasters(): Promise<void> {
    return new Promise((resolve) => {
      this.apiService.getTripMasters().subscribe({
        next: (data: TripMaster[]) => {
          this.totalAssignments = data.length;
          resolve();
        },
        error: (error: any) => {
          console.error('Error loading trip assignments:', error);
          resolve();
        }
      });
    });
  }

  loadEmployees(): Promise<void> {
    return new Promise((resolve) => {
      this.apiService.getUsers().subscribe({
        next: (data: User[]) => {
          console.log('Received employees data:', data);
          
          // Check if any user is missing an ID
          const usersWithoutId = data.filter(user => !user.id);
          if (usersWithoutId.length > 0) {
            console.warn('Users without ID:', usersWithoutId);
          }
          
          this.employees = data;
          this.totalEmployees = data.length;
          resolve();
        },
        error: (error: any) => {
          console.error('Error loading employees:', error);
          resolve();
        }
      });
    });
  }

  calculateKPIs(): void {
    // Calculate total revenue and passengers based on period
    this.apiService.getTripMasters().subscribe({
      next: (assignments: TripMaster[]) => {
        const now = new Date();
        let filteredAssignments = assignments;
        
        // Filter by selected period
        if (this.revenuePeriod === 'thisWeek') {
          const startOfWeek = new Date(now);
          startOfWeek.setDate(now.getDate() - now.getDay());
          startOfWeek.setHours(0, 0, 0, 0);
          filteredAssignments = assignments.filter(a => new Date(a.tripDate) >= startOfWeek);
        } else if (this.revenuePeriod === 'thisMonth') {
          const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
          filteredAssignments = assignments.filter(a => new Date(a.tripDate) >= startOfMonth);
        } else if (this.revenuePeriod === 'thisYear') {
          const startOfYear = new Date(now.getFullYear(), 0, 1);
          filteredAssignments = assignments.filter(a => new Date(a.tripDate) >= startOfYear);
        }
        
        // Calculate total revenue and passengers
        this.totalRevenue = filteredAssignments.reduce((sum, assignment) => {
          const trip = this.getTripById(assignment.tripId);
          return sum + ((trip?.costOfTrip || 0) * assignment.numberOfPassengers);
        }, 0);
        
        this.totalPassengers = filteredAssignments.reduce((sum, assignment) => 
          sum + assignment.numberOfPassengers, 0
        );
        
        // Calculate fleet utilization (buses used today vs total buses)
        const today = new Date().toISOString().split('T')[0];
        const busesUsedToday = new Set(
          assignments.filter(a => a.tripDate === today).map(a => a.busId)
        ).size;
        
        this.fleetUtilization = this.totalBuses > 0 ? 
          Math.round((busesUsedToday / this.totalBuses) * 100) : 0;
      }
    });
  }

  loadUpcomingSchedule(): void {
    this.apiService.getTripMasters().subscribe({
      next: (assignments: TripMaster[]) => {
        const today = new Date().toISOString().split('T')[0];
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = tomorrow.toISOString().split('T')[0];
        
        this.todayAssignments = assignments.filter(a => a.tripDate === today);
        this.tomorrowAssignments = assignments.filter(a => a.tripDate === tomorrowStr);
      }
    });
  }

  getTripById(tripId: number): Trip | undefined {
    // This would need to be implemented based on your data structure
    // For now, we'll return a mock trip with average cost
    return { costOfTrip: 1500 } as Trip;
  }

  loadCurrentUser(): void {
    this.apiService.getCurrentUser().subscribe({
      next: (user: User) => {
        this.currentUser = user;
      },
      error: (error: any) => {
        console.error('Error loading current user:', error);
        if (error.status === 401) {
          // Token is invalid, redirect to login
          this.apiService.logout();
          this.router.navigate(['/login']);
        }
      }
    });
  }

  openEmployeesModal(): void {
    console.log('Opening employees modal...');
    this.isLoadingEmployees = true;
    this.employeeSuccessMessage = '';
    this.employeeErrorMessage = '';
    this.showEmployeesModal = true;
    
    // Load employees data
    this.apiService.getUsers().subscribe({
      next: (data: User[]) => {
        console.log('Employees data received:', data);
        this.employees = data;
        this.isLoadingEmployees = false;
      },
      error: (error: any) => {
        console.error('Error loading employees:', error);
        this.employeeErrorMessage = 'Failed to load employees.';
        this.isLoadingEmployees = false;
      }
    });
  }

  closeEmployeesModal(): void {
    this.showEmployeesModal = false;
    this.employeeSuccessMessage = '';
    this.employeeErrorMessage = '';
  }

  openAdminModal(): void {
    this.showAdminModal = true;
    this.userErrorMessage = '';
    this.userSuccessMessage = '';
  }

  closeAdminModal(): void {
    this.showAdminModal = false;
    this.newAdmin = { username: '', email: '', password: '', role: 'admin' };
    this.confirmPassword = '';
  }

  promoteToAdmin(employee: User): void {
    // Check if employee.id exists
    if (!employee.id) {
      this.employeeErrorMessage = 'Cannot update user: User ID is missing.';
      setTimeout(() => {
        this.employeeErrorMessage = '';
      }, 3000);
      return;
    }
  
    if (!confirm(`Are you sure you want to make ${employee.username} an admin?`)) {
      return;
    }
    
    this.apiService.updateUserRole(employee.id, 'Admin').subscribe({
      next: (updatedUser: User) => {
        // Update the employee in the local list
        const index = this.employees.findIndex(e => e.id === employee.id);
        if (index !== -1) {
          this.employees[index] = updatedUser;
        }
        
        this.employeeSuccessMessage = `${employee.username} is now an admin.`;
        setTimeout(() => {
          this.employeeSuccessMessage = '';
        }, 3000);
      },
      error: (error: any) => {
        console.error('Error promoting user to admin:', error);
        this.employeeErrorMessage = 'Failed to update user role.';
        setTimeout(() => {
          this.employeeErrorMessage = '';
        }, 3000);
      }
    });
  }
  
  demoteToUser(employee: User): void {
    // Check if employee.id exists
    if (!employee.id) {
      this.employeeErrorMessage = 'Cannot update user: User ID is missing.';
      setTimeout(() => {
        this.employeeErrorMessage = '';
      }, 3000);
      return;
    }
  
    if (!confirm(`Are you sure you want to make ${employee.username} a regular user?`)) {
      return;
    }
    
    this.apiService.updateUserRole(employee.id, 'User').subscribe({
      next: (updatedUser: User) => {
        // Update the employee in the local list
        const index = this.employees.findIndex(e => e.id === employee.id);
        if (index !== -1) {
          this.employees[index] = updatedUser;
        }
        
        this.employeeSuccessMessage = `${employee.username} is now a regular user.`;
        setTimeout(() => {
          this.employeeSuccessMessage = '';
        }, 3000);
      },
      error: (error: any) => {
        console.error('Error demoting admin to user:', error);
        this.employeeErrorMessage = 'Failed to update user role.';
        setTimeout(() => {
          this.employeeErrorMessage = '';
        }, 3000);
      }
    });
  }

  onCreateAdmin(): void {
    this.userErrorMessage = '';
    this.userSuccessMessage = '';

    // Validation
    if (!this.newAdmin.username || !this.newAdmin.email || !this.newAdmin.password) {
      this.userErrorMessage = 'All fields are required.';
      return;
    }

    if (this.newAdmin.password !== this.confirmPassword) {
      this.userErrorMessage = 'Passwords do not match.';
      return;
    }

    if (this.newAdmin.password.length < 6) {
      this.userErrorMessage = 'Password must be at least 6 characters long.';
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.newAdmin.email)) {
      this.userErrorMessage = 'Please enter a valid email address.';
      return;
    }

    this.isCreatingAdmin = true;

    // Call API to create admin user
    this.apiService.registerAdmin(this.newAdmin).subscribe({
      next: (createdUser: User) => {
        this.isCreatingAdmin = false;
        this.userSuccessMessage = `Admin user "${this.newAdmin.username}" created successfully!`;
        
        // Reset form and close modal
        this.closeAdminModal();
        
        // Refresh employees list
        this.loadEmployees();
        
        setTimeout(() => {
          this.userSuccessMessage = '';
        }, 3000);
      },
      error: (error: any) => {
        this.isCreatingAdmin = false;
        this.userErrorMessage = error.error?.message || 'Failed to create admin user.';
        console.error('Error creating admin:', error);
      }
    });
  }

  navigateTo(route: string): void {
    this.router.navigate([`/${route}`]);
  }

  refreshData(): void {
    this.isLoading = true;
    this.loadDashboardData();
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  }

  formatDuration(hours: number): string {
    if (hours < 24) {
      return `${hours} hour${hours !== 1 ? 's' : ''}`;
    } else {
      const days = Math.floor(hours / 24);
      const remainingHours = hours % 24;
      if (remainingHours === 0) {
        return `${days} day${days !== 1 ? 's' : ''}`;
      } else {
        return `${days} day${days !== 1 ? 's' : ''} ${remainingHours} hour${remainingHours !== 1 ? 's' : ''}`;
      }
    }
  }

  getPassengerCapacityStatus(passengers: number, capacity: number): string {
    const percentage = (passengers / capacity) * 100;
    if (percentage >= 90) return 'danger';
    if (percentage >= 70) return 'warning';
    return 'success';
  }

  changeRevenuePeriod(period: string): void {
    this.revenuePeriod = period;
    this.calculateKPIs();
  }
}