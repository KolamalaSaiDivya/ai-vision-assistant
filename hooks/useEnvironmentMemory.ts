'use client';

import { useCallback, useState, useRef } from 'react';

export interface EnvironmentMemory {
  detectedObjects: Map<string, number>; // object type -> count
  textSeen: string[];
  timeInScene: number;
  sceneType: string;
}

export function useEnvironmentMemory() {
  const [memory, setMemory] = useState<EnvironmentMemory>({
    detectedObjects: new Map(),
    textSeen: [],
    timeInScene: 0,
    sceneType: 'unknown',
  });

  const startTimeRef = useRef<number>(Date.now());
  const memoryRef = useRef<EnvironmentMemory>(memory);

  const recordDetection = useCallback((objectClass: string) => {
    setMemory(prev => {
      const updated = { ...prev };
      const count = updated.detectedObjects.get(objectClass) || 0;
      updated.detectedObjects.set(objectClass, count + 1);
      return updated;
    });
  }, []);

  const recordText = useCallback((text: string) => {
    setMemory(prev => ({
      ...prev,
      textSeen: [...new Set([...prev.textSeen, text.toLowerCase()])].slice(-20),
    }));
  }, []);

  const inferSceneType = useCallback(() => {
    const objects = Array.from(memory.detectedObjects.entries());
    
    let sceneType = 'unknown';
    
    if (objects.some(([cls]) => cls.includes('person')) && objects.some(([cls]) => cls.includes('chair'))) {
      sceneType = 'office';
    } else if (objects.some(([cls]) => cls.includes('monitor')) || objects.some(([cls]) => cls.includes('laptop'))) {
      sceneType = 'workspace';
    } else if (objects.some(([cls]) => cls.includes('car')) || objects.some(([cls]) => cls.includes('traffic'))) {
      sceneType = 'street';
    } else if (objects.some(([cls]) => cls.includes('bottle')) || objects.some(([cls]) => cls.includes('cup'))) {
      sceneType = 'indoors';
    } else if (objects.some(([cls]) => cls.includes('tree')) || objects.some(([cls]) => cls.includes('plant'))) {
      sceneType = 'outdoor';
    }

    setMemory(prev => ({
      ...prev,
      sceneType,
    }));

    return sceneType;
  }, [memory.detectedObjects]);

  const getTimeInScene = useCallback(() => {
    const elapsed = Date.now() - startTimeRef.current;
    setMemory(prev => ({
      ...prev,
      timeInScene: elapsed,
    }));
    return elapsed;
  }, []);

  const reset = useCallback(() => {
    startTimeRef.current = Date.now();
    setMemory({
      detectedObjects: new Map(),
      textSeen: [],
      timeInScene: 0,
      sceneType: 'unknown',
    });
  }, []);

  const getSceneDescription = useCallback(() => {
    const objects = Array.from(memory.detectedObjects.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([cls, count]) => `${count} ${cls}`)
      .join(', ');

    return `Scene: ${memory.sceneType}, Objects: ${objects || 'none'}`;
  }, [memory]);

  return {
    memory,
    recordDetection,
    recordText,
    inferSceneType,
    getTimeInScene,
    reset,
    getSceneDescription,
  };
}
