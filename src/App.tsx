import {useEffect, useState} from 'react';
import {AdminDashboardView} from './components/AdminDashboardView';
import {AdminPinGate} from './components/AdminPinGate';
import {CustomerBookingView} from './components/CustomerBookingView';
import {Header} from './components/Header';
import {OfflineIndicator} from './components/OfflineIndicator';
import {BRAND_NAME, BRAND_TAGLINE} from './config';
import type {Booking, BookingStatus, Driver, DriverStatus, SavedGarage} from './types';
import {
  clearSavedGarage,
  loadBookings,
  loadDrivers,
  loadSavedGarage,
  resetDemoData,
  saveBookings,
  saveDrivers,
  saveGarage,
} from './utils/storage';

const ADMIN_SESSION_KEY = 'dmc_admin_unlocked';

function getPathFromLocation(): '/' | '/admin' {
  if (typeof window === 'undefined') return '/';
  const pathname = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (pathname.startsWith('/admin') || hash.startsWith('#/admin')) {
    return '/admin';
  }
  return '/';
}

export default function App() {
  const [currentPath, setCurrentPath] = useState<'/' | '/admin'>(getPathFromLocation);
  const [drivers, setDrivers] = useState<Driver[]>(() => loadDrivers());
  const [bookings, setBookings] = useState<Booking[]>(() => loadBookings());
  const [savedGarage, setSavedGarage] = useState<SavedGarage | null>(() => loadSavedGarage());
  const [adminUnlocked, setAdminUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  });

  // Sync browser history navigation (/ and /admin)
  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(getPathFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onPopState);
    };
  }, []);

  // Keep browser document title synchronized
  useEffect(() => {
    document.title =
      currentPath === '/admin'
        ? `Dispatcher Admin — ${BRAND_NAME}`
        : `${BRAND_NAME} — ${BRAND_TAGLINE}`;
  }, [currentPath]);

  const navigate = (path: '/' | '/admin') => {
    if (path !== currentPath) {
      try {
        window.history.pushState({}, '', path);
      } catch {
        window.location.hash = path === '/admin' ? '#/admin' : '';
      }
      setCurrentPath(path);
      window.scrollTo({top: 0, behavior: 'smooth'});
    }
  };

  const handleCreateBooking = (newBooking: Booking, garageToSave?: SavedGarage) => {
    const updatedBookings = [newBooking, ...bookings];
    setBookings(updatedBookings);
    saveBookings(updatedBookings);

    if (garageToSave) {
      setSavedGarage(garageToSave);
      saveGarage(garageToSave);
    }
  };

  const handleClearGarage = () => {
    clearSavedGarage();
    setSavedGarage(null);
  };

  const handleAssignDriver = (bookingId: string, driverId: string) => {
    const driver = drivers.find((d) => d.id === driverId);
    if (!driver) return;

    const updatedBookings = bookings.map((b) =>
      b.id === bookingId
        ? {
            ...b,
            status: 'Assigned' as BookingStatus,
            assignedDriverId: driver.id,
            assignedDriverName: driver.name,
            assignedDriverPhone: driver.phone,
            assignedDriverBadgeId: driver.badgeId,
          }
        : b,
    );

    const updatedDrivers = drivers.map((d) =>
      d.id === driverId ? {...d, status: 'On Trip' as DriverStatus} : d,
    );

    setBookings(updatedBookings);
    setDrivers(updatedDrivers);
    saveBookings(updatedBookings);
    saveDrivers(updatedDrivers);
  };

  const handleUpdateBookingStatus = (bookingId: string, nextStatus: BookingStatus) => {
    const target = bookings.find((b) => b.id === bookingId);
    const updatedBookings = bookings.map((b) =>
      b.id === bookingId ? {...b, status: nextStatus} : b,
    );
    setBookings(updatedBookings);
    saveBookings(updatedBookings);

    // Release driver back to Available when trip is completed or cancelled
    if (
      target?.assignedDriverId &&
      (nextStatus === 'Completed' || nextStatus === 'Cancelled')
    ) {
      const updatedDrivers = drivers.map((d) =>
        d.id === target.assignedDriverId && d.status === 'On Trip'
          ? {...d, status: 'Available' as DriverStatus}
          : d,
      );
      setDrivers(updatedDrivers);
      saveDrivers(updatedDrivers);
    }
  };

  const handleSaveDriver = (
    payload: Omit<Driver, 'id' | 'badgeId' | 'kycVerified'> & {id?: string},
  ) => {
    if (payload.id) {
      const updatedDrivers = drivers.map((d) =>
        d.id === payload.id
          ? {
              ...d,
              name: payload.name,
              phone: payload.phone,
              zone: payload.zone,
              homeLocality: payload.homeLocality,
              skills: payload.skills,
              status: payload.status,
              experienceYears: payload.experienceYears,
            }
          : d,
      );
      setDrivers(updatedDrivers);
      saveDrivers(updatedDrivers);
    } else {
      const prefix =
        payload.zone === 'Pune West' ? 'W' : payload.zone === 'Pune East' ? 'E' : 'P';
      const nextNum = String(drivers.length + 1).padStart(2, '0');
      const created: Driver = {
        id: `drv-${Date.now()}`,
        badgeId: `DMC-${prefix}${nextNum}`,
        name: payload.name,
        phone: payload.phone,
        zone: payload.zone,
        homeLocality: payload.homeLocality,
        skills: payload.skills,
        status: payload.status,
        experienceYears: payload.experienceYears,
        kycVerified: true,
      };
      const updatedDrivers = [created, ...drivers];
      setDrivers(updatedDrivers);
      saveDrivers(updatedDrivers);
    }
  };

  const handleDeleteDriver = (driverId: string) => {
    const updatedDrivers = drivers.filter((d) => d.id !== driverId);
    setDrivers(updatedDrivers);
    saveDrivers(updatedDrivers);
  };

  const handleUpdateDriverStatus = (driverId: string, nextStatus: DriverStatus) => {
    const updatedDrivers = drivers.map((d) =>
      d.id === driverId ? {...d, status: nextStatus} : d,
    );
    setDrivers(updatedDrivers);
    saveDrivers(updatedDrivers);
  };

  const handleResetDemoData = () => {
    const {drivers: freshDrivers, bookings: freshBookings} = resetDemoData();
    setDrivers(freshDrivers);
    setBookings(freshBookings);
  };

  const handleUnlockAdmin = () => {
    setAdminUnlocked(true);
    try {
      sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
    } catch {
      // ignore
    }
  };

  const handleLockAdmin = () => {
    setAdminUnlocked(false);
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-dvh bg-[#0A0F1C] text-slate-100">
      <Header currentPath={currentPath} onNavigate={navigate} />

      {currentPath === '/' ? (
        <CustomerBookingView
          bookings={bookings}
          savedGarage={savedGarage}
          onCreateBooking={handleCreateBooking}
          onClearGarage={handleClearGarage}
        />
      ) : adminUnlocked ? (
        <AdminDashboardView
          bookings={bookings}
          drivers={drivers}
          onAssignDriver={handleAssignDriver}
          onUpdateBookingStatus={handleUpdateBookingStatus}
          onSaveDriver={handleSaveDriver}
          onDeleteDriver={handleDeleteDriver}
          onUpdateDriverStatus={handleUpdateDriverStatus}
          onResetDemoData={handleResetDemoData}
          onLockAdmin={handleLockAdmin}
        />
      ) : (
        <AdminPinGate onSuccess={handleUnlockAdmin} onBackToBooking={() => navigate('/')} />
      )}

      {/* Clean Quiet Footer */}
      <footer className="border-t border-slate-800/80 bg-[#0A0F1C] py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-slate-400 sm:flex-row sm:px-6">
          <p>
            <strong className="text-slate-200">{BRAND_NAME}</strong> · {BRAND_TAGLINE}
          </p>
          <div className="flex items-center gap-4">
            <span>Pune · PCMC · Mumbai Airport</span>
            <button
              type="button"
              onClick={() => navigate(currentPath === '/admin' ? '/' : '/admin')}
              className="font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
            >
              {currentPath === '/admin' ? 'Customer Booking' : 'Dispatcher Login'}
            </button>
          </div>
        </div>
      </footer>

      <OfflineIndicator />
    </div>
  );
}
