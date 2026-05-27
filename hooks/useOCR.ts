'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { OCRResult, ocrEngine } from '@/lib/services/ocrEngine';

interface UseOCROptions {
  enabled?: boolean;
  checkInterval?: number;
}

export function useOCR(
  canvasRef: React.RefObject<HTMLCanvasElement>,
  options: UseOCROptions = {}
) {
  const { enabled = true, checkInterval = 500 } = options;
  
  const [results, setResults] = useState<OCRResult[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const ocrReadyRef = useRef(false);
  const processingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const resultHistoryRef = useRef<Map<string, number>>(new Map());

  // Initialize OCR engine
  useEffect(() => {
    const init = async () => {
      try {
        await ocrEngine.initialize();
        ocrReadyRef.current = true;
      } catch (err) {
        setError('Failed to initialize OCR engine');
        console.error('[v0] OCR init error:', err);
      }
    };

    init();

    return () => {
      if (processingIntervalRef.current) {
        clearInterval(processingIntervalRef.current);
      }
      ocrEngine.terminate();
    };
  }, []);

  const processOCR = useCallback(async () => {
    if (!enabled || !ocrReadyRef.current || !canvasRef.current) {
      return;
    }

    try {
      setIsProcessing(true);

      const canvas = canvasRef.current;
      const result = await ocrEngine.recognizeText(canvas);

      if (result) {
        // Deduplicate and add to history
        const key = result.text.toLowerCase();
        if (!resultHistoryRef.current.has(key) || 
            Date.now() - (resultHistoryRef.current.get(key) || 0) > 3000) {
          resultHistoryRef.current.set(key, Date.now());
          setResults(prev => [result, ...prev].slice(0, 10));
        }
      }

      setError(null);
    } catch (err) {
      setError('OCR error: ' + String(err));
      console.error('[v0] OCR error:', err);
    } finally {
      setIsProcessing(false);
    }
  }, [enabled, canvasRef]);

  // Set up OCR loop
  useEffect(() => {
    if (enabled && ocrReadyRef.current) {
      if (processingIntervalRef.current) {
        clearInterval(processingIntervalRef.current);
      }

      processingIntervalRef.current = setInterval(processOCR, checkInterval);

      return () => {
        if (processingIntervalRef.current) {
          clearInterval(processingIntervalRef.current);
        }
      };
    }
  }, [enabled, checkInterval, processOCR]);

  return {
    results,
    isProcessing,
    error,
    isReady: ocrReadyRef.current,
  };
}
