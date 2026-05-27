'use client';

import React from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';

interface InfoPanelProps {
  ocrResults: Array<{ text: string; confidence: number; timestamp: number }>;
  narrationEvents: Array<{ id: string; text: string; timestamp: number; type: string }>;
  className?: string;
}

export const InfoPanel = React.forwardRef<HTMLDivElement, InfoPanelProps>(
  ({ ocrResults, narrationEvents, className }, ref) => {
    return (
      <div
        ref={ref}
        className={`absolute right-4 top-4 bottom-4 w-80 z-30 pointer-events-auto select-text flex flex-col gap-4 ${className || ''}`}
      >
        {/* OCR Results */}
        <Card className="bg-black/60 backdrop-blur border-blue-900/30 flex-1 overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-blue-900/30">
            <h3 className="text-sm font-semibold text-blue-400">Detected Text</h3>
          </div>
          <ScrollArea className="flex-1">
            <div className="p-4 space-y-2">
              {ocrResults.length === 0 ? (
                <p className="text-xs text-gray-500">No text detected</p>
              ) : (
                ocrResults.map((result, idx) => (
                  <div key={idx} className="text-xs border border-blue-900/20 rounded p-2 bg-blue-900/10">
                    <p className="text-blue-200 break-words">{result.text}</p>
                    <div className="flex justify-between items-center mt-1 text-gray-500 text-xs">
                      <span>{(result.confidence * 100).toFixed(0)}%</span>
                      <span className="text-gray-600">
                        {new Date(result.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </Card>

        {/* Narration Events */}
        <Card className="bg-black/60 backdrop-blur border-purple-900/30 flex-1 overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-purple-900/30">
            <h3 className="text-sm font-semibold text-purple-400">Events</h3>
          </div>
          <ScrollArea className="flex-1">
            <div className="p-4 space-y-2">
              {narrationEvents.length === 0 ? (
                <p className="text-xs text-gray-500">No events</p>
              ) : (
                narrationEvents.map((event, idx) => (
                  <div key={event.id} className="text-xs border border-purple-900/20 rounded p-2 bg-purple-900/10">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <p className="text-purple-200 flex-1 break-words">{event.text}</p>
                      <Badge variant="outline" className="text-xs shrink-0 border-purple-600/30 text-purple-400">
                        {event.type}
                      </Badge>
                    </div>
                    <p className="text-gray-500">
                      {new Date(event.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </Card>
      </div>
    );
  }
);

InfoPanel.displayName = 'InfoPanel';
