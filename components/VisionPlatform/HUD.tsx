'use client';

import React from 'react';
import { Badge } from '@/components/ui/badge';

interface HUDProps {
  fps: number;
  detectionCount: number;
  ocrActive: boolean;
  ocrResultCount: number;
  systemHealth: number;
  isRecording?: boolean;
  className?: string;
}

export const HUD = React.forwardRef<HTMLDivElement, HUDProps>(
  ({ fps, detectionCount, ocrActive, ocrResultCount, systemHealth, isRecording, className }, ref) => {
    const healthColor = systemHealth > 75 ? 'bg-green-900' : systemHealth > 50 ? 'bg-yellow-900' : 'bg-red-900';
    const healthTextColor = systemHealth > 75 ? 'text-green-400' : systemHealth > 50 ? 'text-yellow-400' : 'text-red-400';

    return (
      <div
        ref={ref}
        className={`absolute top-4 left-4 right-4 z-30 pointer-events-none select-none ${className || ''}`}
      >
        {/* Top-left status */}
        <div className="flex flex-col gap-2 w-fit">
          <div className="bg-black/60 backdrop-blur border border-green-900/30 rounded px-3 py-2 text-sm font-mono">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-green-400">FPS: {fps}</span>
            </div>
          </div>

          <div className="bg-black/60 backdrop-blur border border-blue-900/30 rounded px-3 py-2 text-sm font-mono">
            <div className="text-blue-400">
              Objects: {detectionCount}
            </div>
          </div>

          {ocrActive && (
            <div className="bg-black/60 backdrop-blur border border-purple-900/30 rounded px-3 py-2 text-sm font-mono">
              <div className="text-purple-400">
                Text: {ocrResultCount}
              </div>
            </div>
          )}
        </div>

        {/* Top-right system health */}
        <div className="absolute top-0 right-0 flex flex-col gap-2 items-end w-fit">
          <div className={`${healthColor} backdrop-blur border border-opacity-30 rounded px-4 py-2 text-sm font-mono`}>
            <div className={`${healthTextColor}`}>
              System Health: {systemHealth.toFixed(0)}%
            </div>
            <div className="w-48 h-1 bg-black/40 rounded mt-2 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${healthColor}`}
                style={{ width: `${systemHealth}%` }}
              />
            </div>
          </div>

          {isRecording && (
            <div className="bg-red-900/80 backdrop-blur border border-red-600/30 rounded px-3 py-2 text-xs font-mono text-red-400 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              Recording
            </div>
          )}
        </div>
      </div>
    );
  }
);

HUD.displayName = 'HUD';
