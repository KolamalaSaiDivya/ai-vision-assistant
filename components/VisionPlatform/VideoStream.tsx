'use client';

import React, { useRef, useEffect, useState } from 'react';

interface VideoStreamProps {
  onStreamReady?: (stream: MediaStream) => void;
  onError?: (error: Error) => void;
  className?: string;
}

export const VideoStream = React.forwardRef<HTMLVideoElement, VideoStreamProps>(
  ({ onStreamReady, onError, className }, ref) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [isReady, setIsReady] = useState(false);
    const [error, setError] = useState<Error | null>(null);

    useEffect(() => {
      const startStream = async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: {
              width: { ideal: 1280 },
              height: { ideal: 720 },
              facingMode: 'environment',
            },
            audio: false,
          });

          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.onloadedmetadata = () => {
              videoRef.current?.play();
              setIsReady(true);
              onStreamReady?.(stream);
            };
          }
        } catch (err) {
          const error = err instanceof Error ? err : new Error(String(err));
          setError(error);
          onError?.(error);
          console.error('[v0] Failed to get user media:', error);
        }
      };

      startStream();

      return () => {
        if (videoRef.current?.srcObject instanceof MediaStream) {
          videoRef.current.srcObject.getTracks().forEach(track => track.stop());
        }
      };
    }, [onStreamReady, onError]);

    return (
      <div className={`relative w-full h-full bg-black overflow-hidden ${className || ''}`}>
        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-50">
            <div className="text-center text-white p-4">
              <p className="text-sm mb-2">Camera access required</p>
              <p className="text-xs text-gray-400">{error.message}</p>
            </div>
          </div>
        )}
        <video
          ref={videoRef}
          className="w-full h-full object-cover"
          muted
          playsInline
        />
        {!isReady && !error && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-40">
            <div className="text-white text-sm">Initializing camera...</div>
          </div>
        )}
      </div>
    );
  }
);

VideoStream.displayName = 'VideoStream';
