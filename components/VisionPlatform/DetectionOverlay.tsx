'use client';

import React, { useRef, useEffect } from 'react';
import { DetectedObject } from '@/lib/services/detectionEngine';

interface DetectionOverlayProps {
  detections: DetectedObject[];
  focusedObjectId?: string | null;
  width: number;
  height: number;
}

export const DetectionOverlay = React.forwardRef<HTMLCanvasElement, DetectionOverlayProps>(
  ({ detections, focusedObjectId, width, height }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Clear canvas
      ctx.clearRect(0, 0, width, height);

      // Draw detections
      for (const detection of detections) {
        const [x, y, w, h] = detection.bbox;
        const isFocused = detection.id === focusedObjectId;

        // Box style
        ctx.lineWidth = isFocused ? 3 : 2;
        ctx.strokeStyle = isFocused ? '#00ff00' : '#1f2937';
        ctx.globalAlpha = isFocused ? 1 : 0.7;

        // Draw rounded rectangle
        ctx.beginPath();
        const radius = 4;
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + w - radius, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
        ctx.lineTo(x + w, y + h - radius);
        ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
        ctx.lineTo(x + radius, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
        ctx.stroke();

        // Label background
        ctx.fillStyle = isFocused ? '#00ff00' : '#1f2937';
        ctx.globalAlpha = 1;
        const labelText = `${detection.class} ${(detection.confidence * 100).toFixed(0)}%`;
        const textMetrics = ctx.measureText(labelText);
        const labelHeight = 20;
        const labelWidth = textMetrics.width + 8;

        ctx.fillRect(x, y - labelHeight - 4, labelWidth, labelHeight);

        // Label text
        ctx.fillStyle = isFocused ? '#000000' : '#ffffff';
        ctx.font = '12px monospace';
        ctx.textBaseline = 'top';
        ctx.fillText(labelText, x + 4, y - labelHeight);

        // Velocity indicator
        if (detection.isMoving && detection.velocity) {
          ctx.strokeStyle = '#ff6b6b';
          ctx.lineWidth = 2;
          ctx.globalAlpha = 0.8;
          ctx.beginPath();
          const centerX = x + w / 2;
          const centerY = y + h / 2;
          const velocityScale = 0.5;
          ctx.moveTo(centerX, centerY);
          ctx.lineTo(
            centerX + detection.velocity.x * velocityScale,
            centerY + detection.velocity.y * velocityScale
          );
          ctx.stroke();
        }
      }

      ctx.globalAlpha = 1;
    }, [detections, focusedObjectId, width, height]);

    return (
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="absolute inset-0 pointer-events-none"
      />
    );
  }
);

DetectionOverlay.displayName = 'DetectionOverlay';
