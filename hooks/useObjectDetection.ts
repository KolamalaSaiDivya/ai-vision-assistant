'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { DetectedObject, detectionEngine } from '@/lib/services/detectionEngine';

interface UseObjectDetectionOptions {
  enabled?: boolean;
  frameRate?: number;
}

export function useObjectDetection(
  videoRef: React.RefObject<HTMLVideoElement>,
  canvasRef: React.RefObject<HTMLCanvasElement>,
  options: UseObjectDetectionOptions = {}
) {
  const { enabled = true, frameRate = 15 } = options;
  
  const [detections, setDetections] = useState<DetectedObject[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [fps, setFps] = useState(0);
  const [error, setError] = useState<string | null>(null);
  
  const frameCountRef = useRef(0);
  const lastTimeRef = useRef(Date.now());
  const processingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const detectionReadyRef = useRef(false);

  // Initialize detection engine
  useEffect(() => {
    const init = async () => {
      try {
        await detectionEngine.initialize();
        detectionReadyRef.current = true;
      } catch (err) {
        setError('Failed to initialize detection engine');
        console.error('[v0] Detection init error:', err);
      }
    };

    init();

    return () => {
      if (processingIntervalRef.current) {
        clearInterval(processingIntervalRef.current);
      }
    };
  }, []);

  const processFrame = useCallback(async () => {
    if (!enabled || !detectionReadyRef.current || !videoRef.current || !canvasRef.current) {
      return;
    }

    if (videoRef.current.paused || videoRef.current.ended) {
      return;
    }

    try {
      setIsProcessing(true);

      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Draw video frame to canvas
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);

      // Run detection
      const detected = await detectionEngine.detectObjects(canvas);
      setDetections(detected);

      // Update FPS
      frameCountRef.current++;
      const now = Date.now();
      if (now - lastTimeRef.current >= 1000) {
        setFps(frameCountRef.current);
        frameCountRef.current = 0;
        lastTimeRef.current = now;
      }

      setError(null);
    } catch (err) {
      setError('Detection error: ' + String(err));
      console.error('[v0] Detection error:', err);
    } finally {
      setIsProcessing(false);
    }
  }, [enabled, videoRef, canvasRef]);

  // Set up detection loop
  useEffect(() => {
    if (enabled && detectionReadyRef.current) {
      if (processingIntervalRef.current) {
        clearInterval(processingIntervalRef.current);
      }

      const interval = 1000 / frameRate;
      processingIntervalRef.current = setInterval(processFrame, interval);

      return () => {
        if (processingIntervalRef.current) {
          clearInterval(processingIntervalRef.current);
        }
      };
    }
  }, [enabled, frameRate, processFrame]);

  return {
    detections,
    isProcessing,
    fps,
    error,
    isReady: detectionReadyRef.current,
  };
}
