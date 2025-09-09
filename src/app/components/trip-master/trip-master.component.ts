import { Component, OnInit } from '@angular/core';
import { TripMaster } from '../../models/trip-master';
import { Bus } from '../../models/bus';
import { Trip } from '../../models/trip';
import { ApiService } from '../../services/api.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-trip-master',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './trip-master.component.html',
  styleUrl: './trip-master.component.css'
})
export class TripMasterComponent implements OnInit {
  tripMasters: TripMaster[] = [];
  filteredTripMasters: TripMaster[] = [];
  buses: Bus[] = [];
  trips: Trip[] = [];

  newTripMaster: TripMaster = this.initializeTripMaster();
  selectedTripMaster: TripMaster | null = null;

  isEditing = false;
  errorMessage = '';
  successMessage = '';
  isLoading = false;
  showModal = false;
  
  // Properties for search and filtering
  searchTerm: string = '';
  selectedFilter: string = 'all';
  filterOptions: {value: string, label: string}[] = [
    { value: 'all', label: 'All Fields' },
    { value: 'conductorName', label: 'Conductor Name' },
    { value: 'driverName', label: 'Driver Name' },
    { value: 'bus', label: 'Bus' },
    { value: 'trip', label: 'Trip' }
  ];
  
  // Properties for dropdown suggestions
  conductorNameSuggestions: string[] = [];
  driverNameSuggestions: string[] = [];
  busSuggestions: string[] = [];
  tripSuggestions: string[] = [];
  
  showConductorNameSuggestions: boolean = false;
  showDriverNameSuggestions: boolean = false;
  showBusSuggestions: boolean = false;
  showTripSuggestions: boolean = false;
  
  // Input fields for bus and trip selection
  busInput: string = '';
  tripInput: string = '';

  // Timeout references for hiding suggestions
  private conductorNameTimeout: any;
  private driverNameTimeout: any;
  private busTimeout: any;
  private tripTimeout: any;

  constructor(private apiService: ApiService) {
  }

  ngOnInit(): void {
    this.loadTripMasters();
    this.loadBuses();
    this.loadTrips();
  }

  get currentTripMaster(): TripMaster {
    return this.isEditing && this.selectedTripMaster ? this.selectedTripMaster : this.newTripMaster;
  }

  initializeTripMaster(): TripMaster {
    return {
      tripMasterId: 0,
      busId: 0,
      tripId: 0,
      numberOfPassengers: 0,
      tripDate: new Date().toISOString().split('T')[0],
      conductorName: '',
      driverName: ''
    };
  }

  loadTripMasters(): void {
    this.isLoading = true;
    this.apiService.getTripMasters().subscribe({
      next: (data: TripMaster[]) => {
        this.tripMasters = data;
        this.filteredTripMasters = [...this.tripMasters];
        this.extractSuggestions();
        this.isLoading = false;
        this.errorMessage = '';
      },
      error: (error: any) => {
        console.error('Error fetching trip assignments:', error);
        this.isLoading = false;
        this.errorMessage = 'Failed to load trip assignments. Please try again.';
        setTimeout(() => (this.errorMessage = ''), 5000);
      }
    });
  }

  loadBuses(): void {
    this.apiService.getBuses().subscribe({
      next: (data: Bus[]) => {
        this.buses = data;
        this.busSuggestions = this.buses.map(bus => 
          `${bus.registrationNumber} - ${bus.manufacturer} (Capacity: ${bus.capacity})`
        );
      },
      error: (error: any) => {
        console.error('Error fetching buses:', error);
        this.errorMessage = 'Failed to load buses. Please refresh the page.';
      }
    });
  }

  loadTrips(): void {
    this.apiService.getTrips().subscribe({
      next: (data) => {
        this.trips = data;
        this.tripSuggestions = this.trips.map(trip => 
          `${trip.nameOfTrip} (${trip.startingLocation} → ${trip.destinationLocation})`
        );
      },
      error: (error: any) => {
        console.error('Error fetching trips:', error);
        this.errorMessage = 'Failed to load trips. Please refresh the page.';
      }
    });
  }

  // Extract unique values for suggestions
  extractSuggestions(): void {
    this.conductorNameSuggestions = [...new Set(this.tripMasters.map(tm => tm.conductorName))];
    this.driverNameSuggestions = [...new Set(this.tripMasters.map(tm => tm.driverName))];
  }

  // Filter trip masters based on search term and selected filter
  filterTripMasters(): void {
    if (!this.searchTerm) {
      this.filteredTripMasters = [...this.tripMasters];
      return;
    }

    const term = this.searchTerm.toLowerCase();
    this.filteredTripMasters = this.tripMasters.filter(tm => {
      if (this.selectedFilter === 'all') {
        return (
          tm.conductorName.toLowerCase().includes(term) ||
          tm.driverName.toLowerCase().includes(term) ||
          this.getBusName(tm.busId).toLowerCase().includes(term) ||
          this.getTripName(tm.tripId).toLowerCase().includes(term) ||
          tm.tripDate.toLowerCase().includes(term) ||
          tm.numberOfPassengers.toString().includes(term)
        );
      } else if (this.selectedFilter === 'bus') {
        return this.getBusName(tm.busId).toLowerCase().includes(term);
      } else if (this.selectedFilter === 'trip') {
        return this.getTripName(tm.tripId).toLowerCase().includes(term);
      } else {
        const value = tm[this.selectedFilter as keyof TripMaster];
        return value?.toString().toLowerCase().includes(term);
      }
    });
  }

  // Clear search and show all trip masters
  clearSearch(): void {
    this.searchTerm = '';
    this.filteredTripMasters = [...this.tripMasters];
  }

  // Filter suggestions based on input
  filterSuggestions(field: string, value: string): string[] {
    const suggestions = this.getSuggestionsForField(field);
    return suggestions.filter(s => s.toLowerCase().includes(value.toLowerCase()));
  }

  getSuggestionsForField(field: string): string[] {
    switch(field) {
      case 'conductorName': return this.conductorNameSuggestions;
      case 'driverName': return this.driverNameSuggestions;
      case 'bus': return this.busSuggestions;
      case 'trip': return this.tripSuggestions;
      default: return [];
    }
  }

  // Select a suggestion for bus or trip - FIXED VERSION
  selectSuggestion(field: string, value: string, index: number): void {
    if (field === 'bus') {
      // Find the bus by matching the suggestion text
      const selectedBus = this.buses.find(bus => 
        `${bus.registrationNumber} - ${bus.manufacturer} (Capacity: ${bus.capacity})` === value
      );
      if (selectedBus) {
        this.currentTripMaster.busId = selectedBus.busId;
        this.busInput = value;
        this.showBusSuggestions = false;
      }
    } else if (field === 'trip') {
      // Find the trip by matching the suggestion text
      const selectedTrip = this.trips.find(trip => 
        `${trip.nameOfTrip} (${trip.startingLocation} → ${trip.destinationLocation})` === value
      );
      if (selectedTrip) {
        this.currentTripMaster.tripId = selectedTrip.tripId;
        this.tripInput = value;
        this.showTripSuggestions = false;
      }
    } else {
      if (this.isEditing && this.selectedTripMaster) {
        (this.selectedTripMaster as any)[field] = value;
      } else {
        (this.newTripMaster as any)[field] = value;
      }
    }
    
    if (field !== 'bus' && field !== 'trip') {
      this.hideAllSuggestions();
    }
  }

  // Hide all suggestion dropdowns
  hideAllSuggestions(): void {
    this.showConductorNameSuggestions = false;
    this.showDriverNameSuggestions = false;
    this.showBusSuggestions = false;
    this.showTripSuggestions = false;
  }

  // Hide suggestion with delay
  hideSuggestionWithDelay(field: string): void {
    if (field === 'conductorName') {
      clearTimeout(this.conductorNameTimeout);
      this.conductorNameTimeout = setTimeout(() => {
        this.showConductorNameSuggestions = false;
      }, 150);
    } else if (field === 'driverName') {
      clearTimeout(this.driverNameTimeout);
      this.driverNameTimeout = setTimeout(() => {
        this.showDriverNameSuggestions = false;
      }, 150);
    } else if (field === 'bus') {
      clearTimeout(this.busTimeout);
      this.busTimeout = setTimeout(() => {
        this.showBusSuggestions = false;
      }, 150);
    } else if (field === 'trip') {
      clearTimeout(this.tripTimeout);
      this.tripTimeout = setTimeout(() => {
        this.showTripSuggestions = false;
      }, 150);
    }
  }

  // Update bus input when selection changes
  onBusChange(): void {
    if (this.currentTripMaster.busId) {
      const bus = this.buses.find(b => b.busId === this.currentTripMaster.busId);
      if (bus) {
        this.busInput = `${bus.registrationNumber} - ${bus.manufacturer} (Capacity: ${bus.capacity})`;
      }
    } else {
      this.busInput = '';
    }
  }

  // Update trip input when selection changes
  onTripChange(): void {
    if (this.currentTripMaster.tripId) {
      const trip = this.trips.find(t => t.tripId === this.currentTripMaster.tripId);
      if (trip) {
        this.tripInput = `${trip.nameOfTrip} (${trip.startingLocation} → ${trip.destinationLocation})`;
      }
    } else {
      this.tripInput = '';
    }
  }

  // Open modal for adding new trip assignment
  openAddModal(): void {
    this.isEditing = false;
    this.newTripMaster = this.initializeTripMaster();
    this.busInput = '';
    this.tripInput = '';
    this.errorMessage = '';
    this.successMessage = '';
    this.showModal = true;
  }

  // Open modal for editing trip assignment
  openEditModal(tm: TripMaster): void {
    this.isEditing = true;
    this.selectedTripMaster = { ...tm };
    this.errorMessage = '';
    this.successMessage = '';
    this.onBusChange();
    this.onTripChange();
    this.showModal = true;
  }

  // Close modal
  closeModal(): void {
    this.showModal = false;
    this.isEditing = false;
    this.selectedTripMaster = null;
    this.newTripMaster = this.initializeTripMaster();
    this.busInput = '';
    this.tripInput = '';
    this.hideAllSuggestions();
  }

  onCreate(): void {
    if (!this.isFormValid(this.newTripMaster)) {
      this.errorMessage = 'Please fill all required fields correctly.';
      return;
    }

    this.isLoading = true;
    this.apiService.addTripMaster(this.newTripMaster).subscribe({
      next: () => {
        this.loadTripMasters();
        this.closeModal();
        this.isLoading = false;
        this.successMessage = 'Trip assignment created successfully!';
        setTimeout(() => (this.successMessage = ''), 3000);
      },
      error: (error: HttpErrorResponse) => {
        this.isLoading = false;
        if (error.error && error.error.message) {
          this.errorMessage = error.error.message;
        } else {
          this.errorMessage = 'Failed to create trip assignment.';
        }
        setTimeout(() => (this.errorMessage = ''), 5000);
      }
    });
  }

  onUpdate(): void {
    if (!this.selectedTripMaster || !this.isFormValid(this.selectedTripMaster)) {
      this.errorMessage = 'Please fill all required fields correctly.';
      return;
    }

    this.isLoading = true;
    this.apiService.updateTripMaster(this.selectedTripMaster!).subscribe({
      next: () => {
        this.loadTripMasters();
        this.closeModal();
        this.isLoading = false;
        this.successMessage = 'Trip assignment updated successfully!';
        setTimeout(() => {
          this.successMessage = '';
        }, 3000);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error updating trip assignment:', error);
        this.isLoading = false;
        if (error.error && error.error.message) {
          this.errorMessage = error.error.message;
        } else {
          this.errorMessage = 'Failed to update trip assignment. Please try again.';
        }
        setTimeout(() => {
          this.errorMessage = '';
        }, 5000);
      }
    });
  }

  onDelete(id: number): void {
    if (confirm('Are you sure you want to delete this trip assignment? This action cannot be undone.')) {
      this.isLoading = true;
      this.apiService.deleteTripMaster(id).subscribe({
        next: () => {
          this.loadTripMasters();
          this.isLoading = false;
          this.successMessage = 'Trip assignment deleted successfully!';
          setTimeout(() => {
            this.successMessage = '';
          }, 3000);
        },
        error: (error: any) => {
          console.error('Error deleting trip assignment:', error);
          this.isLoading = false;
          this.errorMessage = 'Failed to delete trip assignment. Please try again.';
          setTimeout(() => {
            this.errorMessage = '';
          }, 5000);
        }
      });
    }
  }

  cancelEdit(): void {
    this.closeModal();
  }

  isFormValid(tm: TripMaster): boolean {
    return !!tm.busId &&
           !!tm.tripId &&
           tm.numberOfPassengers >= 0 &&
           !!tm.tripDate &&
           !!tm.conductorName?.trim() &&
           !!tm.driverName?.trim();
  }

  getBusName(busId: number): string {
    const bus = this.buses.find(b => b.busId === busId);
    return bus ? `${bus.registrationNumber} (${bus.manufacturer})` : 'Unknown Bus';
  }

  getTripName(tripId: number): string {
    const trip = this.trips.find(t => t.tripId === tripId);
    return trip ? trip.nameOfTrip : 'Unknown Trip';
  }

  getTripById(tripId: number): Trip | undefined {
    return this.trips.find(t => t.tripId === tripId);
  }

  getBusCapacity(busId: number): number {
    return this.buses.find(b => b.busId === busId)?.capacity || 0;
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  }

  // Get passengers display with format "no.of passengers/capacity"
  getPassengersDisplay(tm: TripMaster): string {
    const bus = this.buses.find(b => b.busId === tm.busId);
    const capacity = bus?.capacity || 0;
    return `${tm.numberOfPassengers}/${capacity}`;
  }

  // Get color class based on passenger count vs capacity
  getPassengersColorClass(tm: TripMaster): string {
    const bus = this.buses.find(b => b.busId === tm.busId);
    const capacity = bus?.capacity || 0;
    
    if (capacity === 0) return 'bg-secondary';
    if (tm.numberOfPassengers >= capacity) return 'bg-danger';
    if (tm.numberOfPassengers > capacity * 0.8) return 'bg-warning text-dark';
    return 'bg-success';
  }
}