import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAppContext } from '../context/AppContext';

export const Toast: React.FC = () => {
  const { toastMessage, clearToast } = useAppContext();

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        clearToast();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage, clearToast]);

  return (
    <AnimatePresence>
      {toastMessage && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className="fixed bottom-[96px] left-1/2 -translate-x-1/2 md:bottom-24 z-[1000] max-w-[calc(100vw-32px)] bg-[var(--color-island-bg)] text-white py-3 px-5 rounded-full shadow-[var(--shadow-float-val)] font-medium text-[14px] truncate pointer-events-none"
        >
          {toastMessage}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
