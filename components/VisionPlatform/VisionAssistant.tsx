'use client';

import React, { useRef, useState, useEffect } from 'react';
import { VideoStream } from './VideoStream';
import { DetectionOverlay } from './DetectionOverlay';
import { HUD } from './HUD';
import { InfoPanel } from './InfoPanel';
import { StatusBanner } from './StatusBanner';
import { ControlPanel } from './ControlPanel';
import { NavigationHUD } from './NavigationHUD';

import { useObjectDetection } from '@/hooks/useObjectDetection';
import { useOCR } from '@/hooks/useOCR';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';
import { useValidationMetrics } from '@/hooks/useValidationMetrics';
import { useBatteryOptimization } from '@/hooks/useBatteryOptimization';
import { useLowLightAwareness } from '@/hooks/useLowLightAwareness';
import { useAssistantNarration } from '@/hooks/useAssistantNarration';
import { useNavigationGuidance } from '@/hooks/useNavigationGuidance';
import { useAttentionEngine } from '@/hooks/useAttentionEngine';
import { useEnvironmentMemory } from '@/hooks/useEnvironmentMemory';
import { useMotionAwareness } from '@/hooks/useMotionAwareness';

interface VisionAssistantProps {
  className?: string;
}

export const VisionAssistant: React.FC<VisionAssistantProps> = ({ className = '' }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // State management
  const [isRunning, setIsRunning] = useState(true);
  const [ocrEnabled, setOCREnabled] = useState(true);
  const [narrationEnabled, setNarrationEnabled] = useState(true);
  const [fps, setFps] = useState(15);
  const [containerSize, setContainerSize] = useState({ width: 640, height: 480 });
  const [statusMessage, setStatusMessage] = useState('');
  const [statusType, setStatusType] = useState<'info' | 'warning' | 'error' | 'success'>('info');
  const [showStatus, setShowStatus] = useState(false);

  // Initialize hooks
  const detectionHook = useObjectDetection(videoRef, canvasRef, { enabled: isRunning, frameRate: fps });
  const ocrHook = useOCR(canvasRef, { enabled: ocrEnabled && isRunning });
  const speechHook = useSpeechSynthesis({ enabled: narrationEnabled });
  const metricsHook = useValidationMetrics();
  const batteryHook = useBatteryOptimization();
  const lightHook = useLowLightAwareness(canvasRef);
  const narrationHook = useAssistantNarration();
  const navigationHook = useNavigationGuidance();
  const attentionHook = useAttentionEngine();
  const memoryHook = useEnvironmentMemory();
  const motionHook = useMotionAwareness();

  // Update metrics when detection changes
  useEffect(() => {
    const avgConfidence = detectionHook.detections.length > 0
      ? detectionHook.detections.reduce((sum, d) => sum + d.confidence, 0) / detectionHook.detections.length
      : 0;

    const ocrConfidence = ocrHook.results.length > 0
      ? ocrHook.results.reduce((sum, r) => sum + r.confidence, 0) / ocrHook.results.length
      : 0;

    const health = metricsHook.calculateHealthScore(
      avgConfidence * 100,
      ocrConfidence * 100,
      100
    );

    metricsHook.updateMetrics({
      detectionAccuracy: avgConfidence * 100,
      ocrConfidence: ocrConfidence * 100,
      overallHealth: health,
    });
  }, [detectionHook.detections, ocrHook.results]);

  // Update attention based on detections
  useEffect(() => {
    attentionHook.updateAttention(detectionHook.detections);
  }, [detectionHook.detections]);

  // Narrate detections
  useEffect(() => {
    if (narrationEnabled && detectionHook.detections.length > 0) {
      narrationHook.addDetectionNarration(detectionHook.detections);
    }
  }, [detectionHook.detections, narrationEnabled]);

  // Narrate OCR results
  useEffect(() => {
    if (narrationEnabled && ocrHook.results.length > 0) {
      narrationHook.addOCRNarration(ocrHook.results);
    }
  }, [ocrHook.results, narrationEnabled]);

  // Speak queued narrations
  useEffect(() => {
    const nextUnspoken = narrationHook.events.find(e => !e.spoken);
    if (nextUnspoken && narrationEnabled && !speechHook.isSpeaking) {
      speechHook.speak(nextUnspoken.text, nextUnspoken.priority);
      narrationHook.markAsSpoken(nextUnspoken.id);
    }
  }, [narrationHook.events, narrationEnabled, speechHook.isSpeaking]);

  // Record detections in memory
  useEffect(() => {
    for (const detection of detectionHook.detections) {
      memoryHook.recordDetection(detection.class);
    }
  }, [detectionHook.detections]);

  // Record OCR in memory
  useEffect(() => {
    for (const ocr of ocrHook.results) {
      memoryHook.recordText(ocr.text);
    }
  }, [ocrHook.results]);

  // Handle errors
  useEffect(() => {
    if (detectionHook.error) {
      setStatusMessage(`Detection: ${detectionHook.error}`);
      setStatusType('error');
      setShowStatus(true);
    }
  }, [detectionHook.error]);

  useEffect(() => {
    if (ocrHook.error) {
      setStatusMessage(`OCR: ${ocrHook.error}`);
      setStatusType('error');
      setShowStatus(true);
    }
  }, [ocrHook.error]);

  // Handle container resize
  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setContainerSize({
          width: rect.width,
          height: rect.height,
        });
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleStreamReady = () => {
    setStatusMessage('Camera initialized and ready');
    setStatusType('success');
    setShowStatus(true);
    setTimeout(() => setShowStatus(false), 3000);
  };

  const handleStreamError = (error: Error) => {
    setStatusMessage(`Camera error: ${error.message}`);
    setStatusType('error');
    setShowStatus(true);
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-screen bg-black overflow-hidden ${className}`}
    >
      {/* Video stream */}
      <VideoStream
        ref={videoRef}
        onStreamReady={handleStreamReady}
        onError={handleStreamError}
        className="w-full h-full"
      />

      {/* Hidden canvas for processing */}
      <canvas
        ref={canvasRef}
        width={containerSize.width}
        height={containerSize.height}
        className="hidden"
      />

      {/* Detection overlay */}
      {detectionHook.detections.length > 0 && (
        <DetectionOverlay
          detections={detectionHook.detections}
          focusedObjectId={attentionHook.attention.focusedObjectId}
          width={containerSize.width}
          height={containerSize.height}
        />
      )}

      {/* HUD */}
      <HUD
        fps={detectionHook.fps}
        detectionCount={detectionHook.detections.length}
        ocrActive={ocrEnabled}
        ocrResultCount={ocrHook.results.length}
        systemHealth={metricsHook.metrics.overallHealth}
      />

      {/* Navigation HUD (optional) */}
      {navigationHook.guidance.currentTarget && (
        <NavigationHUD
          targetLabel={navigationHook.guidance.currentTarget.label}
          distance={navigationHook.guidance.distance}
          direction={navigationHook.guidance.direction}
          isOnPath={navigationHook.guidance.isOnPath}
        />
      )}

      {/* Info Panel */}
      <InfoPanel
        ocrResults={ocrHook.results.map(r => ({
          text: r.text,
          confidence: r.confidence,
          timestamp: r.timestamp,
        }))}
        narrationEvents={narrationHook.events.map(e => ({
          id: e.id,
          text: e.text,
          timestamp: e.timestamp,
          type: e.type,
        }))}
      />

      {/* Control Panel */}
      <ControlPanel
        isRunning={isRunning}
        onToggleRunning={() => setIsRunning(!isRunning)}
        fps={fps}
        onFpsChange={setFps}
        ocrEnabled={ocrEnabled}
        onToggleOCR={() => setOCREnabled(!ocrEnabled)}
        narrationEnabled={narrationEnabled}
        onToggleNarration={() => setNarrationEnabled(!narrationEnabled)}
      />

      {/* Status Banner */}
      <StatusBanner
        message={statusMessage}
        type={statusType}
        visible={showStatus}
      />
    </div>
  );
};
