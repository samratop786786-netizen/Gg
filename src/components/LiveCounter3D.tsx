import React, { useEffect, useState } from 'react';
import { motion, useSpring, useTransform, AnimatePresence } from 'motion/react';

const NumberTicker = ({ value }: { value: number }) => {
  const spring = useSpring(value, {
    mass: 0.8,
    stiffness: 75,
    damping: 15,
  });

  useEffect(() => {
    spring.set(value);
  }, [value, spring]);

  const displayValue = useTransform(spring, (latest) => Math.floor(latest).toLocaleString());

  return (
    <motion.span className="inline-block tabular-nums font-black">
      {displayValue}
    </motion.span>
  );
};

export const RollingNumber = ({ value }: { value: number }) => {
  const digits = value.toString().split('');

  return (
    <div className="flex items-center gap-1.5 md:gap-2">
      {digits.map((digit, i) => (
        <div 
          key={digits.length - i} 
          className="relative w-8 h-12 md:w-12 md:h-16 bg-gradient-to-b from-zinc-800 to-black border border-white/10 rounded-lg flex items-center justify-center overflow-hidden shadow-[inset_0_2px_10px_rgba(0,0,0,0.8),0_5px_15px_rgba(0,0,0,0.5)]"
          style={{ perspective: '1000px' }}
        >
          {/* Middle line for mechanical look */}
          <div className="absolute top-1/2 left-0 right-0 h-[1px] bg-white/5 z-20" />
          
          <AnimatePresence mode="popLayout">
            <motion.div
              key={`${digit}-${digits.length - i}`}
              initial={{ y: '100%', rotateX: -90, opacity: 0 }}
              animate={{ y: 0, rotateX: 0, opacity: 1 }}
              exit={{ y: '-100%', rotateX: 90, opacity: 0 }}
              transition={{ 
                type: 'spring', 
                stiffness: 120, 
                damping: 15,
                duration: 0.5 
              }}
              className="absolute inset-0 flex items-center justify-center font-black"
              style={{ transformOrigin: 'center center' }}
            >
              {digit}
            </motion.div>
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
};

export const LiveCounter3D = ({ label, value, colorClass = "text-white" }: { label: string, value: number, colorClass?: string }) => {
  return (
    <div className="flex flex-col items-center">
      <div className="text-[10px] uppercase font-black tracking-[0.2em] text-slate-500 mb-4">{label}</div>
      <div className="relative group">
        <div className="absolute -inset-6 bg-gradient-to-r from-yellow-500/10 to-emerald-500/10 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
        <div className={`relative flex items-center gap-3 p-1`}>
          <div className={`font-playfair font-black ${colorClass}`}>
            <RollingNumber value={value} />
          </div>
        </div>
      </div>
    </div>
  );
};
