import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Download, Smartphone } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // If already running as an installed PWA, hide the button
  if (isInstalled) {
    return null;
  }

  // Chromium / Android / Desktop flow
  if (isInstallable) {
    return (
      <button
        onClick={install}
        className="flex items-center gap-1.5 sm:gap-2 bg-yellow-500/10 border border-yellow-500/30 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-[10px] sm:text-xs font-bold text-yellow-500 hover:bg-yellow-500/20 transition-all shadow-lg shadow-yellow-500/5 uppercase tracking-wider sm:tracking-widest whitespace-nowrap shrink-0"
      >
        <Download className="w-3 h-3 shrink-0" />
        <span>Install</span>
        <span className="hidden sm:inline">App</span>
      </button>
    );
  }

  // iOS Safari flow (beforeinstallprompt is not supported by WebKit)
  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-1.5 sm:gap-2 bg-blue-500/10 border border-blue-500/30 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-[10px] sm:text-xs font-bold text-blue-400 hover:bg-blue-500/20 transition-all uppercase tracking-wider sm:tracking-widest whitespace-nowrap shrink-0"
        >
          <Smartphone className="w-3 h-3 shrink-0" />
          <span>iOS App</span>
        </button>

        <AnimatePresence>
          {showIOSGuide && (
            <div className="fixed inset-0 z-[11000] flex items-center justify-center bg-black/90 backdrop-blur-md p-4">
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="w-full max-w-sm rounded-[2.5rem] bg-zinc-900 border border-white/10 p-8 shadow-2xl text-center"
              >
                <div className="w-16 h-16 bg-blue-400/10 rounded-2xl flex items-center justify-center text-blue-400 mx-auto mb-6">
                   <Smartphone className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-black text-white uppercase tracking-widest mb-4">Install on iOS</h3>
                <p className="text-sm text-slate-400 leading-relaxed mb-8">
                  1. Tap the <strong className="text-white">Share</strong> button in Safari toolbar.<br />
                  2. Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.
                </p>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  className="w-full rounded-2xl bg-white/5 border border-white/10 py-4 text-xs font-black text-white uppercase tracking-[0.2em] hover:bg-white/10 transition-all"
                >
                  Got it
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </>
    );
  }

  return null;
};
