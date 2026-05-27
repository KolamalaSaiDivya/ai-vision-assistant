'use client';

import React from 'react';

interface NavigationHUDProps {
  targetLabel: string;
  distance: number;
  direction: string;
  isOnPath: boolean;
  className?: string;
}

export const NavigationHUD = React.forwardRef<HTMLDivElement, NavigationHUDProps>(
  ({ targetLabel, distance, direction, isOnPath, className }, ref) => {
    const getDirectionArrow = (dir: string) => {
      switch (dir) {
        case 'forward':
          return '↑';
        case 'back':
          return '↓';
        case 'left':
          return '←';
        case 'right':
          return '→';
        default:
          return '•';
      }
    };

    return (
      <div
        ref={ref}
        className={`absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-25 pointer-events-none select-none ${className || ''}`}
      >
        <div className="flex flex-col items-center gap-6">
          {/* Direction Arrow */}
          <div className="text-6xl text-green-400 opacity-70 transition-all duration-300">
            {getDirectionArrow(direction)}
          </div>

          {/* Distance and Target */}
          <div className="bg-black/60 backdrop-blur border border-green-900/30 rounded px-6 py-3 text-center">
            <p className="text-green-400 font-mono text-sm mb-1">{targetLabel}</p>
            <p className="text-green-300 font-mono text-xs">
              {distance.toFixed(0)}px away
            </p>
            {isOnPath && (
              <p className="text-yellow-400 font-mono text-xs mt-2">On Path</p>
            )}
          </div>
        </div>
      </div>
    );
  }
);

NavigationHUD.displayName = 'NavigationHUD';
