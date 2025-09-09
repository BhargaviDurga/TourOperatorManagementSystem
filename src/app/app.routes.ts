import { Routes } from '@angular/router';
import { BusComponent } from './components/bus/bus.component';
import { TripComponent } from './components/trip/trip.component';
import { TripMasterComponent } from './components/trip-master/trip-master.component';
import { LoginComponent } from './components/login/login.component';
import { RegistrationComponent } from './components/registration/registration.component';
import { HomeComponent } from './components/home/home.component';
import { AdminComponent } from './components/admin/admin.component';
import { authGuard } from './guards/auth.guard';
import { roleGuard } from './guards/role.guard';
import  {UnauthorizedComponent} from './components/unauthorized/unauthorized.component';

export const routes: Routes = [
  { path: '', redirectTo: '/home', pathMatch: 'full' },
  { path: 'home', component: HomeComponent },
  { path: 'buses', component: BusComponent, canActivate: [authGuard] },
  { path: 'trips', component: TripComponent, canActivate: [authGuard]  },
  { path: 'assignments', component: TripMasterComponent, canActivate: [authGuard] },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegistrationComponent },
  { 
    path: 'admin', 
    component: AdminComponent, 
    canActivate: [authGuard, roleGuard],
    data: { roles: ['Admin', 'admin'] } // Allow both 'Admin' and 'admin'
  },
  { path: 'unauthorized', component: UnauthorizedComponent },
  { path: '**', redirectTo: '/home' }
];