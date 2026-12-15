import React, {useState} from 'react';
import {X} from 'lucide-react';
import {DRIVER_SKILLS, LOCALITIES, ZONES} from '../config';
import type {Driver, DriverSkill, DriverStatus, ZoneName} from '../types';

interface DriverFormModalProps {
  initialDriver?: Driver | null;
  onSave: (driver: Omit<Driver, 'id' | 'badgeId' | 'kycVerified'> & {id?: string}) => void;
  onClose: () => void;
}

export const DriverFormModal: React.FC<DriverFormModalProps> = ({
  initialDriver,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(initialDriver?.name ?? '');
  const [phone, setPhone] = useState(initialDriver?.phone ?? '');
  const [zone, setZone] = useState<ZoneName>(initialDriver?.zone ?? 'Pune West');
  const [homeLocality, setHomeLocality] = useState(initialDriver?.homeLocality ?? 'Baner');
  const [experienceYears, setExperienceYears] = useState<number>(
    initialDriver?.experienceYears ?? 5,
  );
  const [status, setStatus] = useState<DriverStatus>(initialDriver?.status ?? 'Available');
  const [skills, setSkills] = useState<DriverSkill[]>(
    initialDriver?.skills ?? ['Manual', 'Automatic'],
  );
  const [error, setError] = useState('');

  const zoneLocalities = LOCALITIES.filter((l) => l.zone === zone);

  const toggleSkill = (skill: DriverSkill) => {
    setSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill],
    );
  };

  const handleZoneChange = (nextZone: ZoneName) => {
    setZone(nextZone);
    const matchingLocs = LOCALITIES.filter((l) => l.zone === nextZone);
    if (matchingLocs.length > 0 && !matchingLocs.some((l) => l.name === homeLocality)) {
      setHomeLocality(matchingLocs[0].name);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanPhone = phone.replace(/\D/g, '');

    if (cleanName.length < 2) {
      setError('Please enter driver full name.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (skills.length === 0) {
      setError('Select at least one driving skill.');
      return;
    }

    onSave({
      id: initialDriver?.id,
      name: cleanName,
      phone: cleanPhone,
      zone,
      homeLocality: homeLocality.trim() || zoneLocalities[0]?.name || 'Baner',
      experienceYears: Math.max(1, Math.min(35, experienceYears)),
      status,
      skills,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 backdrop-blur-sm sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="driver-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-800 bg-[#111827] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id="driver-modal-title" className="font-display text-xl font-bold text-white">
            {initialDriver ? `Edit Driver (${initialDriver.badgeId})` : 'Add In-House Driver'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="drv-name" className="block text-xs font-semibold text-slate-300">
                Driver Full Name
              </label>
              <input
                id="drv-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Omkar Joshi"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0A0F1C] px-3.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label htmlFor="drv-phone" className="block text-xs font-semibold text-slate-300">
                10-Digit Mobile
              </label>
              <input
                id="drv-phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="9823012345"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0A0F1C] px-3.5 font-mono text-sm text-white focus:border-emerald-500 focus:outline-none tabular-nums"
                required
              />
            </div>

            <div>
              <label htmlFor="drv-zone" className="block text-xs font-semibold text-slate-300">
                Base Zone
              </label>
              <select
                id="drv-zone"
                value={zone}
                onChange={(e) => handleZoneChange(e.target.value as ZoneName)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0A0F1C] px-3.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              >
                {ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="drv-locality" className="block text-xs font-semibold text-slate-300">
                Home Locality
              </label>
              <select
                id="drv-locality"
                value={homeLocality}
                onChange={(e) => setHomeLocality(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0A0F1C] px-3.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              >
                {zoneLocalities.map((l) => (
                  <option key={l.name} value={l.name}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="drv-exp" className="block text-xs font-semibold text-slate-300">
                Experience (Years)
              </label>
              <input
                id="drv-exp"
                type="number"
                min={1}
                max={35}
                value={experienceYears}
                onChange={(e) => setExperienceYears(Number(e.target.value))}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0A0F1C] px-3.5 font-mono text-sm text-white focus:border-emerald-500 focus:outline-none tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="drv-status" className="block text-xs font-semibold text-slate-300">
                Duty Status
              </label>
              <select
                id="drv-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as DriverStatus)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0A0F1C] px-3.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              >
                <option value="Available">Available</option>
                <option value="On Trip">On Trip</option>
                <option value="Off Duty">Off Duty</option>
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-300">
              Certified Driving Skills
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {DRIVER_SKILLS.map((skill) => {
                const active = skills.includes(skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => toggleSkill(skill)}
                    className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                        : 'border-slate-700 bg-[#0A0F1C] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {skill}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-semibold text-rose-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-emerald-500 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
            >
              {initialDriver ? 'Save Changes' : 'Add Driver'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
