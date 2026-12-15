import React, {useState} from 'react';
import {ArrowLeft, Delete, Lock, ShieldCheck} from 'lucide-react';
import {ADMIN_PIN, BRAND_NAME} from '../config';

interface AdminPinGateProps {
  onSuccess: () => void;
  onBackToBooking: () => void;
}

export const AdminPinGate: React.FC<AdminPinGateProps> = ({onSuccess, onBackToBooking}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const verifyPin = (candidate: string) => {
    if (candidate === ADMIN_PIN) {
      setError('');
      onSuccess();
    } else {
      setError('Incorrect dispatcher PIN. Please try again.');
      setPin('');
    }
  };

  const handleDigit = (digit: string) => {
    if (pin.length >= 6) return;
    const next = pin + digit;
    setPin(next);
    setError('');
    if (next.length === ADMIN_PIN.length) {
      setTimeout(() => verifyPin(next), 90);
    }
  };

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    verifyPin(pin);
  };

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-3.5rem)] max-w-md flex-col justify-center px-4 py-10">
      <div className="rounded-2xl border border-slate-800 bg-[#111827] p-6 sm:p-8">
        <div className="flex items-center justify-between">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <button
            type="button"
            onClick={onBackToBooking}
            className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-slate-400 transition-colors hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Customer View</span>
          </button>
        </div>

        <h1 className="mt-5 font-display text-2xl font-extrabold text-white">
          Dispatcher Console
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Enter your {BRAND_NAME} operations PIN to manage live bookings and Pune/PCMC fleet assignments.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="dispatcher-pin" className="sr-only">
              Dispatcher PIN
            </label>
            <input
              id="dispatcher-pin"
              type="password"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={pin}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, '').slice(0, 6);
                setPin(v);
                setError('');
              }}
              placeholder="Enter 4-digit PIN"
              className="min-h-[52px] w-full rounded-xl border border-slate-700 bg-[#0A0F1C] px-4 text-center font-mono text-2xl tracking-[0.5em] text-white placeholder:font-sans placeholder:text-sm placeholder:tracking-normal placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="text-center text-xs font-semibold text-rose-400">
              {error}
            </p>
          )}

          {/* Thumb-friendly numeric keypad */}
          <div className="grid grid-cols-3 gap-2.5">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigit(digit)}
                className="min-h-[52px] rounded-xl border border-slate-800 bg-[#0E1525] font-mono text-lg font-bold text-white transition-colors hover:border-slate-700 hover:bg-slate-800 active:scale-[0.97] cursor-pointer"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setPin('');
                setError('');
              }}
              className="min-h-[52px] rounded-xl border border-slate-800 bg-[#0E1525] text-xs font-semibold text-slate-400 transition-colors hover:text-white cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="min-h-[52px] rounded-xl border border-slate-800 bg-[#0E1525] font-mono text-lg font-bold text-white transition-colors hover:border-slate-700 hover:bg-slate-800 active:scale-[0.97] cursor-pointer"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              aria-label="Delete last digit"
              className="flex min-h-[52px] items-center justify-center rounded-xl border border-slate-800 bg-[#0E1525] text-slate-300 transition-colors hover:border-slate-700 hover:text-white cursor-pointer"
            >
              <Delete className="h-5 w-5" />
            </button>
          </div>

          <button
            type="submit"
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-400 active:scale-[0.99] cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Unlock Dispatch Dashboard</span>
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-400">
          Default Operations PIN:{' '}
          <span className="font-mono font-semibold text-amber-400 tabular-nums">{ADMIN_PIN}</span>
        </p>
      </div>
    </main>
  );
};
