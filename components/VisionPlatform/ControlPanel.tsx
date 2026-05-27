'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';

interface ControlPanelProps {
  isRunning: boolean;
  onToggleRunning: () => void;
  fps: number;
  onFpsChange: (fps: number) => void;
  ocrEnabled: boolean;
  onToggleOCR: () => void;
  narrationEnabled: boolean;
  onToggleNarration: () => void;
  className?: string;
}

export const ControlPanel = React.forwardRef<HTMLDivElement, ControlPanelProps>(
  (
    {
      isRunning,
      onToggleRunning,
      fps,
      onFpsChange,
      ocrEnabled,
      onToggleOCR,
      narrationEnabled,
      onToggleNarration,
      className,
    },
    ref
  ) => {
    return (
      <div
        ref={ref}
        className={`absolute bottom-4 left-4 right-4 z-30 pointer-events-auto select-none ${className || ''}`}
      >
        <Card className="bg-black/60 backdrop-blur border-green-900/30 p-4">
          <div className="space-y-4">
            {/* Main controls */}
            <div className="flex gap-2 justify-center flex-wrap">
              <Button
                onClick={onToggleRunning}
                variant={isRunning ? 'default' : 'outline'}
                size="sm"
                className={isRunning ? 'bg-green-600 hover:bg-green-700' : ''}
              >
                {isRunning ? '▶ Running' : '⏸ Paused'}
              </Button>

              <Button
                onClick={onToggleOCR}
                variant={ocrEnabled ? 'default' : 'outline'}
                size="sm"
                className={ocrEnabled ? 'bg-blue-600 hover:bg-blue-700' : ''}
              >
                {ocrEnabled ? '📄 OCR On' : '📄 OCR Off'}
              </Button>

              <Button
                onClick={onToggleNarration}
                variant={narrationEnabled ? 'default' : 'outline'}
                size="sm"
                className={narrationEnabled ? 'bg-purple-600 hover:bg-purple-700' : ''}
              >
                {narrationEnabled ? '🔊 Narration On' : '🔊 Narration Off'}
              </Button>
            </div>

            {/* FPS Slider */}
            <div className="space-y-2">
              <label className="text-xs text-green-400 font-mono">
                FPS: {fps}
              </label>
              <Slider
                min={1}
                max={30}
                step={1}
                value={[fps]}
                onValueChange={(value) => onFpsChange(value[0])}
                className="w-full"
              />
            </div>
          </div>
        </Card>
      </div>
    );
  }
);

ControlPanel.displayName = 'ControlPanel';
