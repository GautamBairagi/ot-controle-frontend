
import React from 'react';

export const Logo: React.FC<{ className?: string; iconOnly?: boolean }> = ({ className = "h-8", iconOnly = false }) => {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {/* Target Icon */}
      <svg viewBox="0 0 100 100" className="h-full w-auto fill-none" xmlns="http://www.w3.org/2000/svg">
        {/* Outer C */}
        <path d="M40 25 C 25 25, 20 40, 20 50 C 20 60, 25 75, 40 75" stroke="black" strokeWidth="8" strokeLinecap="round" />
        <path d="M55 25 C 70 25, 75 40, 75 50 C 75 60, 70 75, 55 75" stroke="black" strokeWidth="8" strokeLinecap="round" />
        
        {/* Inner C */}
        <path d="M45 35 C 35 35, 32 45, 32 50 C 32 55, 35 65, 45 65" stroke="black" strokeWidth="6" strokeLinecap="round" />
        <path d="M55 35 C 65 35, 68 45, 68 50 C 68 55, 65 65, 55 65" stroke="black" strokeWidth="6" strokeLinecap="round" />

        {/* Center Dot */}
        <circle cx="50" cy="50" r="6" fill="#3B82F6" />
        
        {/* Arrow */}
        <line x1="0" y1="50" x2="42" y2="50" stroke="black" strokeWidth="4" />
        <path d="M10 40 L 25 50 L 10 60 Z" fill="#2563EB" />
      </svg>
      
      {!iconOnly && (
        <div className="flex items-center font-bold text-gray-900 tracking-tight">
          <span className="text-2xl">OT</span>
          <span className="mx-1 text-blue-600">|</span>
          <span className="text-2xl">Control</span>
        </div>
      )}
    </div>
  );
};
