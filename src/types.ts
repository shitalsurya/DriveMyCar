export type ZoneName = 'Pune West' | 'Pune East' | 'PCMC';

export type ServiceType = 'local' | 'airport' | 'outstation' | 'monthly';

export type TransmissionType = 'Manual' | 'Automatic' | 'EV' | 'Luxury/SUV';

export type DriverSkill = 'Manual' | 'Automatic' | 'EV' | 'Luxury' | 'Expressway';

export type DriverStatus = 'Available' | 'On Trip' | 'Off Duty';

export type BookingStatus = 'Pending' | 'Assigned' | 'Completed' | 'Cancelled';

export type RegenPreference = 'Low' | 'Medium' | 'High / One-Pedal' | 'N/A (ICE Luxury)';

export interface LocalityInfo {
  name: string;
  zone: ZoneName;
}

export interface TransmissionOption {
  id: TransmissionType;
  label: string;
  shortDesc: string;
  surcharge: number;
}

export interface ServicePackageConfig {
  local: {
    id: 'local';
    title: string;
    subtitle: string;
    startingPrice: number;
    options: Array<{id: string; label: string; price: number; detail: string}>;
  };
  airport: {
    id: 'airport';
    title: string;
    subtitle: string;
    flatPrice: number;
    defaultDrop: string;
    detail: string;
  };
  outstation: {
    id: 'outstation';
    title: string;
    subtitle: string;
    startingPrice: number;
    options: Array<{
      id: string;
      label: string;
      price: number;
      defaultDrop: string;
      isPerDay: boolean;
    }>;
  };
  monthly: {
    id: 'monthly';
    title: string;
    subtitle: string;
    flatPrice: number;
    hubs: Array<{id: string; label: string; defaultDrop: string}>;
  };
}

export interface EVLuxuryChecklist {
  batteryPercent: number;
  regenPreference: RegenPreference;
  valetPinReady: boolean;
}

export interface Driver {
  id: string;
  badgeId: string;
  name: string;
  phone: string; // 10-digit Indian mobile number
  zone: ZoneName;
  homeLocality: string;
  skills: DriverSkill[];
  status: DriverStatus;
  experienceYears: number;
  kycVerified: boolean;
}

export interface Booking {
  id: string; // e.g., DMC-101
  createdAt: string;
  serviceType: ServiceType;
  packageLabel: string; // e.g., "Local Hourly (8 Hours)"
  durationLabel: string; // e.g., "8 Hours", "1 Day", "One-Way (~3.5 hrs)"
  distanceKm: number; // Approx. one-way distance in km
  baseFare: number;
  surcharge: number;
  estimatedFare: number;
  transmission: TransmissionType;
  pickupLocality: string;
  zone: ZoneName;
  dropLocation: string;
  date: string; // YYYY-MM-DD
  pickupTime: string; // HH:mm
  customerName: string;
  customerPhone: string; // 10-digit
  carModel: string;
  expresswayCertifiedRequired: boolean;
  evLuxuryChecklist?: EVLuxuryChecklist;
  status: BookingStatus;
  assignedDriverId?: string;
  assignedDriverName?: string;
  assignedDriverPhone?: string;
  assignedDriverBadgeId?: string;
}

export interface SavedGarage {
  customerName: string;
  customerPhone: string;
  carModel: string;
  transmission: TransmissionType;
  updatedAt: string;
}
