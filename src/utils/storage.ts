import {DISPATCH_PHONE, LOCALITIES} from '../config';
import {createSeedBookings, SEED_DRIVERS} from '../data/seedData';
import type {Booking, Driver, DriverSkill, SavedGarage, TransmissionType, ZoneName} from '../types';

const KEYS = {
  DRIVERS: 'dmc_drivers_v1',
  BOOKINGS: 'dmc_bookings_v1',
  GARAGE: 'dmc_saved_garage_v1',
} as const;

export function getZoneForLocality(locality: string): ZoneName {
  const normalized = locality.trim().toLowerCase();
  const exact = LOCALITIES.find((l) => l.name.toLowerCase() === normalized);
  if (exact) return exact.zone;

  if (/baner|wakad|hinjawadi|hinjewadi|kothrud|aundh|pashan|balewadi|bavdhan|sus|warje/i.test(normalized)) {
    return 'Pune West';
  }
  if (/viman|kharadi|hadapsar|magarpatta|kalyani|koregaon|wagholi|yerwada|mundhwa|undri/i.test(normalized)) {
    return 'Pune East';
  }
  if (/pimple|chinchwad|pimpri|nigdi|akurdi|ravet|punawale|bhosari|moshi|sangvi/i.test(normalized)) {
    return 'PCMC';
  }
  return 'Pune West';
}

export function getRequiredSkillForTransmission(transmission: TransmissionType): DriverSkill {
  if (transmission === 'Luxury/SUV') return 'Luxury';
  return transmission;
}

export function loadDrivers(): Driver[] {
  try {
    const raw = localStorage.getItem(KEYS.DRIVERS);
    if (!raw) {
      localStorage.setItem(KEYS.DRIVERS, JSON.stringify(SEED_DRIVERS));
      return SEED_DRIVERS;
    }
    const parsed = JSON.parse(raw) as Driver[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(KEYS.DRIVERS, JSON.stringify(SEED_DRIVERS));
      return SEED_DRIVERS;
    }
    return parsed;
  } catch {
    return SEED_DRIVERS;
  }
}

export function saveDrivers(drivers: Driver[]): void {
  try {
    localStorage.setItem(KEYS.DRIVERS, JSON.stringify(drivers));
  } catch {
    // Storage quota fallback silently ignored
  }
}

export function loadBookings(): Booking[] {
  try {
    const raw = localStorage.getItem(KEYS.BOOKINGS);
    if (!raw) {
      const seed = createSeedBookings();
      localStorage.setItem(KEYS.BOOKINGS, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as Booking[];
    if (!Array.isArray(parsed)) {
      const seed = createSeedBookings();
      localStorage.setItem(KEYS.BOOKINGS, JSON.stringify(seed));
      return seed;
    }
    return parsed
      .map((b) => ({
        ...b,
        durationLabel: b.durationLabel || 'Standard',
        distanceKm: typeof b.distanceKm === 'number' ? b.distanceKm : 35,
      }))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch {
    return createSeedBookings();
  }
}

export function saveBookings(bookings: Booking[]): void {
  try {
    localStorage.setItem(KEYS.BOOKINGS, JSON.stringify(bookings));
  } catch {
    // Storage quota fallback silently ignored
  }
}

export function loadSavedGarage(): SavedGarage | null {
  try {
    const raw = localStorage.getItem(KEYS.GARAGE);
    if (!raw) return null;
    return JSON.parse(raw) as SavedGarage;
  } catch {
    return null;
  }
}

export function saveGarage(garage: SavedGarage): void {
  try {
    localStorage.setItem(KEYS.GARAGE, JSON.stringify(garage));
  } catch {
    // ignore
  }
}

export function clearSavedGarage(): void {
  try {
    localStorage.removeItem(KEYS.GARAGE);
  } catch {
    // ignore
  }
}

export function resetDemoData(): {drivers: Driver[]; bookings: Booking[]} {
  const drivers = SEED_DRIVERS.map((d) => ({...d, skills: [...d.skills]}));
  const bookings = createSeedBookings();
  saveDrivers(drivers);
  saveBookings(bookings);
  return {drivers, bookings};
}

export function generateBookingId(existingBookings: Booking[]): string {
  const existingNums = existingBookings
    .map((b) => {
      const match = b.id.match(/^DMC-(\d+)$/);
      return match ? parseInt(match[1], 10) : 0;
    })
    .filter((n) => n > 0);
  const maxNum = existingNums.length > 0 ? Math.max(...existingNums) : 100;
  return `DMC-${String(maxNum + 1).padStart(3, '0')}`;
}

export interface ScoredDriver {
  driver: Driver;
  score: number;
  zoneMatch: boolean;
  skillMatch: boolean;
  expresswayMatch: boolean;
  matchLabel: string;
}

export function rankAvailableDriversForBooking(
  drivers: Driver[],
  booking: Booking,
): ScoredDriver[] {
  const requiredSkill = getRequiredSkillForTransmission(booking.transmission);
  const available = drivers.filter((d) => d.status === 'Available');

  return available
    .map((driver) => {
      const zoneMatch = driver.zone === booking.zone;
      const localityMatch =
        driver.homeLocality.toLowerCase() === booking.pickupLocality.trim().toLowerCase();
      const skillMatch = driver.skills.includes(requiredSkill);
      const expresswayMatch =
        !booking.expresswayCertifiedRequired || driver.skills.includes('Expressway');

      let score = 0;
      if (zoneMatch) score += 100;
      if (localityMatch) score += 25;
      if (skillMatch) score += 80;
      if (booking.expresswayCertifiedRequired && expresswayMatch) score += 40;
      score += driver.experienceYears;

      let matchLabel = 'Available Fleet';
      if (zoneMatch && skillMatch && expresswayMatch) {
        matchLabel = booking.expresswayCertifiedRequired
          ? `Best Match · ${driver.zone} + ${requiredSkill} + Expressway`
          : `Best Match · ${driver.zone} + ${requiredSkill}`;
      } else if (zoneMatch && skillMatch) {
        matchLabel = `Zone + ${requiredSkill} Match`;
      } else if (zoneMatch) {
        matchLabel = `Same Zone (${driver.zone})`;
      } else if (skillMatch) {
        matchLabel = `${requiredSkill} Specialist (${driver.zone})`;
      }

      return {
        driver,
        score,
        zoneMatch,
        skillMatch,
        expresswayMatch,
        matchLabel,
      };
    })
    .sort((a, b) => b.score - a.score);
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function formatDisplayDateTime(date: string, time: string): string {
  if (!date) return time || '';
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const datePart = dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  if (!time) return datePart;
  const [hh, mm] = time.split(':').map(Number);
  const ampm = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${datePart}, ${h12}:${String(mm || 0).padStart(2, '0')} ${ampm}`;
}

// ============================================================================
// WHATSAPP DEEP LINK & MESSAGE BUILDERS
// ============================================================================

export function buildCustomerWhatsAppMessage(booking: Booking): string {
  const lines = [
    `*DriveMyCar — Booking Confirmation Request*`,
    `Booking ID: *${booking.id}*`,
    `Service: ${booking.packageLabel}`,
    `Duration: ${booking.durationLabel} | Approx. One-Way: ${booking.distanceKm} km`,
    `Customer: ${booking.customerName} (+91 ${booking.customerPhone})`,
    `Car: ${booking.carModel} (${booking.transmission})`,
    `Pickup: ${booking.pickupLocality} (${booking.zone})`,
    `Drop: ${booking.dropLocation}`,
    `Date & Time: ${formatDisplayDateTime(booking.date, booking.pickupTime)}`,
    `Flat-rate Estimate: *${formatINR(booking.estimatedFare)}* (Tolls, parking & fuel paid by car owner)`,
  ];

  if (booking.expresswayCertifiedRequired) {
    lines.push(`Advisory: Expressway & Ghat Certified Driver Included`);
  }

  if (booking.evLuxuryChecklist) {
    lines.push(
      `Pre-Trip Handover: Battery ${booking.evLuxuryChecklist.batteryPercent}% | Regen: ${booking.evLuxuryChecklist.regenPreference} | Valet PIN Ready: ${booking.evLuxuryChecklist.valetPinReady ? 'Yes' : 'No'}`,
    );
  }

  lines.push(`Zero-Cancellation Standby Driver Guaranteed.`);
  return lines.join('\n');
}

export function buildCustomerWhatsAppUrl(booking: Booking): string {
  const cleanPhone = DISPATCH_PHONE.replace(/\D/g, '');
  const text = encodeURIComponent(buildCustomerWhatsAppMessage(booking));
  return `https://wa.me/${cleanPhone}?text=${text}`;
}

export function buildDriverDutySlipMessage(booking: Booking, driver: Driver): string {
  const lines = [
    `*DriveMyCar — DUTY SLIP (${booking.id})*`,
    `Namaskar ${driver.name} (${driver.badgeId}),`,
    `You are assigned the following trip:`,
    ``,
    `Booking ID: *${booking.id}*`,
    `Package: ${booking.packageLabel}`,
    `Customer: ${booking.customerName}`,
    `Customer Phone: +91 ${booking.customerPhone}`,
    `Car & Gear: ${booking.carModel} (${booking.transmission})`,
    `Pickup: ${booking.pickupLocality}`,
    `Drop: ${booking.dropLocation}`,
    `Reporting Time: *${formatDisplayDateTime(booking.date, booking.pickupTime)}*`,
    `Estimated Fare: ${formatINR(booking.estimatedFare)}`,
  ];

  if (booking.evLuxuryChecklist) {
    lines.push(
      `EV/Luxury Note: Battery ${booking.evLuxuryChecklist.batteryPercent}% | Regen: ${booking.evLuxuryChecklist.regenPreference}`,
    );
  }

  lines.push(``, `Please report 15 mins early in uniform. Reply OK to confirm duty.`);
  return lines.join('\n');
}

export function buildDriverDutySlipUrl(booking: Booking, driver: Driver): string {
  const cleanDriverPhone = driver.phone.replace(/\D/g, '');
  const text = encodeURIComponent(buildDriverDutySlipMessage(booking, driver));
  return `https://wa.me/91${cleanDriverPhone}?text=${text}`;
}

export function buildMyGatePassText(booking: Booking, driver: Driver): string {
  return [
    `MyGate / Society Gate Entry Pass`,
    `Visitor Name: ${driver.name}`,
    `Mobile: +91 ${driver.phone}`,
    `Company: DriveMyCar (Verified In-House Chauffeur)`,
    `Badge ID: ${driver.badgeId} | Police & Aadhaar KYC Verified`,
    `Booking Ref: ${booking.id}`,
    `Reporting Time: ${formatDisplayDateTime(booking.date, booking.pickupTime)}`,
  ].join('\n');
}

export function buildCustomerKycMessage(booking: Booking, driver: Driver): string {
  return [
    `*DriveMyCar — Verified Driver Assigned (${booking.id})*`,
    `Hello ${booking.customerName}, your chauffeur has been assigned with Zero-Cancellation guarantee:`,
    ``,
    `Driver Name: *${driver.name}*`,
    `Mobile: *+91 ${driver.phone}*`,
    `Verification: Verified In-House Fleet (${driver.badgeId}) · ${driver.experienceYears} yrs exp`,
    `Skills: ${driver.skills.join(' • ')}`,
    `Trip: ${booking.pickupLocality} → ${booking.dropLocation}`,
    `Reporting: ${formatDisplayDateTime(booking.date, booking.pickupTime)}`,
    ``,
    `--- COPY FOR MYGATE / SOCIETY ENTRY ---`,
    buildMyGatePassText(booking, driver),
  ].join('\n');
}

export function buildCustomerKycUrl(booking: Booking, driver: Driver): string {
  const cleanCustomerPhone = booking.customerPhone.replace(/\D/g, '');
  const text = encodeURIComponent(buildCustomerKycMessage(booking, driver));
  return `https://wa.me/91${cleanCustomerPhone}?text=${text}`;
}
