'use client';

import { useCallback, useState, useRef } from 'react';
import { DetectedObject } from '@/lib/services/detectionEngine';

export interface AttentionState {
  focusedObjectId: string | null;
  attentionScore: number;
  prioritizedObjects: DetectedObject[];
}

export function useAttentionEngine() {
  const [attention, setAttention] = useState<AttentionState>({
    focusedObjectId: null,
    attentionScore: 0,
    prioritizedObjects: [],
  });

  const focusHistoryRef = useRef<Map<string, number>>(new Map());

  const updateAttention = useCallback((objects: DetectedObject[]) => {
    if (objects.length === 0) {
      setAttention({
        focusedObjectId: null,
        attentionScore: 0,
        prioritizedObjects: [],
      });
      return;
    }

    // Score objects by various factors
    const scoredObjects = objects.map(obj => {
      let score = obj.confidence * 100;

      // Boost center objects
      if (obj.position === 'center') score += 20;

      // Boost moving objects
      if (obj.isMoving) score += 10;

      // Boost frequently seen objects
      const focusCount = focusHistoryRef.current.get(obj.id) || 0;
      score += focusCount * 2;

      return { obj, score };
    }).sort((a, b) => b.score - a.score);

    // Update focus history
    const topObject = scoredObjects[0];
    if (topObject) {
      focusHistoryRef.current.set(topObject.obj.id, (focusHistoryRef.current.get(topObject.obj.id) || 0) + 1);
    }

    setAttention({
      focusedObjectId: topObject.obj.id,
      attentionScore: topObject.score,
      prioritizedObjects: scoredObjects.slice(0, 5).map(item => item.obj),
    });
  }, []);

  const focus = useCallback((objectId: string) => {
    setAttention(prev => ({
      ...prev,
      focusedObjectId: objectId,
    }));
  }, []);

  const clearFocus = useCallback(() => {
    setAttention(prev => ({
      ...prev,
      focusedObjectId: null,
    }));
  }, []);

  return {
    attention,
    updateAttention,
    focus,
    clearFocus,
  };
}
