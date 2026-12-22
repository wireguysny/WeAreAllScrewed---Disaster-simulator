import React from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';

interface PWAInstallModalProps {
  open: boolean;
  onClose: () => void;
  isInstallable: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  onTriggerInstall: () => Promise<boolean>;
}

export const PWAInstallModal: React.FC<PWAInstallModalProps> = ({
  open,
  onClose,
  isInstallable,
  isIOS,
  isAndroid,
  onTriggerInstall,
}) => {
  if (!open) return null;

  const handleNativeInstall = async () => {
    const accepted = await onTriggerInstall();
    if (accepted) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-title"
    >
      <div className="w-full max-w-md bg-[#0B0F18] border border-[#2B3B54] p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2
              id="pwa-install-title"
              className="text-base font-semibold text-slate-100 font-display"
            >
              Install We Are All Screwed
            </h2>
            <p className="text-xs text-slate-400">
              Install on Android or iPhone (iOS Safari → Add to Home Screen) with ~2.4 MB offline world maps and zero tile downloads.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install dialog"
            className="p-1.5 text-slate-400 hover:text-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-[#07090E] border border-[#1F2A3C] p-3.5 space-y-2 text-xs text-slate-300">
          <div className="flex items-center gap-2 text-cyan-300 font-medium">
            <WifiOff className="w-4 h-4 shrink-0" />
            Offline Emergency Ready (~2.4 MB Total Cache)
          </div>
          <p className="text-slate-400 leading-relaxed">
            Once installed on your phone, the simulator, world map geometry, global doctrines, and climatological wind engine stay cached locally even if cell towers go down.
          </p>
        </div>

        {isInstallable ? (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleNativeInstall}
              className="w-full flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-[#07090E] font-semibold text-sm py-2.5 px-4 transition-colors"
            >
              <Download className="w-4 h-4" />
              Install Directly to Device
            </button>
            <p className="text-[11px] text-slate-400 leading-snug">
              <span className="text-slate-200 font-medium">On iPhone / iPad?</span> Open in Safari, tap{' '}
              <span className="text-slate-200">Share</span>, then tap{' '}
              <span className="text-slate-200">Add to Home Screen</span>.
            </p>
          </div>
        ) : isIOS ? (
          <div className="space-y-2 text-xs text-slate-300">
            <div className="font-semibold text-slate-100 flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-cyan-400" />
              iPhone / iPad Safari Steps
            </div>
            <ol className="list-decimal list-inside space-y-1.5 text-slate-300">
              <li>Tap the Share button at the bottom of Safari.</li>
              <li>Scroll down and tap Add to Home Screen.</li>
              <li>Tap Add to launch in full-screen standalone mode.</li>
            </ol>
          </div>
        ) : (
          <div className="space-y-3 text-xs text-slate-300">
            <div className="space-y-2">
              <div className="font-semibold text-slate-100 flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-cyan-400" />
                {isAndroid ? 'Android Chrome Install Steps' : 'Android & Desktop Chrome Install'}
              </div>
              <ol className="list-decimal list-inside space-y-1.5 text-slate-300">
                <li>Open this app directly in Chrome on your Android phone (outside preview iframes).</li>
                <li>Tap the three-dot menu (⋮) in the top-right corner of Chrome.</li>
                <li>Tap Install app or Add to Home screen for a standalone app icon.</li>
              </ol>
            </div>
            <div className="pt-2.5 border-t border-[#1F2A3C] text-[11px] text-slate-400 leading-snug">
              <span className="text-slate-200 font-medium">On iPhone / iPad (iOS Safari):</span> Tap the{' '}
              <span className="text-slate-200">Share</span> button at the bottom of Safari, then select{' '}
              <span className="text-slate-200">Add to Home Screen</span>.
            </div>
          </div>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-300 border border-[#1F2A3C] hover:border-slate-500 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
