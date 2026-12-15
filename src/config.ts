import type {LocalityInfo, ServicePackageConfig, TransmissionOption} from './types';

// ============================================================================
// DRIVEMYCAR CONFIGURATION CONSTANTS
// Update DISPATCH_PHONE and ADMIN_PIN here to configure production dispatch.
// ============================================================================
export const DISPATCH_PHONE = '919999999999';
export const ADMIN_PIN = '2026';

export const BRAND_NAME = 'DriveMyCar';
export const BRAND_TAGLINE = 'Trusted Drivers. Zero Cancellations.';
export const HERO_IMAGE_PATH = '/src/assets/images/hero_pune_expressway_1797325386793.jpg';

export const EV_LUXURY_SURCHARGE = 200;

export const LOCALITIES: LocalityInfo[] = [
  {name: 'Baner', zone: 'Pune West'},
  {name: 'Wakad', zone: 'Pune West'},
  {name: 'Hinjawadi', zone: 'Pune West'},
  {name: 'Kothrud', zone: 'Pune West'},
  {name: 'Viman Nagar', zone: 'Pune East'},
  {name: 'Kharadi', zone: 'Pune East'},
  {name: 'Hadapsar', zone: 'Pune East'},
  {name: 'Pimple Saudagar', zone: 'PCMC'},
  {name: 'Chinchwad', zone: 'PCMC'},
];

export const ZONES = ['Pune West', 'Pune East', 'PCMC'] as const;

export const TRANSMISSION_OPTIONS: TransmissionOption[] = [
  {
    id: 'Manual',
    label: 'Manual',
    shortDesc: 'Hatchback & Sedan',
    surcharge: 0,
  },
  {
    id: 'Automatic',
    label: 'Automatic',
    shortDesc: 'AT / CVT / DSG / DCT',
    surcharge: 0,
  },
  {
    id: 'EV',
    label: 'EV',
    shortDesc: 'Nexon EV, BYD, MG ZS',
    surcharge: EV_LUXURY_SURCHARGE,
  },
  {
    id: 'Luxury/SUV',
    label: 'Luxury / SUV',
    shortDesc: 'BMW, Merc, Fortuner',
    surcharge: EV_LUXURY_SURCHARGE,
  },
];

export const SERVICE_PACKAGES: ServicePackageConfig = {
  local: {
    id: 'local',
    title: 'Local Hourly',
    subtitle: 'City errands, meetings & family drives',
    startingPrice: 499,
    options: [
      {id: '4hr', label: '4 Hours', price: 499, detail: 'Ideal for quick meetings & errands'},
      {id: '8hr', label: '8 Hours', price: 899, detail: 'Full workday coverage across Pune'},
      {id: '12hr', label: '12 Hours', price: 1299, detail: 'Extended day & evening events'},
    ],
  },
  airport: {
    id: 'airport',
    title: 'Pune–Mumbai Airport',
    subtitle: 'One-way flat drop to CSMIA T1 / T2',
    flatPrice: 2499,
    defaultDrop: 'Mumbai Airport (CSMIA Terminal 2)',
    detail: 'Zero return-fare hassle · Expressway certified driver',
  },
  outstation: {
    id: 'outstation',
    title: 'Outstation Trips',
    subtitle: 'Ghat & highway specialists for weekend getaways',
    startingPrice: 1499,
    options: [
      {id: 'lonavala', label: 'Lonavala', price: 1499, defaultDrop: 'Lonavala / Khandala', isPerDay: false},
      {id: 'mahabaleshwar', label: 'Mahabaleshwar', price: 2999, defaultDrop: 'Mahabaleshwar / Panchgani', isPerDay: false},
      {id: 'shirdi', label: 'Shirdi', price: 2799, defaultDrop: 'Shirdi Sai Baba Temple', isPerDay: false},
      {id: 'custom', label: 'Custom Outstation', price: 1999, defaultDrop: '', isPerDay: true},
    ],
  },
  monthly: {
    id: 'monthly',
    title: 'Monthly IT Commute Pass',
    subtitle: 'Dedicated daily chauffeur for IT corridor commutes',
    flatPrice: 14999,
    hubs: [
      {id: 'hinjawadi', label: 'Hinjawadi IT Park', defaultDrop: 'Hinjawadi Rajiv Gandhi Infotech Park'},
      {id: 'kharadi', label: 'Kharadi EON / WTC', defaultDrop: 'EON Free Zone / WTC Kharadi'},
      {id: 'magarpatta', label: 'Magarpatta Cybercity', defaultDrop: 'Magarpatta Cybercity, Hadapsar'},
    ],
  },
};

export const DRIVER_SKILLS = ['Manual', 'Automatic', 'EV', 'Luxury', 'Expressway'] as const;
