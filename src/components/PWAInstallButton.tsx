import React, {useState} from 'react';
import {CheckCircle2, Download, Share, Smartphone, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showModal, setShowModal] = useState(false);
  const [installing, setInstalling] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleNativeInstall = async () => {
    setInstalling(true);
    try {
      const accepted = await install();
      if (accepted) {
        setShowModal(false);
      }
    } finally {
      setInstalling(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setShowModal(true)}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/12 px-3 py-2 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20 hover:text-emerald-200 whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Install</span>
      </button>

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-modal-title"
          onClick={() => setShowModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#111827] p-6 text-left shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src="/icon.svg"
                  alt=""
                  width={40}
                  height={40}
                  className="h-10 w-10 rounded-xl border border-slate-700"
                />
                <div>
                  <h3 id="pwa-install-modal-title" className="font-display text-lg font-bold text-white">
                    Install DriveMyCar
                  </h3>
                  <p className="text-xs text-emerald-400 font-medium">
                    Standalone PWA · Offline Ready
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                aria-label="Close install modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              Install DriveMyCar on your Android or iPhone home screen for instant 1-tap driver bookings, offline Saved Garage access, and direct WhatsApp dispatch.
            </p>

            {/* Native Chromium / Android Chrome Install Action */}
            {isInstallable ? (
              <div className="mt-5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4">
                <p className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Ready for instant 1-tap install on this device</span>
                </p>
                <button
                  type="button"
                  disabled={installing}
                  onClick={handleNativeInstall}
                  className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-400 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                >
                  <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{installing ? 'Opening Install Prompt...' : 'Install DriveMyCar App'}</span>
                </button>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                {!isIOS && (
                  <div className="rounded-xl border border-slate-800 bg-[#0A0F1C] p-4">
                    <p className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                      <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Android Chrome / Desktop</span>
                    </p>
                    <ol className="mt-2.5 space-y-2 text-xs text-slate-300">
                      <li>
                        1. Tap the browser menu (<strong className="text-white">⋮</strong>) or install icon in the address bar.
                      </li>
                      <li>
                        2. Choose <strong className="text-white">Install app</strong> or{' '}
                        <strong className="text-white">Add to Home screen</strong>.
                      </li>
                    </ol>
                  </div>
                )}

                <div className="rounded-xl border border-slate-800 bg-[#0A0F1C] p-4">
                  <p className="flex items-center gap-2 text-xs font-bold text-amber-400">
                    <Share className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>iPhone / iPad (Safari)</span>
                  </p>
                  <ol className="mt-2.5 space-y-2 text-xs text-slate-300">
                    <li>
                      1. Tap the <strong className="text-white">Share</strong> icon in Safari&apos;s bottom toolbar.
                    </li>
                    <li>
                      2. Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.
                    </li>
                    <li>
                      3. Tap <strong className="text-white">Add</strong> to launch full-screen.
                    </li>
                  </ol>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl border border-slate-700 bg-slate-800/80 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-700 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};
