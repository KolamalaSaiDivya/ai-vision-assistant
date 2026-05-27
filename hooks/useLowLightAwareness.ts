'use client';

import { useEffect, useState, useCallback } from 'react';

export interface LowLightState {
  brightness: number;
  isLowLight: boolean;
  enhancementLevel: number;
  contrast: number;
}

export function useLowLightAwareness(canvasRef: React.RefObject<HTMLCanvasElement>) {
  const [lightState, setLightState] = useState<LowLightState>({
    brightness: 100,
    isLowLight: false,
    enhancementLevel: 0,
    contrast: 1,
  });

  const analyzeBrightness = useCallback(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    let totalBrightness = 0;
    for (let i = 0; i < data.length; i += 4) {
      const gray = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
      totalBrightness += gray;
    }

    const brightness = (totalBrightness / (data.length / 4)) / 255 * 100;
    const isLowLight = brightness < 40;

    let enhancementLevel = 0;
    if (isLowLight) {
      enhancementLevel = Math.min(50, (40 - brightness) * 2);
    }

    setLightState({
      brightness,
      isLowLight,
      enhancementLevel,
      contrast: isLowLight ? 1.3 : 1,
    });
  }, [canvasRef]);

  const applyLowLightEnhancement = useCallback((canvas: HTMLCanvasElement | OffscreenCanvas) => {
    const ctx = canvas instanceof OffscreenCanvas
      ? canvas.getContext('2d')!
      : (canvas as HTMLCanvasElement).getContext('2d')!;

    if (!ctx) return;

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    if (lightState.enhancementLevel === 0) {
      return imageData;
    }

    // Apply contrast and brightness enhancement
    const enhanceFactor = 1 + (lightState.enhancementLevel / 100);
    const contrastFactor = lightState.contrast;

    for (let i = 0; i < data.length; i += 4) {
      // Enhance brightness
      data[i] = Math.min(255, data[i] * enhanceFactor);
      data[i + 1] = Math.min(255, data[i + 1] * enhanceFactor);
      data[i + 2] = Math.min(255, data[i + 2] * enhanceFactor);

      // Enhance contrast
      const r = data[i] / 255;
      const g = data[i + 1] / 255;
      const b = data[i + 2] / 255;

      data[i] = ((r - 0.5) * contrastFactor + 0.5) * 255;
      data[i + 1] = ((g - 0.5) * contrastFactor + 0.5) * 255;
      data[i + 2] = ((b - 0.5) * contrastFactor + 0.5) * 255;
    }

    return imageData;
  }, [lightState]);

  useEffect(() => {
    const interval = setInterval(() => {
      analyzeBrightness();
    }, 1000);

    return () => clearInterval(interval);
  }, [analyzeBrightness]);

  return {
    lightState,
    analyzeBrightness,
    applyLowLightEnhancement,
  };
}
