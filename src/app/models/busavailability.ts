import { Bus } from "./bus";

export interface BusAvailability {
    bus: Bus;
    isAvailable: boolean;
    assignedTripId?: number;
}
