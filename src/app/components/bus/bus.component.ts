import { Component, OnInit } from '@angular/core';
import { Bus } from '../../models/bus';
import { ApiService } from '../../services/api.service';
import {AuthService} from '../../services/auth.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { BusAvailability } from '../../models/busavailability';

@Component({
  selector: 'app-bus',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './bus.component.html',
  styleUrl: './bus.component.css'
})
export class BusComponent implements OnInit{
  buses: Bus[] = [];
  busAvailabilities: BusAvailability[] = [];
  filteredBuses: Bus[] = [];
  newBus: Bus = {} as Bus;
  selectedBus: Bus | null = null;
  isEditing: boolean = false;
  errorMessage: string = '';
  successMessage: string = '';
  isAdmin: boolean = false;
  showModal: boolean = false;
  
  // NEW PROPERTY: Selected date for availability
  selectedDate: string = new Date().toISOString().split('T')[0];
  showAvailability: boolean = true;
  
  // Properties for search and filtering
  searchTerm: string = '';
  selectedFilter: string = 'all';
  filterOptions: {value: string, label: string}[] = [
    { value: 'all', label: 'All Fields' },
    { value: 'registrationNumber', label: 'Registration Number' },
    { value: 'fuelType', label: 'Fuel Type' },
    { value: 'manufacturer', label: 'Manufacturer' },
    { value: 'availability', label: 'Availability Status' } // NEW FILTER OPTION
  ];
  
  // Properties for dropdown suggestions
  registrationNumberSuggestions: string[] = [];
  fuelTypeSuggestions: string[] = [];
  manufacturerSuggestions: string[] = [];
  showRegistrationNumberSuggestions: boolean = false;
  showFuelTypeSuggestions: boolean = false;
  showManufacturerSuggestions: boolean = false;

  // Timeout references for hiding suggestions
  private registrationNumberTimeout: any;
  private fuelTypeTimeout: any;
  private manufacturerTimeout: any;

  constructor(private apiService: ApiService, private authService: AuthService) { 
    this.isAdmin = this.authService.isAdmin();
  }

  ngOnInit(): void {
    this.loadBuses();
  }

  // Getter to dynamically bind to either newBus or selectedBus
  get currentBus(): Bus {
    return this.isEditing && this.selectedBus ? this.selectedBus : this.newBus;
  }

  loadBuses(): void {
    if (this.showAvailability) {
      this.loadBusesWithAvailability();
    } else {
      this.loadAllBuses();
    }
  }

  loadAllBuses(): void {
    this.apiService.getBuses().subscribe({
      next: (data) => {
        this.buses = data;
        this.filteredBuses = [...this.buses];
        this.extractSuggestions();
      },
      error: (error) => {
        console.error('Error fetching buses:', error);
        this.errorMessage = "Failed to load buses.";
        setTimeout(() => this.errorMessage = '', 5000);
      }
    });
  }

  // NEW METHOD: Load buses with availability
  loadBusesWithAvailability(): void {
    this.apiService.getBusesWithAvailability(this.selectedDate).subscribe({
      next: (data: BusAvailability[]) => {
        this.busAvailabilities = data;
        this.buses = data.map(ba => ba.bus);
        this.filteredBuses = [...this.buses];
        this.extractSuggestions();
      },
      error: (error) => {
        console.error('Error fetching buses with availability:', error);
        this.errorMessage = "Failed to load bus availability.";
        setTimeout(() => this.errorMessage = '', 5000);
      }
    });
  }

  // NEW METHOD: Toggle availability view
  toggleAvailabilityView(): void {
    this.showAvailability = !this.showAvailability;
    this.loadBuses();
  }

  // NEW METHOD: Check if a bus is available
  isBusAvailable(busId: number): boolean {
    if (!this.showAvailability) return true;
    
    const busAvailability = this.busAvailabilities.find(ba => ba.bus.busId === busId);
    return busAvailability ? busAvailability.isAvailable : true;
  }

  // NEW METHOD: Get availability status text
  getAvailabilityStatus(busId: number): string {
    if (!this.showAvailability) return 'N/A';
    
    const busAvailability = this.busAvailabilities.find(ba => ba.bus.busId === busId);
    return busAvailability?.isAvailable ? 'Available' : 'Assigned';
  }

  // NEW METHOD: Get availability badge class
  getAvailabilityClass(busId: number): string {
    if (!this.showAvailability) return 'bg-secondary';
    
    const busAvailability = this.busAvailabilities.find(ba => ba.bus.busId === busId);
    return busAvailability?.isAvailable ? 'bg-success' : 'bg-danger';
  }

  // Extract unique values for suggestions
  extractSuggestions(): void {
    this.registrationNumberSuggestions = [...new Set(this.buses.map(bus => bus.registrationNumber))];
    this.fuelTypeSuggestions = [...new Set(this.buses.map(bus => bus.fuelType))];
    this.manufacturerSuggestions = [...new Set(this.buses.map(bus => bus.manufacturer))];
  }

  // Filter buses based on search term and selected filter
  filterBuses(): void {
    if (!this.searchTerm) {
      this.filteredBuses = [...this.buses];
      return;
    }

    const term = this.searchTerm.toLowerCase();
    this.filteredBuses = this.buses.filter(bus => {
      if (this.selectedFilter === 'all') {
        return (
          bus.registrationNumber.toLowerCase().includes(term) ||
          bus.fuelType.toLowerCase().includes(term) ||
          bus.manufacturer.toLowerCase().includes(term) ||
          bus.capacity.toString().includes(term) ||
          bus.modelYear.toString().includes(term) ||
          (this.showAvailability && this.getAvailabilityStatus(bus.busId).toLowerCase().includes(term))
        );
      } else if (this.selectedFilter === 'availability') {
        return this.getAvailabilityStatus(bus.busId).toLowerCase().includes(term);
      } else {
        const value = bus[this.selectedFilter as keyof Bus];
        return value?.toString().toLowerCase().includes(term);
      }
    });
  }

  // Clear search and show all buses
  clearSearch(): void {
    this.searchTerm = '';
    this.filteredBuses = [...this.buses];
  }

  // Filter suggestions based on input
  filterSuggestions(field: string, value: string): string[] {
    const suggestions = this.getSuggestionsForField(field);
    return suggestions.filter(s => s.toLowerCase().includes(value.toLowerCase()));
  }

  getSuggestionsForField(field: string): string[] {
    switch(field) {
      case 'registrationNumber': return this.registrationNumberSuggestions;
      case 'fuelType': return this.fuelTypeSuggestions;
      case 'manufacturer': return this.manufacturerSuggestions;
      default: return [];
    }
  }

  // Select a suggestion
  selectSuggestion(field: string, value: string): void {
    if (this.isEditing && this.selectedBus) {
      (this.selectedBus as any)[field] = value;
    } else {
      (this.newBus as any)[field] = value;
    }
    this.hideAllSuggestions();
  }

  // Hide all suggestion dropdowns
  hideAllSuggestions(): void {
    this.showRegistrationNumberSuggestions = false;
    this.showFuelTypeSuggestions = false;
    this.showManufacturerSuggestions = false;
  }

  // Hide suggestion with delay
  hideSuggestionWithDelay(field: string): void {
    if (field === 'registrationNumber') {
      clearTimeout(this.registrationNumberTimeout);
      this.registrationNumberTimeout = setTimeout(() => {
        this.showRegistrationNumberSuggestions = false;
      }, 150);
    } else if (field === 'fuelType') {
      clearTimeout(this.fuelTypeTimeout);
      this.fuelTypeTimeout = setTimeout(() => {
        this.showFuelTypeSuggestions = false;
      }, 150);
    } else if (field === 'manufacturer') {
      clearTimeout(this.manufacturerTimeout);
      this.manufacturerTimeout = setTimeout(() => {
        this.showManufacturerSuggestions = false;
      }, 150);
    }
  }

  // Open modal for adding new bus
  openAddModal(): void {
    this.isEditing = false;
    this.newBus = {} as Bus;
    this.errorMessage = '';
    this.successMessage = '';
    this.showModal = true;
  }

  // Open modal for editing bus
  openEditModal(bus: Bus): void {
    this.isEditing = true;
    this.selectedBus = { ...bus };
    this.errorMessage = '';
    this.successMessage = '';
    this.showModal = true;
  }

  // Close modal
  closeModal(): void {
    this.showModal = false;
    this.isEditing = false;
    this.selectedBus = null;
    this.newBus = {} as Bus;
    this.hideAllSuggestions();
  }

  // Check if registration number already exists
  isRegistrationNumberExists(registrationNumber: string): boolean {
    return this.buses.some(bus => 
      bus.registrationNumber.toLowerCase() === registrationNumber.toLowerCase() &&
      (!this.isEditing || bus.busId !== this.selectedBus?.busId)
    );
  }

  onCreate(): void {
    // Check if registration number already exists
    if (this.isRegistrationNumberExists(this.newBus.registrationNumber)) {
      this.errorMessage = 'A bus with this registration number already exists.';
      return;
    }

    this.apiService.addBus(this.newBus).subscribe({
      next: () => {
        this.loadBuses();
        this.closeModal();
        this.successMessage = 'Bus added successfully!';
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error adding bus:', error);
        if (error.status === 400 && error.error?.message?.includes('registration number')) {
          this.errorMessage = 'A bus with this registration number already exists.';
        } else {
          this.errorMessage = 'Failed to add bus. Please try again.';
        }
      }
    });
  }

  onUpdate(): void {
    if (this.selectedBus) {
      // Check if registration number already exists (excluding current bus)
      if (this.isRegistrationNumberExists(this.selectedBus.registrationNumber)) {
        this.errorMessage = 'A bus with this registration number already exists.';
        return;
      }

      this.apiService.updateBus(this.selectedBus).subscribe({
        next: () => {
          this.loadBuses();
          this.closeModal();
          this.successMessage = 'Bus updated successfully!';
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (error: HttpErrorResponse) => {
          console.error('Error updating bus:', error);
          if (error.status === 400 && error.error?.message?.includes('registration number')) {
            this.errorMessage = 'A bus with this registration number already exists.';
          } else {
            this.errorMessage = 'Failed to update bus. Please try again.';
          }
        }
      });
    }
  }

  onDelete(id: number): void {
    if (confirm('Are you sure you want to delete this bus?')) {
      this.apiService.deleteBus(id).subscribe({
        next: () => {
          this.loadBuses();
          this.successMessage = 'Bus deleted successfully!';
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (error) => {
          console.error('Error deleting bus:', error);
          this.errorMessage = 'Failed to delete bus. Please try again.';
          setTimeout(() => this.errorMessage = '', 5000);
        }
      });
    }
  }

  // Optional: Improve performance of *ngFor
  trackByBusId(index: number, bus: Bus): number {
    return bus.busId;
  }
}
