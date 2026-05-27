'use client';

import { useCallback, useState } from 'react';

export interface NavigationPoint {
  x: number;
  y: number;
  label: string;
}

export interface GuidanceState {
  currentTarget: NavigationPoint | null;
  distance: number;
  direction: 'left' | 'right' | 'forward' | 'back';
  isOnPath: boolean;
}

export function useNavigationGuidance() {
  const [guidance, setGuidance] = useState<GuidanceState>({
    currentTarget: null,
    distance: 0,
    direction: 'forward',
    isOnPath: true,
  });

  const setTarget = useCallback((point: NavigationPoint) => {
    setGuidance(prev => ({
      ...prev,
      currentTarget: point,
    }));
  }, []);

  const updatePosition = useCallback((currentPos: [number, number]) => {
    setGuidance(prev => {
      if (!prev.currentTarget) return prev;

      const dx = prev.currentTarget.x - currentPos[0];
      const dy = prev.currentTarget.y - currentPos[1];
      const distance = Math.sqrt(dx * dx + dy * dy);

      let direction: 'left' | 'right' | 'forward' | 'back' = 'forward';
      if (Math.abs(dx) > Math.abs(dy)) {
        direction = dx > 0 ? 'right' : 'left';
      } else {
        direction = dy > 0 ? 'forward' : 'back';
      }

      return {
        ...prev,
        distance,
        direction,
        isOnPath: distance < 50,
      };
    });
  }, []);

  const clearTarget = useCallback(() => {
    setGuidance(prev => ({
      ...prev,
      currentTarget: null,
    }));
  }, []);

  return {
    guidance,
    setTarget,
    updatePosition,
    clearTarget,
  };
}
