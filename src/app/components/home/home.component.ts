import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { CommonModule } from '@angular/common';


@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit{
  // Statistics for the hero section
  stats = {
    totalBuses: 0,
    totalTrips: 0,
    happyCustomers: 12500,
    yearsExperience: 3
  };

  // Features list
  features = [
    {
      icon: 'bi-bus-front',
      title: 'Fleet Management',
      description: 'Manage your entire bus fleet with detailed information including capacity, fuel type, and maintenance records.',
      color: 'primary'
    },
    {
      icon: 'bi-geo-alt',
      title: 'Trip Planning',
      description: 'Create and manage multiple trip routes with customizable pricing, durations, and destinations.',
      color: 'success'
    },
    {
      icon: 'bi-calendar-check',
      title: 'Smart Scheduling',
      description: 'Efficiently assign buses to trips with automatic conflict detection and capacity management.',
      color: 'info'
    },
    {
      icon: 'bi-people',
      title: 'Passenger Management',
      description: 'Track passenger numbers, manage bookings, and ensure optimal capacity utilization.',
      color: 'warning'
    },
    {
      icon: 'bi-shield-lock',
      title: 'Secure Access',
      description: 'Role-based authentication ensures that only authorized personnel can access sensitive operations.',
      color: 'danger'
    },
    {
      icon: 'bi-graph-up',
      title: 'Analytics & Reports',
      description: 'Generate comprehensive reports on fleet utilization, revenue, and passenger trends.',
      color: 'secondary'
    }
  ];

  // Testimonials
  testimonials = [
    {
      name: 'Rajesh Kumar',
      role: 'Tour Manager',
      company: 'Himalayan Adventures',
      content: 'This system has revolutionized our tour operations. The scheduling features alone have saved us 20 hours per week!',
      avatar: 'RK',
      rating: 5
    },
    {
      name: 'Priya Sharma',
      role: 'Operations Head',
      company: 'Coastal Tours',
      content: 'The intuitive interface and robust features make managing our fleet of 50 buses an absolute breeze.',
      avatar: 'PS',
      rating: 5
    },
    {
      name: 'Vikram Singh',
      role: 'CEO',
      company: 'Desert Safaris',
      content: 'Best investment we made this year. The ROI was apparent within the first month of implementation.',
      avatar: 'VS',
      rating: 5
    }
  ];

  // CTAs
  ctas = [
    {
      title: 'Ready to Get Started?',
      description: 'Join hundreds of tour companies that trust our system for their operations.',
      buttonText: 'Create Account',
      buttonLink: '/register',
      variant: 'primary'
    },
    {
      title: 'Already Have an Account?',
      description: 'Access your dashboard and start managing your tours efficiently.',
      buttonText: 'Sign In Now',
      buttonLink: '/login',
      variant: 'outline-primary'
    }
  ];

  isLoading: boolean = false;
  isLoggedIn: boolean = false;

  constructor(private apiService: ApiService, private router: Router) { }

  ngOnInit(): void {
    this.isLoggedIn = this.apiService.isLoggedIn();
    this.loadStatistics();
  }

  loadStatistics(): void {
    this.isLoading = true;
    
    // Load buses and trips count
    this.apiService.getBuses().subscribe({
      next: (buses: any) => {
        this.stats.totalBuses = buses.length;
      },
      error: (error) => {
        console.error('Error loading buses:', error);
      }
    });

    this.apiService.getTrips().subscribe({
      next: (trips: any) => {
        this.stats.totalTrips = trips.length;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading trips:', error);
        this.isLoading = false;
      }
    });
  }

  navigateTo(route: string): void {
    this.router.navigate([route]);
  }

  getStars(rating: number): any[] {
    return Array(rating).fill(0);
  }

  scrollToSection(sectionId: string): void {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // Method to handle smooth scrolling for features
  onLearnMoreClick(): void {
    this.scrollToSection('features');
  }

  // Method to handle getting started
  onGetStartedClick(): void {
    if (this.isLoggedIn) {
      this.router.navigate(['/buses']);
    } else {
      this.router.navigate(['/register']);
    }
  }

}

