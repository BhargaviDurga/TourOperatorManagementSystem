import { Injectable } from '@angular/core';
import {HttpClient, HttpHeaders} from '@angular/common/http';
import {Observable, tap} from 'rxjs';
import {Bus} from '../models/bus';
import {Trip} from '../models/trip';
import {TripMaster} from '../models/trip-master';
import { User, LoginUser, AuthResponse } from '../models/user';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { BusAvailability } from '../models/busavailability';

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  private apiUrl = 'http://localhost:5260/api';

  constructor(private http: HttpClient, private router: Router, private authService: AuthService) { }

  //Auth Methods
  register(user : User): Observable<any>{
    return this.http.post(`${this.apiUrl}/Account/register`, user);
  }
  //register-admin
  login(credentials: LoginUser): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/account/login`, credentials).pipe(
      tap(response => {
        // Use AuthService to store token and user
        this.authService.setToken(response.token);
        this.authService.setCurrentUser(response.user);
      })
    );
  }

  getBusesWithAvailability(date: string): Observable<BusAvailability[]> {
    return this.http.get<BusAvailability[]>(`${this.apiUrl}/Buses/availability/${date}`, {headers: this.getAuthHeaders()});
  }


  //Bus Methods
  getBuses(): Observable<Bus[]>{
    return this.http.get<Bus[]>(`${this.apiUrl}/Buses`, {headers: this.getAuthHeaders()});
  }
  getBus(id: number): Observable<Bus>{
    return this.http.get<Bus>(`${this.apiUrl}/Buses/${id}`, {headers: this.getAuthHeaders()});
  }
  addBus(bus: Bus): Observable<Bus>{
    return this.http.post<Bus>(`${this.apiUrl}/Buses`, bus, {headers: this.getAuthHeaders()});
  }
  updateBus(bus: Bus): Observable<any>{
    return this.http.put<Bus>(`${this.apiUrl}/Buses/${bus.busId}`, bus, {headers: this.getAuthHeaders()});
  }
  deleteBus(id: number): Observable<any>{
    return this.http.delete<Bus>(`${this.apiUrl}/Buses/${id}`, {headers: this.getAuthHeaders()});
  }
  //getbusbyname

  //Trip Methods
  getTrips(): Observable<Trip[]>{
    return this.http.get<Trip[]>(`${this.apiUrl}/Trips`, {headers: this.getAuthHeaders()});
  }
  getTrip(id: number): Observable<Trip>{
    return this.http.get<Trip>(`${this.apiUrl}/Trips/${id}`, {headers: this.getAuthHeaders()});
  }
  addTrip(trip: Trip): Observable<Trip>{
    return this.http.post<Trip>(`${this.apiUrl}/Trips`, trip, {headers: this.getAuthHeaders()});
  }
  updateTrip(trip: Trip): Observable<any>{
    return this.http.put<Trip>(`${this.apiUrl}/Trips/${trip.tripId}`, trip, {headers: this.getAuthHeaders()});
  }
  deleteTrip(id: number): Observable<any>{
    return this.http.delete<Trip>(`${this.apiUrl}/Trips/${id}`, {headers: this.getAuthHeaders()});
  }
  //gettripbyname

  //TripMaster Methods
  getTripMasters(): Observable<TripMaster[]>{
    return this.http.get<TripMaster[]>(`${this.apiUrl}/TripMasters`, {headers: this.getAuthHeaders()});
  }
  getTripMaster(id: number): Observable<TripMaster>{
    return this.http.get<TripMaster>(`${this.apiUrl}/TripMasters/${id}`, {headers: this.getAuthHeaders()});
  }
  addTripMaster(tripMaster: TripMaster): Observable<TripMaster>{
    return this.http.post<TripMaster>(`${this.apiUrl}/TripMasters`, tripMaster, {headers: this.getAuthHeaders()});
  }
  updateTripMaster(tripMaster: TripMaster): Observable<any>{
    return this.http.put<TripMaster>(`${this.apiUrl}/TripMasters/${tripMaster.tripMasterId}`, tripMaster, {headers: this.getAuthHeaders()});
  }
  deleteTripMaster(id: number): Observable<any>{
    return this.http.delete<TripMaster>(`${this.apiUrl}/TripMasters/${id}`, {headers: this.getAuthHeaders()});
  }
  //gettripmasterbyname

  private getAuthHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    if (token) {
      return new HttpHeaders().set('Authorization', `Bearer ${token}`);
    }
    return new HttpHeaders();
  }


  isLoggedIn(): boolean {
    return this.authService.isAuthenticated();
  }

  // Logout user (delegates to AuthService)
  logout(): void {
    this.authService.logout();
  }
  

// Check if user is admin
isAdmin(): boolean {
  return this.authService.isAdmin();
}

  // In api.service.ts
// In api.service.ts
getUsers(): Observable<User[]> {
  return this.http.get<User[]>(`${this.apiUrl}/account/users`, { headers: this.getAuthHeaders() });
}

getCurrentUser(): Observable<User> {
  return this.http.get<User>(`${this.apiUrl}/account/users/current`, { headers: this.getAuthHeaders() });
}

updateUserRole(userId: string, role: string): Observable<User> {
  return this.http.patch<User>(`${this.apiUrl}/account/users/${userId}/role`, { role }, { headers: this.getAuthHeaders() });
}

registerAdmin(user: User): Observable<User> {
  return this.http.post<User>(`${this.apiUrl}/account/register-admin`, {
    username: user.username,
    email: user.email,
    password: user.password
  });
}

// isAuthenticated(): boolean {
//   const token = localStorage.getItem('authToken');
//   return !!token;
// }


}
