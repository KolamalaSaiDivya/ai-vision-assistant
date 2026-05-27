'use client';

import { useEffect, useState, useCallback } from 'react';

export interface BatteryStatus {
  level: number;
  charging: boolean;
  chargingTime: number;
  dischargingTime: number;
}

export interface OptimizationSettings {
  frameRate: number;
  ocrInterval: number;
  qualityLevel: 'low' | 'medium' | 'high';
}

export function useBatteryOptimization() {
  const [batteryStatus, setBatteryStatus] = useState<BatteryStatus>({
    level: 100,
    charging: false,
    chargingTime: 0,
    dischargingTime: 0,
  });

  const [optimization, setOptimization] = useState<OptimizationSettings>({
    frameRate: 15,
    ocrInterval: 1000,
    qualityLevel: 'high',
  });

  // Update battery status
  useEffect(() => {
    const updateBattery = async () => {
      if ('getBattery' in navigator) {
        try {
          const battery = await (navigator as any).getBattery();
          
          const updateStatus = () => {
            setBatteryStatus({
              level: battery.level * 100,
              charging: battery.charging,
              chargingTime: battery.chargingTime,
              dischargingTime: battery.dischargingTime,
            });
          };

          updateStatus();
          battery.addEventListener('levelchange', updateStatus);
          battery.addEventListener('chargingchange', updateStatus);

          return () => {
            battery.removeEventListener('levelchange', updateStatus);
            battery.removeEventListener('chargingchange', updateStatus);
          };
        } catch (err) {
          console.log('[v0] Battery API not available');
        }
      }
    };

    updateBattery();
  }, []);

  // Adjust optimization based on battery
  useEffect(() => {
    if (batteryStatus.level > 50) {
      setOptimization({
        frameRate: 15,
        ocrInterval: 500,
        qualityLevel: 'high',
      });
    } else if (batteryStatus.level > 20) {
      setOptimization({
        frameRate: 10,
        ocrInterval: 1000,
        qualityLevel: 'medium',
      });
    } else {
      setOptimization({
        frameRate: 5,
        ocrInterval: 2000,
        qualityLevel: 'low',
      });
    }
  }, [batteryStatus.level]);

  const adjustFrameRate = useCallback((rate: number) => {
    setOptimization(prev => ({
      ...prev,
      frameRate: Math.min(30, Math.max(1, rate)),
    }));
  }, []);

  const adjustOCRInterval = useCallback((interval: number) => {
    setOptimization(prev => ({
      ...prev,
      ocrInterval: Math.min(5000, Math.max(100, interval)),
    }));
  }, []);

  const setQualityLevel = useCallback((level: 'low' | 'medium' | 'high') => {
    setOptimization(prev => ({
      ...prev,
      qualityLevel: level,
    }));
  }, []);

  return {
    batteryStatus,
    optimization,
    adjustFrameRate,
    adjustOCRInterval,
    setQualityLevel,
  };
}
