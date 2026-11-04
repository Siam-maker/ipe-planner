import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import ipeLogo from '../assets/ipe-logo.png';

interface SplashScreenProps {
  onComplete: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const [isVisible, setIsVisible] = useState(() => {
    // If previously seen in this browser session or query string has autostart, skip immediately
    if (typeof window !== 'undefined') {
      try {
        if (
          sessionStorage.getItem('ipe_splash_seen') ||
          window.location.search.includes('autostart=1')
        ) {
          return false;
        }
      } catch {
        // Ignore storage errors in restricted iframe
      }
    }
    return true;
  });

  useEffect(() => {
    if (!isVisible) {
      onComplete();
      return;
    }

    try {
      sessionStorage.setItem('ipe_splash_seen', '1');
    } catch {
      // Ignore storage errors
    }

    const timer = setTimeout(() => {
      setIsVisible(false);
    }, 850);

    return () => clearTimeout(timer);
  }, [isVisible, onComplete]);

  const handleDismiss = () => {
    setIsVisible(false);
  };

  return (
    <AnimatePresence onExitComplete={onComplete}>
      {isVisible && (
        <motion.div
          key="splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          onClick={handleDismiss}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F5F1EA] dark:bg-[#181513] text-[#2B2622] dark:text-[#EDE8E1] cursor-pointer select-none px-4 paper-grain"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 8 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center text-center max-w-sm"
          >
            {/* IPE BUET Logo */}
            <div className="relative mb-4 p-3 bg-[#FAF6F0] dark:bg-[#201D1A] rounded-2xl shadow-xs border border-[#E2DACF] dark:border-[#36302B]">
              <img
                src={ipeLogo}
                alt="BUET IPE Logo"
                className="w-20 sm:w-24 h-auto object-contain rounded-xl"
              />
            </div>

            <motion.h1
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08, duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="text-xl sm:text-2xl font-bold tracking-tight text-[#2B2622] dark:text-[#EDE8E1] mb-1"
            >
              IPE Study Planner
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.15, duration: 0.25 }}
              className="text-xs text-[#6E655F] dark:text-[#A8A199] font-medium"
            >
              Department of Industrial &amp; Production Engineering · BUET
            </motion.p>

            {/* Subtle progress track */}
            <div className="w-40 bg-[#EBE4D8] dark:bg-[#282420] rounded-full h-1 mt-5 overflow-hidden">
              <motion.div
                initial={{ width: '0%' }}
                animate={{ width: '100%' }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                className="h-full bg-[#C65D3B] dark:bg-[#D96D4B] rounded-full"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
