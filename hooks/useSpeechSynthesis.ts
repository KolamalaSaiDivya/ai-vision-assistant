'use client';

import { useEffect, useState, useRef, useCallback } from 'react';

interface NarrationItem {
  id: string;
  text: string;
  priority: 'low' | 'medium' | 'high';
  timestamp: number;
  spoken: boolean;
}

interface UseSpeechSynthesisOptions {
  enabled?: boolean;
  rate?: number;
  pitch?: number;
  volume?: number;
}

export function useSpeechSynthesis(options: UseSpeechSynthesisOptions = {}) {
  const { enabled = true, rate = 1, pitch = 1, volume = 1 } = options;
  
  const [queue, setQueue] = useState<NarrationItem[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentUtterance, setCurrentUtterance] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  const queueRef = useRef<NarrationItem[]>([]);
  const spokenRef = useRef<Set<string>>(new Set());

  const speak = useCallback((text: string, priority: 'low' | 'medium' | 'high' = 'medium') => {
    if (!enabled || !synth) {
      return;
    }

    // Check for duplicates in spoken history
    const textHash = text.toLowerCase();
    if (spokenRef.current.has(textHash)) {
      return; // Already spoken recently
    }

    // Create new item
    const item: NarrationItem = {
      id: `${Date.now()}-${Math.random()}`,
      text,
      priority,
      timestamp: Date.now(),
      spoken: false,
    };

    // Add to queue
    setQueue(prev => {
      const updated = [...prev, item];
      // Sort by priority
      return updated.sort((a, b) => {
        const priorityMap = { low: 0, medium: 1, high: 2 };
        return priorityMap[b.priority] - priorityMap[a.priority];
      });
    });
  }, [enabled, synth]);

  const cancel = useCallback(() => {
    if (synth) {
      synth.cancel();
      setIsSpeaking(false);
      setCurrentUtterance(null);
    }
  }, [synth]);

  const clearQueue = useCallback(() => {
    cancel();
    setQueue([]);
    queueRef.current = [];
  }, [cancel]);

  // Process queue
  useEffect(() => {
    if (!enabled || !synth || isSpeaking || queue.length === 0) {
      return;
    }

    const nextItem = queue[0];
    
    // Create utterance
    const utterance = new SpeechSynthesisUtterance(nextItem.text);
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.volume = volume;

    utterance.onstart = () => {
      setIsSpeaking(true);
      setCurrentUtterance(nextItem.text);
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      setCurrentUtterance(null);

      // Mark as spoken
      spokenRef.current.add(nextItem.text.toLowerCase());

      // Remove from queue
      setQueue(prev => prev.slice(1));
    };

    utterance.onerror = (event) => {
      setError(`Speech error: ${event.error}`);
      setIsSpeaking(false);
      setCurrentUtterance(null);
      setQueue(prev => prev.slice(1));
    };

    utteranceRef.current = utterance;
    synth.speak(utterance);
  }, [enabled, synth, isSpeaking, queue, rate, pitch, volume]);

  return {
    speak,
    cancel,
    clearQueue,
    queue,
    isSpeaking,
    currentUtterance,
    error,
    isReady: !!synth,
  };
}
