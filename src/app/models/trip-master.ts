import {Bus} from './bus';
import {Trip} from './trip';

export interface TripMaster{
    tripMasterId: number;
    busId: number;
    tripId: number;
    numberOfPassengers: number;
    tripDate: string;
    conductorName: string;
    driverName: string;

    bus?: Bus;
    trip?: Trip;
}