import React, {useMemo, useState} from 'react';
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  Edit3,
  Lock,
  MessageCircle,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import {ZONES} from '../config';
import type {Booking, BookingStatus, Driver, DriverStatus, ZoneName} from '../types';
import {
  buildCustomerKycUrl,
  buildDriverDutySlipUrl,
  buildMyGatePassText,
  formatDisplayDateTime,
  formatINR,
  rankAvailableDriversForBooking,
} from '../utils/storage';
import {DriverFormModal} from './DriverFormModal';

interface AdminDashboardViewProps {
  bookings: Booking[];
  drivers: Driver[];
  onAssignDriver: (bookingId: string, driverId: string) => void;
  onUpdateBookingStatus: (bookingId: string, nextStatus: BookingStatus) => void;
  onSaveDriver: (driver: Omit<Driver, 'id' | 'badgeId' | 'kycVerified'> & {id?: string}) => void;
  onDeleteDriver: (driverId: string) => void;
  onUpdateDriverStatus: (driverId: string, nextStatus: DriverStatus) => void;
  onResetDemoData: () => void;
  onLockAdmin: () => void;
}

type AdminTab = 'bookings' | 'fleet';

const STATUS_BADGE_CLASSES: Record<BookingStatus, string> = {
  Pending: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  Assigned: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  Completed: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  Cancelled: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
};

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  bookings,
  drivers,
  onAssignDriver,
  onUpdateBookingStatus,
  onSaveDriver,
  onDeleteDriver,
  onUpdateDriverStatus,
  onResetDemoData,
  onLockAdmin,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('bookings');

  // Booking Queue state
  const [bookingFilter, setBookingFilter] = useState<BookingStatus | 'All'>('All');
  const [bookingQuery, setBookingQuery] = useState('');
  const [selectedDriverByBooking, setSelectedDriverByBooking] = useState<Record<string, string>>(
    {},
  );
  const [copiedGateId, setCopiedGateId] = useState<string | null>(null);

  // Driver Fleet state
  const [zoneFilter, setZoneFilter] = useState<ZoneName | 'All'>('All');
  const [driverStatusFilter, setDriverStatusFilter] = useState<DriverStatus | 'All'>('All');
  const [driverQuery, setDriverQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // KPI metrics
  const metrics = useMemo(() => {
    const pendingCount = bookings.filter((b) => b.status === 'Pending').length;
    const assignedCount = bookings.filter((b) => b.status === 'Assigned').length;
    const availableDrivers = drivers.filter((d) => d.status === 'Available').length;
    const onTripDrivers = drivers.filter((d) => d.status === 'On Trip').length;
    return {
      totalBookings: bookings.length,
      pendingCount,
      assignedCount,
      availableDrivers,
      onTripDrivers,
      totalDrivers: drivers.length,
    };
  }, [bookings, drivers]);

  // Filtered bookings
  const filteredBookings = useMemo(() => {
    const q = bookingQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      if (bookingFilter !== 'All' && b.status !== bookingFilter) return false;
      if (!q) return true;
      return (
        b.id.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.pickupLocality.toLowerCase().includes(q) ||
        b.dropLocation.toLowerCase().includes(q) ||
        b.carModel.toLowerCase().includes(q)
      );
    });
  }, [bookings, bookingFilter, bookingQuery]);

  // Filtered drivers
  const filteredDrivers = useMemo(() => {
    const q = driverQuery.trim().toLowerCase();
    return drivers.filter((d) => {
      if (zoneFilter !== 'All' && d.zone !== zoneFilter) return false;
      if (driverStatusFilter !== 'All' && d.status !== driverStatusFilter) return false;
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.phone.includes(q) ||
        d.badgeId.toLowerCase().includes(q) ||
        d.homeLocality.toLowerCase().includes(q) ||
        d.skills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [drivers, zoneFilter, driverStatusFilter, driverQuery]);

  const handleCopyMyGate = async (booking: Booking, driver: Driver) => {
    try {
      await navigator.clipboard.writeText(buildMyGatePassText(booking, driver));
      setCopiedGateId(booking.id);
      setTimeout(() => setCopiedGateId(null), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 pb-16 sm:px-6 lg:py-8">
      {/* Top Admin Title Row */}
      <div className="flex flex-col gap-4 border-b border-slate-800 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-emerald-400">
            DriveMyCar Operations · Pune, PCMC &amp; Mumbai Corridor
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
            Dispatcher Command Center
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-700 bg-[#111827] px-3.5 py-2 text-xs font-semibold text-slate-300 transition-colors hover:border-amber-500/50 hover:text-amber-300 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset Demo Data</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-950/50 px-3 py-1.5">
              <span className="text-xs font-medium text-amber-200">Reset 18 drivers &amp; bookings?</span>
              <button
                type="button"
                onClick={() => {
                  onResetDemoData();
                  setSelectedDriverByBooking({});
                  setConfirmReset(false);
                }}
                className="min-h-[32px] rounded-lg bg-amber-500 px-2.5 text-xs font-bold text-slate-950 cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[32px] rounded-lg px-2 text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onLockAdmin}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-300 transition-colors hover:border-slate-700 hover:text-white whitespace-nowrap cursor-pointer"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>Lock</span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Summary Strip */}
      <section
        aria-label="Live fleet metrics"
        className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4"
      >
        <div className="rounded-2xl border border-slate-800 bg-[#111827] p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-400">Pending Dispatch</p>
          <p className="mt-2 font-mono text-2xl font-extrabold text-amber-400 tabular-nums sm:text-3xl">
            {metrics.pendingCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Awaiting driver assignment</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111827] p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-400">Active Assigned Trips</p>
          <p className="mt-2 font-mono text-2xl font-extrabold text-emerald-400 tabular-nums sm:text-3xl">
            {metrics.assignedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">{metrics.totalBookings} total bookings</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111827] p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-400">Available Drivers</p>
          <p className="mt-2 font-mono text-2xl font-extrabold text-white tabular-nums sm:text-3xl">
            {metrics.availableDrivers}
          </p>
          <p className="mt-1 text-xs text-slate-500">Ready across Pune &amp; PCMC</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111827] p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-400">Fleet On Trip</p>
          <p className="mt-2 font-mono text-2xl font-extrabold text-sky-400 tabular-nums sm:text-3xl">
            {metrics.onTripDrivers}
          </p>
          <p className="mt-1 text-xs text-slate-500">Of {metrics.totalDrivers} in-house fleet</p>
        </div>
      </section>

      {/* Primary Section Tabs */}
      <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div
          role="tablist"
          aria-label="Dispatcher sections"
          className="inline-flex rounded-xl border border-slate-800 bg-[#111827] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'bookings'}
            onClick={() => setActiveTab('bookings')}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'bookings'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <ClipboardList className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Booking Queue</span>
            <span
              className={`font-mono text-xs tabular-nums ${
                activeTab === 'bookings' ? 'text-slate-950/80' : 'text-slate-400'
              }`}
            >
              ({bookings.length})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'fleet'}
            onClick={() => setActiveTab('fleet')}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'fleet'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Driver Fleet</span>
            <span
              className={`font-mono text-xs tabular-nums ${
                activeTab === 'fleet' ? 'text-slate-950/80' : 'text-slate-400'
              }`}
            >
              ({drivers.length})
            </span>
          </button>
        </div>

        {activeTab === 'fleet' && (
          <button
            type="button"
            onClick={() => {
              setEditingDriver(null);
              setModalOpen(true);
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-400 whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Driver</span>
          </button>
        )}
      </div>

      {/* TAB 1: BOOKING QUEUE */}
      {activeTab === 'bookings' && (
        <section className="mt-6 space-y-5">
          {/* Filters + Search */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {(['All', 'Pending', 'Assigned', 'Completed', 'Cancelled'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setBookingFilter(status)}
                  className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    bookingFilter === status
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-800 bg-[#111827] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
              <input
                type="search"
                value={bookingQuery}
                onChange={(e) => setBookingQuery(e.target.value)}
                placeholder="Search ID, customer, locality..."
                className="min-h-[42px] w-full rounded-xl border border-slate-800 bg-[#111827] pl-10 pr-4 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {filteredBookings.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-[#111827] p-10 text-center">
              <p className="text-sm font-semibold text-white">No bookings match this filter</p>
              <p className="mt-1 text-xs text-slate-400">
                Try switching the status tab or clearing your search query.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredBookings.map((booking) => {
                const rankedDrivers =
                  booking.status === 'Pending'
                    ? rankAvailableDriversForBooking(drivers, booking)
                    : [];

                const selectedDriverId =
                  selectedDriverByBooking[booking.id] ?? rankedDrivers[0]?.driver.id ?? '';

                const assignedDriverObj: Driver | undefined = booking.assignedDriverId
                  ? drivers.find((d) => d.id === booking.assignedDriverId) ?? {
                      id: booking.assignedDriverId,
                      badgeId: booking.assignedDriverBadgeId || 'DMC-VERIFIED',
                      name: booking.assignedDriverName || 'Assigned Driver',
                      phone: booking.assignedDriverPhone || '',
                      zone: booking.zone,
                      homeLocality: booking.pickupLocality,
                      skills: ['Manual', 'Automatic'],
                      status: 'On Trip',
                      experienceYears: 7,
                      kycVerified: true,
                    }
                  : undefined;

                return (
                  <article
                    key={booking.id}
                    className="rounded-2xl border border-slate-800 bg-[#111827] p-5 transition-colors hover:border-slate-700"
                  >
                    {/* Top Row: ID, Package, Status, Fare */}
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/80 pb-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono text-base font-extrabold text-white tabular-nums">
                            {booking.id}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${STATUS_BADGE_CLASSES[booking.status]}`}
                          >
                            {booking.status}
                          </span>
                          <span className="text-xs text-slate-400">
                            {booking.zone} · {booking.transmission}
                          </span>
                          {booking.expresswayCertifiedRequired && (
                            <span className="text-xs font-semibold text-emerald-400">
                              · Expressway Certified
                            </span>
                          )}
                        </div>
                        <h3 className="font-display text-base font-bold text-slate-100">
                          {booking.packageLabel}
                        </h3>
                        <p className="text-xs text-slate-400 tabular-nums">
                          {booking.durationLabel} · Approx. {booking.distanceKm} km one-way
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="font-mono text-xl font-extrabold text-emerald-400 tabular-nums">
                          {formatINR(booking.estimatedFare)}
                        </p>
                        <p className="text-xs text-slate-400 tabular-nums">
                          {formatDisplayDateTime(booking.date, booking.pickupTime)}
                        </p>
                      </div>
                    </div>

                    {/* Trip & Customer Details Grid */}
                    <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <dt className="text-xs text-slate-400">Customer</dt>
                        <dd className="mt-0.5 font-semibold text-white">{booking.customerName}</dd>
                        <dd className="font-mono text-xs text-slate-400 tabular-nums">
                          +91 {booking.customerPhone}
                        </dd>
                      </div>

                      <div>
                        <dt className="text-xs text-slate-400">Vehicle</dt>
                        <dd className="mt-0.5 font-semibold text-white">{booking.carModel}</dd>
                        <dd className="text-xs text-slate-400">{booking.transmission}</dd>
                      </div>

                      <div>
                        <dt className="text-xs text-slate-400">Pickup</dt>
                        <dd className="mt-0.5 font-semibold text-white">
                          {booking.pickupLocality}
                        </dd>
                        <dd className="text-xs text-slate-400">{booking.zone}</dd>
                      </div>

                      <div>
                        <dt className="text-xs text-slate-400">Drop</dt>
                        <dd className="mt-0.5 font-semibold text-white">{booking.dropLocation}</dd>
                        {booking.evLuxuryChecklist && (
                          <dd className="mt-0.5 text-xs text-amber-300">
                            Battery {booking.evLuxuryChecklist.batteryPercent}% · Regen:{' '}
                            {booking.evLuxuryChecklist.regenPreference} · Valet PIN:{' '}
                            {booking.evLuxuryChecklist.valetPinReady ? 'Ready' : 'No'}
                          </dd>
                        )}
                      </div>
                    </dl>

                    {/* Action Footer: Pending Smart Assignment */}
                    {booking.status === 'Pending' && (
                      <div className="mt-5 flex flex-col gap-3 border-t border-slate-800/80 pt-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
                          <label
                            htmlFor={`assign-${booking.id}`}
                            className="text-xs font-semibold text-slate-300 whitespace-nowrap"
                          >
                            Smart Driver Match:
                          </label>
                          {rankedDrivers.length > 0 ? (
                            <select
                              id={`assign-${booking.id}`}
                              value={selectedDriverId}
                              onChange={(e) =>
                                setSelectedDriverByBooking((prev) => ({
                                  ...prev,
                                  [booking.id]: e.target.value,
                                }))
                              }
                              className="min-h-[44px] flex-1 rounded-xl border border-slate-700 bg-[#0A0F1C] px-3 text-xs font-medium text-white focus:border-emerald-500 focus:outline-none sm:text-sm"
                            >
                              {rankedDrivers.map((item) => (
                                <option key={item.driver.id} value={item.driver.id}>
                                  {item.zoneMatch && item.skillMatch ? '★ ' : ''}
                                  {item.driver.name} ({item.driver.homeLocality},{' '}
                                  {item.driver.zone}) — {item.matchLabel}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-xs font-medium text-amber-400">
                              No Available drivers right now. Mark a driver Available in Fleet tab.
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={!selectedDriverId}
                            onClick={() => onAssignDriver(booking.id, selectedDriverId)}
                            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-initial whitespace-nowrap cursor-pointer"
                          >
                            <UserCheck className="h-4 w-4" aria-hidden="true" />
                            <span>Assign Driver</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateBookingStatus(booking.id, 'Cancelled')}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-400 transition-colors hover:border-rose-500/40 hover:text-rose-400 cursor-pointer"
                          >
                            <XCircle className="h-4 w-4" aria-hidden="true" />
                            <span>Cancel</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Action Footer: Assigned WhatsApp Duty Slip & Customer KYC / MyGate Pass */}
                    {booking.status === 'Assigned' && assignedDriverObj && (
                      <div className="mt-5 space-y-3 border-t border-slate-800/80 pt-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-2 text-slate-200">
                            <ShieldCheck
                              className="h-4 w-4 text-emerald-400 shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              Assigned Chauffeur:{' '}
                              <strong className="text-white">{assignedDriverObj.name}</strong> (
                              <span className="font-mono text-emerald-400">
                                {assignedDriverObj.badgeId}
                              </span>
                              )
                            </span>
                            <span className="text-slate-600" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-mono text-slate-300 tabular-nums">
                              +91 {assignedDriverObj.phone}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onUpdateBookingStatus(booking.id, 'Completed')}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-500/20 cursor-pointer"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Mark Completed</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateBookingStatus(booking.id, 'Cancelled')}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-400 hover:border-rose-500/40 hover:text-rose-400 cursor-pointer"
                            >
                              <span>Cancel</span>
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                          <a
                            href={buildDriverDutySlipUrl(booking, assignedDriverObj)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition-colors hover:bg-emerald-400"
                          >
                            <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Send Duty Slip to Driver</span>
                          </a>

                          <a
                            href={buildCustomerKycUrl(booking, assignedDriverObj)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2.5 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-500/25"
                          >
                            <MessageCircle className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                            <span>Send Driver KYC &amp; MyGate Pass to Customer</span>
                          </a>

                          <button
                            type="button"
                            onClick={() => handleCopyMyGate(booking, assignedDriverObj)}
                            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#0A0F1C] px-4 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-500 hover:text-white cursor-pointer"
                          >
                            {copiedGateId === booking.id ? (
                              <>
                                <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                                <span>MyGate Pass Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-4 w-4" aria-hidden="true" />
                                <span>Copy MyGate Entry Pass</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: DRIVER FLEET */}
      {activeTab === 'fleet' && (
        <section className="mt-6 space-y-5">
          {/* Zone + Status Filter Bar */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(['All', ...ZONES] as const).map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setZoneFilter(z)}
                    className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      zoneFilter === z
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                        : 'border-slate-800 bg-[#111827] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {z}
                  </button>
                ))}
              </div>

              <span className="hidden text-slate-700 sm:inline" aria-hidden="true">
                |
              </span>

              <div className="flex flex-wrap gap-1.5">
                {(['All', 'Available', 'On Trip', 'Off Duty'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setDriverStatusFilter(st)}
                    className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      driverStatusFilter === st
                        ? 'border-amber-500 bg-amber-500/15 text-amber-300'
                        : 'border-slate-800 bg-[#111827] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative w-full lg:max-w-xs">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
              <input
                type="search"
                value={driverQuery}
                onChange={(e) => setDriverQuery(e.target.value)}
                placeholder="Search name, phone, EV, Luxury..."
                className="min-h-[42px] w-full rounded-xl border border-slate-800 bg-[#111827] pl-10 pr-4 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {filteredDrivers.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-[#111827] p-10 text-center">
              <p className="text-sm font-semibold text-white">No drivers match your filters</p>
              <p className="mt-1 text-xs text-slate-400">
                Adjust the zone or duty status filter, or add a new chauffeur to the fleet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredDrivers.map((driver) => (
                <article
                  key={driver.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#111827] p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-mono text-xs text-slate-400 tabular-nums">
                          {driver.badgeId} · {driver.experienceYears} yrs exp
                        </p>
                        <h3 className="mt-0.5 font-display text-base font-bold text-white">
                          {driver.name}
                        </h3>
                        <p className="mt-0.5 font-mono text-xs text-slate-300 tabular-nums">
                          +91 {driver.phone}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingDriver(driver);
                            setModalOpen(true);
                          }}
                          aria-label={`Edit ${driver.name}`}
                          className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-800 text-slate-300 transition-colors hover:border-slate-600 hover:text-white cursor-pointer"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>

                        {confirmDeleteId === driver.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteDriver(driver.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[38px] rounded-lg bg-rose-600 px-2.5 text-xs font-bold text-white cursor-pointer"
                          >
                            Delete?
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(driver.id)}
                            aria-label={`Delete ${driver.name}`}
                            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-800 text-slate-400 transition-colors hover:border-rose-500/40 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                      <span className="font-semibold text-slate-200">{driver.zone}</span>
                      <span aria-hidden="true">·</span>
                      <span>{driver.homeLocality}</span>
                    </div>

                    <p className="mt-2.5 text-xs text-emerald-300/90">
                      {driver.skills.join(' · ')}
                    </p>
                  </div>

                  {/* Quick Status Segmented Switch */}
                  <div
                    className="mt-4 grid grid-cols-3 gap-1.5 border-t border-slate-800/80 pt-4"
                    role="group"
                    aria-label={`Duty status for ${driver.name}`}
                  >
                    {(['Available', 'On Trip', 'Off Duty'] as const).map((st) => {
                      const active = driver.status === st;
                      const activeStyles =
                        st === 'Available'
                          ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                          : st === 'On Trip'
                            ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                            : 'border-slate-500 bg-slate-700/40 text-slate-200';
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => onUpdateDriverStatus(driver.id, st)}
                          className={`min-h-[38px] rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? activeStyles
                              : 'border-slate-800 bg-[#0A0F1C] text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {st}
                        </button>
                      );
                    })}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {modalOpen && (
        <DriverFormModal
          initialDriver={editingDriver}
          onSave={(payload) => {
            onSaveDriver(payload);
            setModalOpen(false);
            setEditingDriver(null);
          }}
          onClose={() => {
            setModalOpen(false);
            setEditingDriver(null);
          }}
        />
      )}
    </main>
  );
};
