'use client';

import { useEffect, useState, useCallback } from 'react';

export interface ValidationMetrics {
  detectionAccuracy: number;
  ocrConfidence: number;
  trackingStability: number;
  overallHealth: number;
  timestamp: number;
}

export function useValidationMetrics() {
  const [metrics, setMetrics] = useState<ValidationMetrics>({
    detectionAccuracy: 0,
    ocrConfidence: 0,
    trackingStability: 100,
    overallHealth: 0,
    timestamp: Date.now(),
  });

  const updateMetrics = useCallback((updates: Partial<ValidationMetrics>) => {
    setMetrics(prev => ({
      ...prev,
      ...updates,
      timestamp: Date.now(),
    }));
  }, []);

  const calculateHealthScore = useCallback((
    detectionAccuracy: number,
    ocrConfidence: number,
    trackingStability: number
  ) => {
    // Weighted average
    const weights = { detection: 0.4, ocr: 0.3, tracking: 0.3 };
    const health = (
      detectionAccuracy * weights.detection +
      ocrConfidence * weights.ocr +
      trackingStability * weights.tracking
    );
    return Math.min(100, Math.max(0, health));
  }, []);

  return {
    metrics,
    updateMetrics,
    calculateHealthScore,
  };
}
