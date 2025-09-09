import { Component, OnInit } from '@angular/core';
import { Trip } from '../../models/trip';
import { ApiService } from '../../services/api.service';
import {AuthService} from '../../services/auth.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-trip',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './trip.component.html',
  styleUrl: './trip.component.css'
})
export class TripComponent implements OnInit{
  isAdmin: boolean = false;
  trips: Trip[] = [];
  filteredTrips: Trip[] = [];
  newTrip: Trip = {
    tripId: 0,
    nameOfTrip: '',
    startingLocation: '',
    destinationLocation: '',
    durationOfTrip: 0,
    costOfTrip: 0
  };
  selectedTrip: Trip | null = null;
  isEditing: boolean = false;
  errorMessage: string = '';
  successMessage: string = '';
  isLoading: boolean = false;
  showModal: boolean = false;
  
  // Properties for search and filtering
  searchTerm: string = '';
  selectedFilter: string = 'all';
  filterOptions: {value: string, label: string}[] = [
    { value: 'all', label: 'All Fields' },
    { value: 'nameOfTrip', label: 'Trip Name' },
    { value: 'startingLocation', label: 'Starting Location' },
    { value: 'destinationLocation', label: 'Destination' }
  ];
  
  // Properties for dropdown suggestions
  nameOfTripSuggestions: string[] = [];
  startingLocationSuggestions: string[] = [];
  destinationLocationSuggestions: string[] = [];
  showNameOfTripSuggestions: boolean = false;
  showStartingLocationSuggestions: boolean = false;
  showDestinationLocationSuggestions: boolean = false;

  // Timeout references for hiding suggestions
  private nameOfTripTimeout: any;
  private startingLocationTimeout: any;
  private destinationLocationTimeout: any;

  constructor(private apiService: ApiService, private authService: AuthService) {
    this.isAdmin = this.authService.isAdmin();
  }

  ngOnInit(): void {
    this.loadTrips();
  }

  get currentTrip(): Trip {
    return this.isEditing && this.selectedTrip ? this.selectedTrip : this.newTrip;
  }

  loadTrips(): void {
    this.isLoading = true;
    this.apiService.getTrips().subscribe({
      next: (data: Trip[]) => {
        this.trips = data;
        this.filteredTrips = [...this.trips];
        this.extractSuggestions();
        this.isLoading = false;
        this.errorMessage = '';
      },
      error: (error: any) => {
        console.error('Error fetching trips:', error);
        this.isLoading = false;
        this.errorMessage = 'Failed to load trips. Please try again.';
        setTimeout(() => this.errorMessage = '', 5000);
      }
    });
  }

  // Extract unique values for suggestions
  extractSuggestions(): void {
    this.nameOfTripSuggestions = [...new Set(this.trips.map(trip => trip.nameOfTrip))];
    this.startingLocationSuggestions = [...new Set(this.trips.map(trip => trip.startingLocation))];
    this.destinationLocationSuggestions = [...new Set(this.trips.map(trip => trip.destinationLocation))];
  }

  // Filter trips based on search term and selected filter
  filterTrips(): void {
    if (!this.searchTerm) {
      this.filteredTrips = [...this.trips];
      return;
    }

    const term = this.searchTerm.toLowerCase();
    this.filteredTrips = this.trips.filter(trip => {
      if (this.selectedFilter === 'all') {
        return (
          trip.nameOfTrip.toLowerCase().includes(term) ||
          trip.startingLocation.toLowerCase().includes(term) ||
          trip.destinationLocation.toLowerCase().includes(term) ||
          trip.durationOfTrip.toString().includes(term) ||
          trip.costOfTrip.toString().includes(term)
        );
      } else {
        const value = trip[this.selectedFilter as keyof Trip];
        return value?.toString().toLowerCase().includes(term);
      }
    });
  }

  // Clear search and show all trips
  clearSearch(): void {
    this.searchTerm = '';
    this.filteredTrips = [...this.trips];
  }

  // Filter suggestions based on input
  filterSuggestions(field: string, value: string): string[] {
    const suggestions = this.getSuggestionsForField(field);
    return suggestions.filter(s => s.toLowerCase().includes(value.toLowerCase()));
  }

  getSuggestionsForField(field: string): string[] {
    switch(field) {
      case 'nameOfTrip': return this.nameOfTripSuggestions;
      case 'startingLocation': return this.startingLocationSuggestions;
      case 'destinationLocation': return this.destinationLocationSuggestions;
      default: return [];
    }
  }

  // Select a suggestion
  selectSuggestion(field: string, value: string): void {
    if (this.isEditing && this.selectedTrip) {
      (this.selectedTrip as any)[field] = value;
    } else {
      (this.newTrip as any)[field] = value;
    }
    this.hideAllSuggestions();
  }

  // Hide all suggestion dropdowns
  hideAllSuggestions(): void {
    this.showNameOfTripSuggestions = false;
    this.showStartingLocationSuggestions = false;
    this.showDestinationLocationSuggestions = false;
  }

  // Hide suggestion with delay
  hideSuggestionWithDelay(field: string): void {
    if (field === 'nameOfTrip') {
      clearTimeout(this.nameOfTripTimeout);
      this.nameOfTripTimeout = setTimeout(() => {
        this.showNameOfTripSuggestions = false;
      }, 150);
    } else if (field === 'startingLocation') {
      clearTimeout(this.startingLocationTimeout);
      this.startingLocationTimeout = setTimeout(() => {
        this.showStartingLocationSuggestions = false;
      }, 150);
    } else if (field === 'destinationLocation') {
      clearTimeout(this.destinationLocationTimeout);
      this.destinationLocationTimeout = setTimeout(() => {
        this.showDestinationLocationSuggestions = false;
      }, 150);
    }
  }

  // Open modal for adding new trip
  openAddModal(): void {
    this.isEditing = false;
    this.newTrip = {
      tripId: 0,
      nameOfTrip: '',
      startingLocation: '',
      destinationLocation: '',
      durationOfTrip: 0,
      costOfTrip: 0
    };
    this.errorMessage = '';
    this.successMessage = '';
    this.showModal = true;
  }

  // Open modal for editing trip
  openEditModal(trip: Trip): void {
    this.isEditing = true;
    this.selectedTrip = { ...trip };
    this.errorMessage = '';
    this.successMessage = '';
    this.showModal = true;
  }

  // Close modal
  closeModal(): void {
    this.showModal = false;
    this.isEditing = false;
    this.selectedTrip = null;
    this.newTrip = {
      tripId: 0,
      nameOfTrip: '',
      startingLocation: '',
      destinationLocation: '',
      durationOfTrip: 0,
      costOfTrip: 0
    };
    this.hideAllSuggestions();
  }

  // Check if trip name already exists
  isTripNameExists(nameOfTrip: string): boolean {
    return this.trips.some(trip => 
      trip.nameOfTrip.toLowerCase() === nameOfTrip.toLowerCase() &&
      (!this.isEditing || trip.tripId !== this.selectedTrip?.tripId)
    );
  }

  onCreate(): void {
    if (!this.isFormValid()) {
      this.errorMessage = 'Please fill all required fields correctly.';
      return;
    }

    // Check if trip name already exists
    if (this.isTripNameExists(this.newTrip.nameOfTrip)) {
      this.errorMessage = 'A trip with this name already exists.';
      return;
    }

    this.isLoading = true;
    this.apiService.addTrip(this.newTrip).subscribe({
      next: () => {
        this.loadTrips();
        this.closeModal();
        this.isLoading = false;
        this.successMessage = 'Trip created successfully!';
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error adding trip:', error);
        this.isLoading = false;
        if (error.status === 400 && error.error?.message?.includes('trip name')) {
          this.errorMessage = 'A trip with this name already exists.';
        } else {
          this.errorMessage = 'Failed to create trip. Please try again.';
        }
      }
    });
  }

  onUpdate(): void {
    if (!this.selectedTrip || !this.isFormValid()) {
      this.errorMessage = 'Please fill all required fields correctly.';
      return;
    }

    // Check if trip name already exists (excluding current trip)
    if (this.isTripNameExists(this.selectedTrip.nameOfTrip)) {
      this.errorMessage = 'A trip with this name already exists.';
      return;
    }

    this.isLoading = true;
    this.apiService.updateTrip(this.selectedTrip).subscribe({
      next: () => {
        this.loadTrips();
        this.closeModal();
        this.isLoading = false;
        this.successMessage = 'Trip updated successfully!';
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error updating trip:', error);
        this.isLoading = false;
        if (error.status === 400 && error.error?.message?.includes('trip name')) {
          this.errorMessage = 'A trip with this name already exists.';
        } else {
          this.errorMessage = 'Failed to update trip. Please try again.';
        }
      }
    });
  }

  onDelete(id: number): void {
    if (confirm('Are you sure you want to delete this trip? This action cannot be undone.')) {
      this.isLoading = true;
      this.apiService.deleteTrip(id).subscribe({
        next: () => {
          this.loadTrips();
          this.isLoading = false;
          this.successMessage = 'Trip deleted successfully!';
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (error: any) => {
          console.error('Error deleting trip:', error);
          this.isLoading = false;
          this.errorMessage = 'Failed to delete trip. Please try again.';
          setTimeout(() => this.errorMessage = '', 5000);
        }
      });
    }
  }

  isFormValid(): boolean {
    const trip = this.currentTrip;
    return !!trip?.nameOfTrip?.trim() &&
           !!trip?.startingLocation?.trim() &&
           !!trip?.destinationLocation?.trim() &&
           (trip?.durationOfTrip || 0) > 0 &&
           (trip?.costOfTrip || 0) >= 0;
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
}