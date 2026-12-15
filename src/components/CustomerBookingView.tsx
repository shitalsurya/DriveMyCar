import React, {useMemo, useState} from 'react';
import {
  BatteryCharging,
  Building2,
  Calendar,
  Car,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  KeyRound,
  MapPin,
  MessageCircle,
  Mountain,
  Navigation,
  Plane,
  ShieldCheck,
  Trash2,
  UserCheck,
  Wand2,
  Zap,
} from 'lucide-react';
import {
  BRAND_NAME,
  BRAND_TAGLINE,
  HERO_IMAGE_PATH,
  LOCALITIES,
  SERVICE_PACKAGES,
  TRANSMISSION_OPTIONS,
} from '../config';
import type {
  Booking,
  EVLuxuryChecklist,
  RegenPreference,
  SavedGarage,
  ServiceType,
  TransmissionType,
} from '../types';
import {
  buildCustomerWhatsAppMessage,
  buildCustomerWhatsAppUrl,
  formatDisplayDateTime,
  formatINR,
  generateBookingId,
  getZoneForLocality,
} from '../utils/storage';

interface CustomerBookingViewProps {
  bookings: Booking[];
  savedGarage: SavedGarage | null;
  onCreateBooking: (booking: Booking, garageToSave?: SavedGarage) => void;
  onClearGarage: () => void;
}

const DEFAULT_DISTANCES: Record<string, number> = {
  local: 35,
  airport: 150,
  lonavala: 65,
  mahabaleshwar: 120,
  shirdi: 185,
  custom: 150,
  monthly: 24,
};

function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDefaultPickupTime(): string {
  const now = new Date();
  now.setHours(now.getHours() + 1, 0, 0, 0);
  return `${String(now.getHours()).padStart(2, '0')}:00`;
}

export const CustomerBookingView: React.FC<CustomerBookingViewProps> = ({
  bookings,
  savedGarage,
  onCreateBooking,
  onClearGarage,
}) => {
  // Service & Package Selection
  const [serviceType, setServiceType] = useState<ServiceType>('local');
  const [localOptionId, setLocalOptionId] = useState<string>('8hr');
  const [outstationOptionId, setOutstationOptionId] = useState<string>('lonavala');
  const [outstationDays, setOutstationDays] = useState<number>(1);
  const [monthlyHubId, setMonthlyHubId] = useState<string>('hinjawadi');
  const [distanceKm, setDistanceKm] = useState<number>(DEFAULT_DISTANCES.local);

  // Car & Trip Details
  const [transmission, setTransmission] = useState<TransmissionType>('Automatic');
  const [pickupLocality, setPickupLocality] = useState<string>('Baner');
  const [dropLocation, setDropLocation] = useState<string>('');
  const [date, setDate] = useState<string>(getTodayISO);
  const [pickupTime, setPickupTime] = useState<string>(getDefaultPickupTime);
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [carModel, setCarModel] = useState<string>('');
  const [saveToGarage, setSaveToGarage] = useState<boolean>(true);

  // EV / Luxury Pre-Trip Handover Checklist
  const [batteryPercent, setBatteryPercent] = useState<number>(85);
  const [regenPreference, setRegenPreference] = useState<RegenPreference>('Medium');
  const [valetPinReady, setValetPinReady] = useState<boolean>(true);

  // UI Feedback
  const [formError, setFormError] = useState<string>('');
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState<boolean>(false);
  const [garageAppliedNotice, setGarageAppliedNotice] = useState<boolean>(false);
  const [sampleFilledNotice, setSampleFilledNotice] = useState<boolean>(false);

  const isExpresswayOrGhat = serviceType === 'airport' || serviceType === 'outstation';
  const isEvOrLuxury = transmission === 'EV' || transmission === 'Luxury/SUV';

  const handleSelectService = (nextService: ServiceType) => {
    setServiceType(nextService);
    setFormError('');
    if (nextService === 'airport') {
      setDropLocation(SERVICE_PACKAGES.airport.defaultDrop);
      setDistanceKm(DEFAULT_DISTANCES.airport);
    } else if (nextService === 'outstation') {
      const opt =
        SERVICE_PACKAGES.outstation.options.find((o) => o.id === outstationOptionId) ??
        SERVICE_PACKAGES.outstation.options[0];
      setDropLocation(opt.defaultDrop);
      setDistanceKm(DEFAULT_DISTANCES[opt.id] ?? 120);
    } else if (nextService === 'monthly') {
      const hub =
        SERVICE_PACKAGES.monthly.hubs.find((h) => h.id === monthlyHubId) ??
        SERVICE_PACKAGES.monthly.hubs[0];
      setDropLocation(hub.defaultDrop);
      setDistanceKm(DEFAULT_DISTANCES.monthly);
    } else {
      setDistanceKm(DEFAULT_DISTANCES.local);
      if (
        dropLocation === SERVICE_PACKAGES.airport.defaultDrop ||
        SERVICE_PACKAGES.outstation.options.some((o) => o.defaultDrop === dropLocation) ||
        SERVICE_PACKAGES.monthly.hubs.some((h) => h.defaultDrop === dropLocation)
      ) {
        setDropLocation('');
      }
    }
  };

  const handleSelectOutstationOption = (optId: string) => {
    setOutstationOptionId(optId);
    const opt = SERVICE_PACKAGES.outstation.options.find((o) => o.id === optId);
    if (opt) {
      setDropLocation(opt.defaultDrop);
      setDistanceKm(DEFAULT_DISTANCES[opt.id] ?? 150);
    }
  };

  const handleSelectMonthlyHub = (hubId: string) => {
    setMonthlyHubId(hubId);
    const hub = SERVICE_PACKAGES.monthly.hubs.find((h) => h.id === hubId);
    if (hub) {
      setDropLocation(hub.defaultDrop);
    }
  };

  const handleApplyGarage = () => {
    if (!savedGarage) return;
    setCustomerName(savedGarage.customerName);
    setCustomerPhone(savedGarage.customerPhone);
    setCarModel(savedGarage.carModel);
    setTransmission(savedGarage.transmission);
    if (savedGarage.transmission === 'Luxury/SUV') {
      setRegenPreference('N/A (ICE Luxury)');
    } else if (savedGarage.transmission === 'EV') {
      setRegenPreference('Medium');
    }
    setGarageAppliedNotice(true);
    setTimeout(() => setGarageAppliedNotice(false), 2200);
  };

  const handleFillSampleDetails = () => {
    setCustomerName('Nikhil Kulkarni');
    setCustomerPhone('9823045619');
    setCarModel('Tata Nexon EV Empowered+');
    setTransmission('EV');
    setRegenPreference('Medium');
    setBatteryPercent(90);
    setValetPinReady(true);
    setPickupLocality('Baner');
    if (!dropLocation.trim()) {
      setDropLocation(
        serviceType === 'airport'
          ? SERVICE_PACKAGES.airport.defaultDrop
          : serviceType === 'local'
            ? 'Koregaon Park & Viman Nagar'
            : 'Lonavala / Khandala',
      );
    }
    setFormError('');
    setSampleFilledNotice(true);
    setTimeout(() => setSampleFilledNotice(false), 2000);
  };

  // Real-time flat-rate estimate calculation (including dynamic Outstation km calculation)
  const pricing = useMemo(() => {
    let baseFare = 0;
    let extraDistanceFare = 0;
    let packageLabel = '';
    let durationLabel = '';

    if (serviceType === 'local') {
      const opt =
        SERVICE_PACKAGES.local.options.find((o) => o.id === localOptionId) ??
        SERVICE_PACKAGES.local.options[0];
      baseFare = opt.price;
      packageLabel = `Local Hourly (${opt.label})`;
      durationLabel = opt.label;
    } else if (serviceType === 'airport') {
      baseFare = SERVICE_PACKAGES.airport.flatPrice;
      packageLabel = 'Pune–Mumbai Airport One-Way';
      durationLabel = 'One-Way (~3.5 hrs)';
    } else if (serviceType === 'outstation') {
      const opt =
        SERVICE_PACKAGES.outstation.options.find((o) => o.id === outstationOptionId) ??
        SERVICE_PACKAGES.outstation.options[0];
      if (opt.isPerDay) {
        const days = Math.max(1, outstationDays);
        baseFare = opt.price * days;
        // Dynamic distance adjustment for long custom outstation routes (>180 km one-way)
        const extraKm = Math.max(0, distanceKm - 180);
        extraDistanceFare = extraKm > 0 ? Math.round(extraKm * 5) : 0;
        packageLabel = `Outstation — Custom (${days} ${days === 1 ? 'Day' : 'Days'}, ${distanceKm} km)`;
        durationLabel = `${days} ${days === 1 ? 'Day' : 'Days'}`;
      } else {
        baseFare = opt.price;
        const days = Math.max(1, outstationDays);
        if (days > 1) {
          baseFare = opt.price + (days - 1) * 1499;
        }
        packageLabel = `Outstation — ${opt.label}`;
        durationLabel = days === 1 ? '1 Day (Round Trip)' : `${days} Days`;
      }
    } else {
      const hub =
        SERVICE_PACKAGES.monthly.hubs.find((h) => h.id === monthlyHubId) ??
        SERVICE_PACKAGES.monthly.hubs[0];
      baseFare = SERVICE_PACKAGES.monthly.flatPrice;
      packageLabel = `Monthly IT Commute Pass (${hub.label})`;
      durationLabel = 'Monthly (22 Workdays)';
    }

    const transmissionMeta =
      TRANSMISSION_OPTIONS.find((t) => t.id === transmission) ?? TRANSMISSION_OPTIONS[0];
    const surcharge = transmissionMeta.surcharge;
    const total = baseFare + extraDistanceFare + surcharge;

    return {baseFare, extraDistanceFare, surcharge, total, packageLabel, durationLabel};
  }, [
    serviceType,
    localOptionId,
    outstationOptionId,
    outstationDays,
    monthlyHubId,
    distanceKm,
    transmission,
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.replace(/\D/g, '');
    const cleanCar = carModel.trim();
    const cleanPickup = pickupLocality.trim();
    const cleanDrop =
      dropLocation.trim() || (serviceType === 'local' ? 'Pune Local / As Directed' : '');

    if (!cleanPickup) {
      setFormError('Please select or enter a Pickup locality.');
      return;
    }
    if (!cleanDrop) {
      setFormError('Please enter your Drop location.');
      return;
    }
    if (!date || !pickupTime) {
      setFormError('Please choose a valid pickup date and time.');
      return;
    }
    if (cleanName.length < 2) {
      setFormError('Please enter your customer name.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setFormError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (cleanCar.length < 2) {
      setFormError('Please enter your car model (e.g., Tata Nexon EV, Creta, BMW X1).');
      return;
    }

    const checklist: EVLuxuryChecklist | undefined = isEvOrLuxury
      ? {
          batteryPercent,
          regenPreference,
          valetPinReady,
        }
      : undefined;

    const newBooking: Booking = {
      id: generateBookingId(bookings),
      createdAt: new Date().toISOString(),
      serviceType,
      packageLabel: pricing.packageLabel,
      durationLabel: pricing.durationLabel,
      distanceKm: Math.max(1, Number(distanceKm) || 1),
      baseFare: pricing.baseFare + pricing.extraDistanceFare,
      surcharge: pricing.surcharge,
      estimatedFare: pricing.total,
      transmission,
      pickupLocality: cleanPickup,
      zone: getZoneForLocality(cleanPickup),
      dropLocation: cleanDrop,
      date,
      pickupTime,
      customerName: cleanName,
      customerPhone: cleanPhone,
      carModel: cleanCar,
      expresswayCertifiedRequired: isExpresswayOrGhat,
      evLuxuryChecklist: checklist,
      status: 'Pending',
    };

    const garagePayload: SavedGarage | undefined = saveToGarage
      ? {
          customerName: cleanName,
          customerPhone: cleanPhone,
          carModel: cleanCar,
          transmission,
          updatedAt: new Date().toISOString(),
        }
      : undefined;

    onCreateBooking(newBooking, garagePayload);
    setConfirmedBooking(newBooking);

    setTimeout(() => {
      document
        .getElementById('booking-confirmation')
        ?.scrollIntoView({behavior: 'smooth', block: 'start'});
    }, 80);
  };

  const handleCopyBookingText = async (booking: Booking) => {
    try {
      await navigator.clipboard.writeText(buildCustomerWhatsAppMessage(booking));
      setCopiedId(booking.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <main className="pb-24 lg:pb-16">
      {/* Hero Banner: "Your car. Our driver." */}
      <section className="relative overflow-hidden border-b border-slate-800/80 bg-[#0A0F1C]">
        <div className="absolute inset-0">
          {!heroImgFailed ? (
            <img
              src={HERO_IMAGE_PATH}
              alt="Luxury sedan cruising on the Pune–Mumbai Expressway at twilight"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="h-full w-full object-cover object-center opacity-50"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-[#0A0F1C] via-[#13203A] to-[#0B1726]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A0F1C] via-[#0A0F1C]/80 to-[#0A0F1C]/50" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A0F1C]/95 via-[#0A0F1C]/70 to-transparent" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:py-16">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold tracking-wide text-emerald-400 sm:text-sm">
              {BRAND_NAME} · {BRAND_TAGLINE}
            </p>
            <h1 className="mt-2 font-display text-3xl font-extrabold leading-tight tracking-tight text-white [text-wrap:balance] sm:text-4xl lg:text-5xl">
              Your car. Our driver.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Verified in-house chauffeurs on standby across Pune, PCMC, and the Mumbai Airport corridor—trained for Manual, Automatic, EV, and Luxury cars.
            </p>

            {/* Trust Highlights */}
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2.5 border-t border-slate-800/90 pt-5 text-xs font-medium text-slate-200 sm:text-sm">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                Verified In-House Fleet
              </span>
              <span className="hidden text-slate-600 sm:inline" aria-hidden="true">
                |
              </span>
              <span className="inline-flex items-center gap-2">
                <Car className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
                Manual • Automatic • EV • Luxury
              </span>
              <span className="hidden text-slate-600 sm:inline" aria-hidden="true">
                |
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                Pune • PCMC • Mumbai Airport
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Booking Confirmation Card */}
      {confirmedBooking && (
        <section
          id="booking-confirmation"
          className="mx-auto max-w-7xl px-4 pt-6 sm:px-6"
          aria-live="polite"
        >
          <div className="rounded-2xl border border-emerald-500/40 bg-[#111A2E] p-5 sm:p-7">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400">
                    <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    Booking Reserved
                  </span>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono text-base font-bold text-white tabular-nums">
                    {confirmedBooking.id}
                  </span>
                </div>

                <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
                  Confirm on WhatsApp for instant driver assignment
                </h2>

                <div className="inline-flex items-center gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-300 sm:text-sm">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                  <span>Zero-Cancellation Standby Driver Guaranteed</span>
                </div>

                <dl className="grid grid-cols-2 gap-x-6 gap-y-3 pt-2 text-sm sm:grid-cols-4">
                  <div>
                    <dt className="text-xs text-slate-400">Service</dt>
                    <dd className="mt-0.5 font-medium text-slate-100">
                      {confirmedBooking.packageLabel}
                    </dd>
                    <dd className="text-xs text-slate-400">
                      {confirmedBooking.durationLabel} · ~{confirmedBooking.distanceKm} km
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-400">Vehicle</dt>
                    <dd className="mt-0.5 font-medium text-slate-100">
                      {confirmedBooking.carModel} ({confirmedBooking.transmission})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-400">Route</dt>
                    <dd className="mt-0.5 font-medium text-slate-100">
                      {confirmedBooking.pickupLocality} → {confirmedBooking.dropLocation}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-400">Flat-rate Estimate</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-emerald-400 tabular-nums">
                      {formatINR(confirmedBooking.estimatedFare)}
                    </dd>
                    <dd className="text-xs text-slate-300">
                      {formatDisplayDateTime(confirmedBooking.date, confirmedBooking.pickupTime)}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row lg:w-80 lg:flex-col shrink-0">
                <a
                  href={buildCustomerWhatsAppUrl(confirmedBooking)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-400 active:scale-[0.98]"
                >
                  <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>Confirm on WhatsApp</span>
                </a>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyBookingText(confirmedBooking)}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-600 hover:text-white cursor-pointer"
                  >
                    {copiedId === confirmedBooking.id ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-400" />
                        <span>Copied Summary</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        <span>Copy Summary</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmedBooking(null)}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-800 px-4 py-2 text-xs font-medium text-slate-400 transition-colors hover:text-slate-200 cursor-pointer"
                  >
                    New Booking
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Main Responsive Content Grid */}
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Prototype Booking Sections */}
          <form onSubmit={handleSubmit} className="space-y-8 lg:col-span-8">
            {/* Saved Garage 1-Tap Autofill Bar */}
            {savedGarage && (
              <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-[#111827] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-amber-400">Saved Garage</p>
                  <p className="mt-0.5 truncate text-sm font-semibold text-white">
                    {savedGarage.carModel} · {savedGarage.transmission}
                  </p>
                  <p className="text-xs text-slate-400 tabular-nums">
                    {savedGarage.customerName} · +91 {savedGarage.customerPhone}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleApplyGarage}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/15 px-4 py-2 text-xs font-semibold text-amber-300 transition-colors hover:bg-amber-500/25 sm:flex-initial cursor-pointer whitespace-nowrap"
                  >
                    <Zap className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{garageAppliedNotice ? 'Garage Applied!' : '1-Tap Autofill'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClearGarage}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-800 text-slate-400 transition-colors hover:border-rose-500/40 hover:text-rose-400 cursor-pointer"
                    aria-label="Clear saved garage"
                    title="Clear saved garage"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Section 1: Choose a service */}
            <section id="packages" className="space-y-4">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                  Choose a service
                </h2>
                <span className="text-xs text-slate-400">Flat-rate transparent pricing</span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Local Hourly */}
                <button
                  type="button"
                  onClick={() => handleSelectService('local')}
                  className={`flex min-h-[92px] flex-col justify-between rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                    serviceType === 'local'
                      ? 'border-emerald-500 bg-[#142033]'
                      : 'border-slate-800 bg-[#111827] hover:border-slate-700'
                  }`}
                >
                  <div className="flex w-full items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Clock
                        className={`h-5 w-5 shrink-0 ${
                          serviceType === 'local' ? 'text-emerald-400' : 'text-slate-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="font-display text-base font-bold text-white">
                        Local Hourly
                      </span>
                    </div>
                    <span className="font-mono text-sm font-semibold text-emerald-400 tabular-nums whitespace-nowrap">
                      From ₹499
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    4hr ₹499 · 8hr ₹899 · 12hr ₹1,299
                  </p>
                </button>

                {/* Pune–Mumbai Airport One-Way */}
                <button
                  type="button"
                  onClick={() => handleSelectService('airport')}
                  className={`flex min-h-[92px] flex-col justify-between rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                    serviceType === 'airport'
                      ? 'border-emerald-500 bg-[#142033]'
                      : 'border-slate-800 bg-[#111827] hover:border-slate-700'
                  }`}
                >
                  <div className="flex w-full items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Plane
                        className={`h-5 w-5 shrink-0 ${
                          serviceType === 'airport' ? 'text-emerald-400' : 'text-slate-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="font-display text-base font-bold text-white">
                        Pune–Mumbai Airport One-Way
                      </span>
                    </div>
                    <span className="font-mono text-sm font-semibold text-emerald-400 tabular-nums whitespace-nowrap">
                      ₹2,499
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    Flat drop to CSMIA T1 / T2 · Zero return surcharge
                  </p>
                </button>

                {/* Outstation */}
                <button
                  type="button"
                  onClick={() => handleSelectService('outstation')}
                  className={`flex min-h-[92px] flex-col justify-between rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                    serviceType === 'outstation'
                      ? 'border-emerald-500 bg-[#142033]'
                      : 'border-slate-800 bg-[#111827] hover:border-slate-700'
                  }`}
                >
                  <div className="flex w-full items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Mountain
                        className={`h-5 w-5 shrink-0 ${
                          serviceType === 'outstation' ? 'text-emerald-400' : 'text-slate-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="font-display text-base font-bold text-white">
                        Outstation
                      </span>
                    </div>
                    <span className="font-mono text-sm font-semibold text-emerald-400 tabular-nums whitespace-nowrap">
                      From ₹1,499
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    Lonavala · Mahabaleshwar · Shirdi · Custom ₹1,999/day
                  </p>
                </button>

                {/* Monthly IT Commute Pass */}
                <button
                  type="button"
                  onClick={() => handleSelectService('monthly')}
                  className={`flex min-h-[92px] flex-col justify-between rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                    serviceType === 'monthly'
                      ? 'border-emerald-500 bg-[#142033]'
                      : 'border-slate-800 bg-[#111827] hover:border-slate-700'
                  }`}
                >
                  <div className="flex w-full items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Building2
                        className={`h-5 w-5 shrink-0 ${
                          serviceType === 'monthly' ? 'text-emerald-400' : 'text-slate-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="font-display text-base font-bold text-white">
                        Monthly IT Commute Pass
                      </span>
                    </div>
                    <span className="font-mono text-sm font-semibold text-amber-400 tabular-nums whitespace-nowrap">
                      ₹14,999/mo
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    Hinjawadi · Kharadi · Magarpatta daily office commute
                  </p>
                </button>
              </div>

              {/* Contextual Outstation Destination / Monthly IT Hub selector */}
              {serviceType === 'outstation' && (
                <div className="grid grid-cols-2 gap-2.5 pt-1 sm:grid-cols-4">
                  {SERVICE_PACKAGES.outstation.options.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectOutstationOption(opt.id)}
                      className={`flex min-h-[64px] flex-col items-center justify-center rounded-xl border px-3 py-2.5 text-center transition-colors cursor-pointer ${
                        outstationOptionId === opt.id
                          ? 'border-emerald-500 bg-emerald-500/12 text-white'
                          : 'border-slate-800 bg-[#0E1525] text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span className="text-xs font-semibold sm:text-sm">{opt.label}</span>
                      <span className="mt-0.5 font-mono text-xs font-bold text-emerald-400 tabular-nums sm:text-sm">
                        {formatINR(opt.price)}
                        {opt.isPerDay ? '/day' : ''}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {serviceType === 'monthly' && (
                <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-3">
                  {SERVICE_PACKAGES.monthly.hubs.map((hub) => (
                    <button
                      key={hub.id}
                      type="button"
                      onClick={() => handleSelectMonthlyHub(hub.id)}
                      className={`flex min-h-[56px] flex-col items-start justify-center rounded-xl border px-4 py-2.5 text-left transition-colors cursor-pointer ${
                        monthlyHubId === hub.id
                          ? 'border-emerald-500 bg-emerald-500/12 text-white'
                          : 'border-slate-800 bg-[#0E1525] text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span className="text-sm font-semibold">{hub.label}</span>
                      <span className="text-xs text-slate-400">Mon–Fri · Standby backup</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Smart Advisory inside Choose a service card */}
              {isExpresswayOrGhat && (
                <div className="flex items-start gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3.5 text-sm text-emerald-100">
                  <ShieldCheck
                    className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold text-emerald-300">
                      Expressway &amp; Ghat Certified Driver Included
                    </p>
                    <p className="mt-0.5 text-xs text-emerald-100/80">
                      Senior highway-certified chauffeurs are automatically prioritized for Mumbai Expressway and Sahyadri ghat drives.
                    </p>
                  </div>
                </div>
              )}
            </section>

            {/* Section 2: Car and trip */}
            <section
              id="trip-details"
              className="space-y-6 rounded-2xl border border-slate-800 bg-[#111827] p-5 sm:p-6"
            >
              <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                Car and trip
              </h2>

              {/* Duration & Approx. one-way distance (km) */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-slate-200">Duration</label>
                  {serviceType === 'local' ? (
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {SERVICE_PACKAGES.local.options.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setLocalOptionId(opt.id)}
                          className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-center transition-colors cursor-pointer ${
                            localOptionId === opt.id
                              ? 'border-emerald-500 bg-emerald-500/15 text-white'
                              : 'border-slate-800 bg-[#0A0F1C] text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <span className="text-xs font-bold">{opt.label}</span>
                          <span className="font-mono text-[11px] font-semibold text-emerald-400 tabular-nums">
                            {formatINR(opt.price)}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : serviceType === 'outstation' ? (
                    <div className="mt-2 flex min-h-[48px] items-center justify-between rounded-xl border border-slate-800 bg-[#0A0F1C] px-3.5">
                      <span className="text-xs font-medium text-slate-300">Trip days</span>
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setOutstationDays((d) => Math.max(1, d - 1))}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 font-bold text-white hover:border-slate-500 cursor-pointer"
                          aria-label="Decrease days"
                        >
                          -
                        </button>
                        <span className="w-14 text-center font-mono text-sm font-bold text-white tabular-nums">
                          {outstationDays} {outstationDays === 1 ? 'Day' : 'Days'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setOutstationDays((d) => Math.min(14, d + 1))}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 font-bold text-white hover:border-slate-500 cursor-pointer"
                          aria-label="Increase days"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2 flex min-h-[48px] items-center justify-between rounded-xl border border-slate-800 bg-[#0A0F1C] px-4 text-sm font-medium text-slate-200">
                      <span>{pricing.durationLabel}</span>
                      <span className="text-xs text-emerald-400">Fixed</span>
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <label htmlFor="distance-km" className="block text-sm font-semibold text-slate-200">
                      Approx. one-way distance (km)
                    </label>
                    {serviceType === 'outstation' && outstationOptionId === 'custom' && distanceKm > 180 && (
                      <span className="font-mono text-[11px] text-amber-400 tabular-nums">
                        +{formatINR(pricing.extraDistanceFare)} long-route
                      </span>
                    )}
                  </div>
                  <div className="relative mt-2">
                    <Navigation
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="distance-km"
                      type="number"
                      min={5}
                      max={1500}
                      step={5}
                      value={distanceKm}
                      onChange={(e) => setDistanceKm(Math.max(1, Number(e.target.value) || 0))}
                      className="min-h-[48px] w-full rounded-xl border border-slate-800 bg-[#0A0F1C] pl-10 pr-12 font-mono text-sm font-semibold text-white focus:border-emerald-500 focus:outline-none tabular-nums"
                    />
                    <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">
                      km
                    </span>
                  </div>
                </div>
              </div>

              {/* Transmission / car type */}
              <div className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <label className="text-sm font-semibold text-slate-200">
                    Transmission / car type
                  </label>
                  <span className="text-xs text-amber-400">+₹200 specialist fee for EV / Luxury</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {TRANSMISSION_OPTIONS.map((opt) => {
                    const active = transmission === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setTransmission(opt.id);
                          if (opt.id === 'Luxury/SUV') {
                            setRegenPreference('N/A (ICE Luxury)');
                          } else if (opt.id === 'EV' && regenPreference === 'N/A (ICE Luxury)') {
                            setRegenPreference('Medium');
                          }
                        }}
                        className={`flex min-h-[66px] flex-col items-start justify-between rounded-xl border p-3 text-left transition-all cursor-pointer ${
                          active
                            ? 'border-emerald-500 bg-[#142033] text-white'
                            : 'border-slate-800 bg-[#0A0F1C] text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-1">
                          <span className="text-sm font-bold">{opt.label}</span>
                          {opt.surcharge > 0 && (
                            <span className="font-mono text-[11px] font-semibold text-amber-400 tabular-nums">
                              +₹{opt.surcharge}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400">{opt.shortDesc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Compact Pre-Trip Handover Checklist for EV / Luxury */}
              {isEvOrLuxury && (
                <div className="space-y-3.5 rounded-xl border border-amber-500/35 bg-amber-500/[0.06] p-4">
                  <div className="flex items-start gap-2.5">
                    <BatteryCharging
                      className="mt-0.5 h-5 w-5 shrink-0 text-amber-400"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-bold text-amber-300">
                        {transmission === 'EV' ? 'EV' : 'Luxury / SUV'} Pre-Trip Handover Checklist
                      </p>
                      <p className="text-xs text-slate-300">
                        Passed to your specialist driver before pickup.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                    <div>
                      <div className="flex items-center justify-between text-xs font-medium text-slate-300">
                        <label htmlFor="battery-range">Battery %</label>
                        <span className="font-mono font-bold text-amber-300 tabular-nums">
                          {batteryPercent}%
                        </span>
                      </div>
                      <input
                        id="battery-range"
                        type="range"
                        min={15}
                        max={100}
                        step={5}
                        value={batteryPercent}
                        onChange={(e) => setBatteryPercent(Number(e.target.value))}
                        className="mt-2 h-2 w-full cursor-pointer accent-emerald-500"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="regen-select"
                        className="block text-xs font-medium text-slate-300"
                      >
                        Regen preference
                      </label>
                      <select
                        id="regen-select"
                        value={regenPreference}
                        onChange={(e) => setRegenPreference(e.target.value as RegenPreference)}
                        className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-700 bg-[#0A0F1C] px-3 text-xs font-medium text-white focus:border-emerald-500 focus:outline-none"
                      >
                        <option value="Low">Low (Coast feel)</option>
                        <option value="Medium">Medium (Balanced)</option>
                        <option value="High / One-Pedal">High / One-Pedal</option>
                        <option value="N/A (ICE Luxury)">N/A (ICE Luxury)</option>
                      </select>
                    </div>

                    <div className="flex flex-col justify-end">
                      <button
                        type="button"
                        onClick={() => setValetPinReady((v) => !v)}
                        className={`flex min-h-[42px] w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                          valetPinReady
                            ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                            : 'border-slate-700 bg-[#0A0F1C] text-slate-300'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <KeyRound className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                          Valet PIN
                        </span>
                        <span>{valetPinReady ? 'Ready' : 'Not set'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Pickup locality + quick chips */}
              <div className="space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <label htmlFor="pickup-locality" className="text-sm font-semibold text-slate-200">
                    Pickup locality
                  </label>
                  <span className="text-xs text-slate-400">
                    Zone:{' '}
                    <strong className="text-emerald-400">
                      {getZoneForLocality(pickupLocality)}
                    </strong>
                  </span>
                </div>

                <div
                  className="flex flex-wrap gap-2"
                  role="group"
                  aria-label="Pune and PCMC pickup localities"
                >
                  {LOCALITIES.map((loc) => {
                    const active = pickupLocality.toLowerCase() === loc.name.toLowerCase();
                    return (
                      <button
                        key={loc.name}
                        type="button"
                        onClick={() => setPickupLocality(loc.name)}
                        className={`min-h-[42px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer sm:text-sm ${
                          active
                            ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                            : 'border-slate-800 bg-[#0A0F1C] text-slate-200 hover:border-slate-600'
                        }`}
                      >
                        {loc.name}
                      </button>
                    );
                  })}
                </div>

                <input
                  id="pickup-locality"
                  type="text"
                  value={pickupLocality}
                  onChange={(e) => setPickupLocality(e.target.value)}
                  placeholder="Enter society name or pickup landmark"
                  className="min-h-[48px] w-full rounded-xl border border-slate-800 bg-[#0A0F1C] px-4 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                  required
                />
              </div>

              {/* Drop location, Date, Pickup time */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="drop-location" className="block text-sm font-semibold text-slate-200">
                    Drop location
                  </label>
                  <input
                    id="drop-location"
                    type="text"
                    value={dropLocation}
                    onChange={(e) => setDropLocation(e.target.value)}
                    placeholder={
                      serviceType === 'local'
                        ? 'e.g., Koregaon Park / Multiple stops in Pune'
                        : 'Enter destination address or airport terminal'
                    }
                    className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-800 bg-[#0A0F1C] px-4 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="trip-date" className="block text-sm font-semibold text-slate-200">
                    Date
                  </label>
                  <div className="relative mt-1.5">
                    <Calendar
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="trip-date"
                      type="date"
                      value={date}
                      min={getTodayISO()}
                      onChange={(e) => setDate(e.target.value)}
                      className="min-h-[48px] w-full rounded-xl border border-slate-800 bg-[#0A0F1C] pl-10 pr-4 font-mono text-sm text-white focus:border-emerald-500 focus:outline-none"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="trip-time" className="block text-sm font-semibold text-slate-200">
                    Pickup time
                  </label>
                  <div className="relative mt-1.5">
                    <Clock
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="trip-time"
                      type="time"
                      value={pickupTime}
                      onChange={(e) => setPickupTime(e.target.value)}
                      className="min-h-[48px] w-full rounded-xl border border-slate-800 bg-[#0A0F1C] pl-10 pr-4 font-mono text-sm text-white focus:border-emerald-500 focus:outline-none"
                      required
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Section 3 (Mobile inline visibility) & Section 4: Your details */}
            <section className="space-y-5 rounded-2xl border border-slate-800 bg-[#111827] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                    Your details
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Used for your duty slip and society MyGate entry pass.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleFillSampleDetails}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0A0F1C] px-3.5 py-2 text-xs font-semibold text-amber-300 transition-colors hover:border-amber-500/50 hover:text-amber-200 whitespace-nowrap cursor-pointer"
                >
                  <Wand2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{sampleFilledNotice ? 'Sample filled!' : 'Fill sample details'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="customer-name" className="block text-sm font-semibold text-slate-200">
                    Customer name
                  </label>
                  <input
                    id="customer-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g., Nikhil Kulkarni"
                    autoComplete="name"
                    className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-800 bg-[#0A0F1C] px-4 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="customer-phone" className="block text-sm font-semibold text-slate-200">
                    Mobile number (10 digits)
                  </label>
                  <div className="relative mt-1.5">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-xs font-semibold text-slate-400">
                      +91
                    </span>
                    <input
                      id="customer-phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={customerPhone}
                      onChange={(e) =>
                        setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                      }
                      placeholder="9823045619"
                      autoComplete="tel-national"
                      className="min-h-[48px] w-full rounded-xl border border-slate-800 bg-[#0A0F1C] pl-12 pr-4 font-mono text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none tabular-nums"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="car-model" className="block text-sm font-semibold text-slate-200">
                    Car model
                  </label>
                  <input
                    id="car-model"
                    type="text"
                    value={carModel}
                    onChange={(e) => setCarModel(e.target.value)}
                    placeholder="e.g., Tata Nexon EV / Creta"
                    className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-800 bg-[#0A0F1C] px-4 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-xs font-medium text-slate-300">
                <input
                  type="checkbox"
                  checked={saveToGarage}
                  onChange={(e) => setSaveToGarage(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-700 bg-slate-900 accent-emerald-500"
                />
                <span>Save to my Saved Garage for 1-tap autofill on repeat visits</span>
              </label>

              {formError && (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-500/40 bg-rose-950/50 px-4 py-3 text-sm font-medium text-rose-200"
                >
                  {formError}
                </p>
              )}

              <button
                type="submit"
                className="flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-xl bg-emerald-500 px-6 py-3.5 text-base font-bold text-slate-950 transition-all hover:bg-emerald-400 active:scale-[0.99] cursor-pointer"
              >
                <span>Book Driver · {formatINR(pricing.total)}</span>
              </button>
            </section>
          </form>

          {/* Right Column: Sticky Flat-rate estimate & Recent Bookings */}
          <aside className="space-y-6 lg:sticky lg:top-20 lg:col-span-4">
            {/* Flat-rate estimate */}
            <div className="rounded-2xl border border-slate-800 bg-[#111827] p-5 sm:p-6">
              <h3 className="font-display text-base font-bold text-white">Flat-rate estimate</h3>
              <p className="mt-1 text-xs text-slate-400">
                Upfront chauffeur fee with zero surge multipliers.
              </p>

              <dl className="mt-5 space-y-3 border-t border-slate-800 pt-4 text-sm">
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-slate-400">{pricing.packageLabel}</dt>
                  <dd className="font-mono font-semibold text-slate-100 tabular-nums">
                    {formatINR(pricing.baseFare)}
                  </dd>
                </div>

                {pricing.extraDistanceFare > 0 && (
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-slate-400">Long-route distance ({distanceKm} km)</dt>
                    <dd className="font-mono font-semibold text-amber-400 tabular-nums">
                      +{formatINR(pricing.extraDistanceFare)}
                    </dd>
                  </div>
                )}

                <div className="flex items-start justify-between gap-4">
                  <dt className="text-slate-400">Duration / One-way distance</dt>
                  <dd className="text-right font-mono text-xs font-medium text-slate-200 tabular-nums">
                    {pricing.durationLabel} · ~{distanceKm} km
                  </dd>
                </div>

                <div className="flex items-start justify-between gap-4">
                  <dt className="text-slate-400">Transmission ({transmission})</dt>
                  <dd
                    className={`font-mono font-semibold tabular-nums ${
                      pricing.surcharge > 0 ? 'text-amber-400' : 'text-slate-300'
                    }`}
                  >
                    {pricing.surcharge > 0 ? `+${formatINR(pricing.surcharge)}` : 'Included'}
                  </dd>
                </div>

                <div className="flex items-baseline justify-between border-t border-slate-800 pt-3">
                  <dt className="font-semibold text-white">Estimated total</dt>
                  <dd className="font-mono text-2xl font-extrabold text-emerald-400 tabular-nums">
                    {formatINR(pricing.total)}
                  </dd>
                </div>
              </dl>

              <p className="mt-4 rounded-xl border border-slate-800 bg-[#0A0F1C] px-3.5 py-2.5 text-xs font-medium text-slate-300">
                Tolls, parking and fuel are paid by the car owner.
              </p>

              <div className="mt-4 space-y-2 border-t border-slate-800 pt-4 text-xs text-slate-300">
                <p className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                  <span>Police &amp; Aadhaar KYC verified in-house fleet</span>
                </p>
                <p className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                  <span>Zero-Cancellation standby driver guaranteed</span>
                </p>
              </div>
            </div>

            {/* Recent Bookings */}
            <div
              id="recent-bookings"
              className="rounded-2xl border border-slate-800 bg-[#111827] p-5 sm:p-6"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-white">Recent bookings</h3>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {bookings.length} saved
                </span>
              </div>

              {bookings.length === 0 ? (
                <p className="mt-4 text-xs text-slate-400">
                  Your confirmed trips will appear here for 1-tap WhatsApp access.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-slate-800/80">
                  {bookings.slice(0, 4).map((b) => (
                    <li key={b.id} className="py-3.5 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-white tabular-nums">
                          {b.id}
                        </span>
                        <span
                          className={`text-xs font-semibold ${
                            b.status === 'Assigned'
                              ? 'text-emerald-400'
                              : b.status === 'Pending'
                                ? 'text-amber-400'
                                : b.status === 'Completed'
                                  ? 'text-sky-400'
                                  : 'text-rose-400'
                          }`}
                        >
                          {b.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-slate-200 truncate">
                        {b.packageLabel}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400 truncate">
                        {b.pickupLocality} → {b.dropLocation}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-emerald-400 tabular-nums">
                          {formatINR(b.estimatedFare)}
                        </span>
                        <a
                          href={buildCustomerWhatsAppUrl(b)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
                        >
                          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* Mobile Compact Bottom Bar (<= 15% sticky viewport cap, hidden on desktop lg+) */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-800 bg-[#0A0F1C]/95 px-4 py-2.5 backdrop-blur-md pb-safe lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate text-[11px] font-medium text-slate-400">
              Flat-rate estimate · ~{distanceKm} km
            </p>
            <p className="font-mono text-lg font-extrabold text-emerald-400 tabular-nums leading-tight">
              {formatINR(pricing.total)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const form = document.querySelector('form');
              form?.requestSubmit();
            }}
            className="min-h-[44px] rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-400 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Book Driver
          </button>
        </div>
      </div>
    </main>
  );
};
