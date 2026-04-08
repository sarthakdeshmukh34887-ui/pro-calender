import React, { useState, useEffect } from 'react';
import { Clock as ClockIcon } from 'lucide-react';

/**
 * Clock Component
 * Provides a real-time digital display with a responsive design.
 * @param {boolean} isMobile - Adjusts styling for mobile overlays.
 */
export const Clock = ({ isMobile = false }) => {
  const [time, setTime] = useState(new Date());

  // Update the time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);

    // Cleanup interval on component unmount
    return () => clearInterval(timer);
  }, []);

  // Format the time string
  const formattedTime = time.toLocaleTimeString([], { 
    hour: '2-digit', 
    minute: '2-digit', 
    second: '2-digit',
    hour12: true 
  });

  // Mobile-specific simplified view
  if (isMobile) {
    return (
      <div className="md:hidden flex items-center gap-1.5 opacity-60">
        <span className="text-[10px] font-mono font-bold dark:text-zinc-400">
          {formattedTime}
        </span>
      </div>
    );
  }

  // Desktop/Header glassmorphism view
  return (
    <div className="hidden md:flex items-center gap-2.5 bg-white/70 dark:bg-white/5 px-4 py-2 rounded-full border border-zinc-200 dark:border-zinc-800 shadow-sm backdrop-blur-md transition-all">
      <ClockIcon className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 animate-pulse" />
      <span className="text-[12px] font-black font-mono tracking-widest text-zinc-800 dark:text-zinc-100 leading-none">
        {formattedTime}
      </span>
    </div>
  );
};