'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { DetectedObject } from '@/lib/services/detectionEngine';
import { OCRResult } from '@/lib/services/ocrEngine';

export interface NarrationEvent {
  id: string;
  text: string;
  type: 'detection' | 'ocr' | 'navigation' | 'alert';
  timestamp: number;
  priority: 'low' | 'medium' | 'high';
  spoken: boolean;
}

export function useAssistantNarration() {
  const [events, setEvents] = useState<NarrationEvent[]>([]);
  const [currentNarration, setCurrentNarration] = useState<string | null>(null);
  const [isNarrating, setIsNarrating] = useState(false);
  
  const processedDetectionsRef = useRef<Set<string>>(new Set());
  const processedOCRRef = useRef<Set<string>>(new Set());
  const cooldownRef = useRef<Map<string, number>>(new Map());

  const COOLDOWN_DURATION = 5000; // ms

  const addDetectionNarration = useCallback((objects: DetectedObject[]) => {
    const now = Date.now();
    const newEvents: NarrationEvent[] = [];

    for (const obj of objects.slice(0, 3)) { // Only narrate top 3
      const key = `${obj.class}-${obj.id}`;
      
      // Check cooldown
      const lastSpoken = cooldownRef.current.get(key);
      if (lastSpoken && now - lastSpoken < COOLDOWN_DURATION) {
        continue;
      }

      // Generate contextual narration
      let text = '';
      
      if (obj.age < 5) {
        // New object detected
        text = `${obj.class} detected`;
        if (obj.position !== 'center') {
          text += ` on the ${obj.position}`;
        }
      } else if (obj.isMoving) {
        // Moving object
        const direction = obj.velocity?.x! > 2 ? 'right' : obj.velocity?.x! < -2 ? 'left' : 'straight';
        text = `${obj.class} moving ${direction}`;
      } else {
        // Stationary object
        text = `${obj.class} in view`;
      }

      if (!processedDetectionsRef.current.has(key)) {
        processedDetectionsRef.current.add(key);
        cooldownRef.current.set(key, now);

        newEvents.push({
          id: `det-${key}-${now}`,
          text,
          type: 'detection',
          timestamp: now,
          priority: obj.position === 'center' ? 'high' : 'medium',
          spoken: false,
        });
      }
    }

    if (newEvents.length > 0) {
      setEvents(prev => [...newEvents, ...prev].slice(0, 20));
    }
  }, []);

  const addOCRNarration = useCallback((results: OCRResult[]) => {
    const now = Date.now();
    const newEvents: NarrationEvent[] = [];

    for (const result of results.slice(0, 2)) {
      const key = `ocr-${result.text.substring(0, 20)}`;
      
      if (!processedOCRRef.current.has(key) && result.text.length > 5) {
        processedOCRRef.current.add(key);
        
        newEvents.push({
          id: `ocr-${key}-${now}`,
          text: `Text detected: "${result.text.substring(0, 50)}${result.text.length > 50 ? '...' : ''}"`,
          type: 'ocr',
          timestamp: now,
          priority: result.confidence > 0.8 ? 'high' : 'medium',
          spoken: false,
        });
      }
    }

    if (newEvents.length > 0) {
      setEvents(prev => [...newEvents, ...prev].slice(0, 20));
    }
  }, []);

  const addNavigationNarration = useCallback((text: string) => {
    const now = Date.now();
    setEvents(prev => [{
      id: `nav-${now}`,
      text,
      type: 'navigation',
      timestamp: now,
      priority: 'high',
      spoken: false,
    }, ...prev].slice(0, 20));
  }, []);

  const addAlert = useCallback((text: string, priority: 'low' | 'medium' | 'high' = 'high') => {
    const now = Date.now();
    setEvents(prev => [{
      id: `alert-${now}`,
      text,
      type: 'alert',
      timestamp: now,
      priority,
      spoken: false,
    }, ...prev].slice(0, 20));
  }, []);

  const markAsSpoken = useCallback((eventId: string) => {
    setEvents(prev => 
      prev.map(e => e.id === eventId ? { ...e, spoken: true } : e)
    );
  }, []);

  const clearEvents = useCallback(() => {
    setEvents([]);
    processedDetectionsRef.current.clear();
    processedOCRRef.current.clear();
    cooldownRef.current.clear();
  }, []);

  return {
    events,
    currentNarration,
    isNarrating,
    addDetectionNarration,
    addOCRNarration,
    addNavigationNarration,
    addAlert,
    markAsSpoken,
    clearEvents,
  };
}
