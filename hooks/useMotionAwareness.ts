'use client';

import { useCallback, useState, useRef } from 'react';

export interface MotionState {
  velocityX: number;
  velocityY: number;
  acceleration: number;
  direction: 'up' | 'down' | 'left' | 'right' | 'stationary';
  isMoving: boolean;
  movementHistory: Array<{ x: number; y: number; timestamp: number }>;
}

export function useMotionAwareness() {
  const [motion, setMotion] = useState<MotionState>({
    velocityX: 0,
    velocityY: 0,
    acceleration: 0,
    direction: 'stationary',
    isMoving: false,
    movementHistory: [],
  });

  const lastPositionRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const velocityHistoryRef = useRef<number[]>([]);

  const updateMotion = useCallback((x: number, y: number) => {
    const now = Date.now();
    
    if (!lastPositionRef.current) {
      lastPositionRef.current = { x, y, time: now };
      return;
    }

    const dx = x - lastPositionRef.current.x;
    const dy = y - lastPositionRef.current.y;
    const dt = (now - lastPositionRef.current.time) / 1000;

    const vx = dx / dt;
    const vy = dy / dt;
    const speed = Math.sqrt(vx * vx + vy * vy);

    velocityHistoryRef.current.push(speed);
    if (velocityHistoryRef.current.length > 5) {
      velocityHistoryRef.current.shift();
    }

    const avgVelocity = velocityHistoryRef.current.reduce((a, b) => a + b, 0) / velocityHistoryRef.current.length;
    const acceleration = speed - avgVelocity;

    let direction: 'up' | 'down' | 'left' | 'right' | 'stationary' = 'stationary';
    if (Math.abs(vx) > Math.abs(vy)) {
      direction = vx > 0 ? 'right' : 'left';
    } else if (Math.abs(vy) > 0) {
      direction = vy > 0 ? 'down' : 'up';
    }

    const isMoving = speed > 5;

    setMotion(prev => ({
      velocityX: vx,
      velocityY: vy,
      acceleration,
      direction,
      isMoving,
      movementHistory: [
        ...prev.movementHistory,
        { x, y, timestamp: now }
      ].slice(-20),
    }));

    lastPositionRef.current = { x, y, time: now };
  }, []);

  const reset = useCallback(() => {
    lastPositionRef.current = null;
    velocityHistoryRef.current = [];
    setMotion({
      velocityX: 0,
      velocityY: 0,
      acceleration: 0,
      direction: 'stationary',
      isMoving: false,
      movementHistory: [],
    });
  }, []);

  return {
    motion,
    updateMotion,
    reset,
  };
}
