# AI Perception Platform - Production-Grade Spatial Intelligence System

A complete, enterprise-ready B2B AI perception platform with real-time object detection, optical character recognition (OCR), temporal tracking, and assistive narration. Built with Next.js, YOLO, and Tesseract for production deployments.

## Overview

This is a **complete, production-grade** implementation of a real-time spatial intelligence system that combines:

- **Real-time Object Detection** using YOLOv8n with ONNX Runtime Web
- **Optical Character Recognition (OCR)** using Tesseract.js with preprocessing pipeline
- **Temporal Tracking** with persistent object IDs and movement estimation
- **Low-light Enhancement** with adaptive contrast and brightness adjustment
- **Battery Optimization** with adaptive frame rate and quality adjustment
- **Speech Synthesis Narration** with priority queuing and deduplication
- **Enterprise-grade UI** with cinematic overlays and responsive interactions

## Architecture

### Core Systems

#### 1. **Detection Engine** (`lib/services/detectionEngine.ts`)
- YOLOv8n model loaded from HuggingFace CDN via ONNX Runtime
- Real preprocessing with canvas resizing and normalization
- NMS (Non-Maximum Suppression) with IoU thresholding
- **Temporal tracking** with:
  - Persistent object IDs (UUID)
  - Confidence history (5-frame rolling window)
  - Label hysteresis to prevent class switching
  - Velocity estimation and motion detection
  - Object age tracking and timeout management

#### 2. **OCR Engine** (`lib/services/ocrEngine.ts`)
- Tesseract.js with full preprocessing pipeline:
  - Text region detection via edge detection
  - Crop extraction with adaptive padding
  - Image upscaling for small regions
  - Adaptive thresholding for binarization
  - Confidence filtering (>0.6 threshold)
  - Temporal stabilization with deduplication
  - Levenshtein distance for text similarity

#### 3. **Tracking System**
- Hungarian algorithm-like distance matching
- Max tracking distance: 100 pixels
- Object timeout: 3 seconds
- Confidence smoothing with exponential moving average
- Velocity calculation for movement estimation

### Hooks (11 Custom Hooks)

1. **`useObjectDetection`** - Detection loop management and frame processing
2. **`useOCR`** - Text recognition with preprocessing
3. **`useSpeechSynthesis`** - Voice narration with priority queue
4. **`useValidationMetrics`** - System health scoring
5. **`useBatteryOptimization`** - Adaptive quality based on battery level
6. **`useLowLightAwareness`** - Brightness analysis and enhancement
7. **`useAssistantNarration`** - Narration event generation with cooldowns
8. **`useNavigationGuidance`** - Target-based navigation assistance
9. **`useAttentionEngine`** - Object prioritization and focus scoring
10. **`useEnvironmentMemory`** - Scene understanding and temporal memory
11. **`useMotionAwareness`** - Movement tracking and velocity estimation

### Components (8 UI Components)

1. **`VisionAssistant`** - Main orchestrator component
2. **`VideoStream`** - Camera input with fallback handling
3. **`DetectionOverlay`** - Real-time detection visualization
4. **`HUD`** - Status indicators (FPS, detections, health)
5. **`InfoPanel`** - Scrollable logs for text and events
6. **`ControlPanel`** - Interactive controls (play/pause, toggles, FPS slider)
7. **`StatusBanner`** - Toast-style status messages
8. **`NavigationHUD`** - Target-based navigation indicators

## Key Features

### Real-Time Detection
- ✅ **Accurate YOLO inference** with proper tensor preprocessing
- ✅ **Temporal stability** with hysteresis and confidence smoothing
- ✅ **Movement tracking** with velocity and direction estimation
- ✅ **Hallucination suppression** via NMS and confidence filtering

### Advanced OCR
- ✅ **Intelligent preprocessing** with edge detection and thresholding
- ✅ **Region extraction** for accurate text recognition
- ✅ **Text stabilization** with deduplication and cooldowns
- ✅ **Confidence filtering** to avoid gibberish output

### Assistive Features
- ✅ **Contextual narration** with spatial awareness
- ✅ **Priority-based voice queue** with deduplication
- ✅ **Scene understanding** with object frequency tracking
- ✅ **Navigation guidance** with direction indicators

### Performance & UX
- ✅ **Adaptive frame rate** (1-30 FPS) based on battery
- ✅ **Quality levels** (low/medium/high) with battery optimization
- ✅ **Cinematic UI** inspired by Vision Pro
- ✅ **Real-time health scoring** with visual feedback

## Setup & Installation

### 1. Clone or Download Project
```bash
git clone <repository-url>
cd ai-perception-platform
```

### 2. Install Dependencies
```bash
pnpm install
```

The project requires:
- `onnxruntime-web` - For YOLO inference
- `tesseract.js` - For OCR
- `uuid` - For tracking IDs
- All other deps listed in `package.json`

### 3. Run Development Server
```bash
pnpm dev
```

Navigate to `http://localhost:3000` in your browser.

### 4. Allow Camera Access
The app requires camera permissions. Grant access when prompted.

## Configuration

### Detection Parameters
Edit `lib/services/detectionEngine.ts`:
```typescript
const CONFIDENCE_THRESHOLD = 0.4;        // Detection confidence minimum
const IOU_THRESHOLD = 0.5;               // NMS IoU threshold
const LABEL_HYSTERESIS = 0.3;           // Class switching threshold
const MAX_TRACKING_DISTANCE = 100;      // Pixel distance for matching
const OBJECT_TIMEOUT = 3000;            // Milliseconds before cleanup
```

### OCR Parameters
Edit `lib/services/ocrEngine.ts`:
```typescript
const MIN_CONFIDENCE = 0.6;             // OCR confidence threshold
const OCR_COOLDOWN = 1000;              // Ms between OCR runs
const TEXT_DEDUPLICATE_THRESHOLD = 0.95; // Text similarity for dedup
```

### Performance
Edit `VisionAssistant.tsx`:
```typescript
const [fps, setFps] = useState(15);      // Default frame rate
const [ocrEnabled, setOCREnabled] = useState(true);
const [narrationEnabled, setNarrationEnabled] = useState(true);
```

## API & Usage

### Detection Hook
```typescript
const { detections, isProcessing, fps, error, isReady } = useObjectDetection(
  videoRef, 
  canvasRef, 
  { enabled: true, frameRate: 15 }
);

// Access detections:
detections.forEach(obj => {
  console.log(`${obj.class}: ${obj.confidence.toFixed(2)} @ ${obj.position}`);
  if (obj.isMoving) console.log(`Velocity: (${obj.velocity.x}, ${obj.velocity.y})`);
});
```

### OCR Hook
```typescript
const { results, isProcessing, error, isReady } = useOCR(
  canvasRef,
  { enabled: true, checkInterval: 500 }
);

// Access results:
results.forEach(result => {
  console.log(`Text: "${result.text}" (${(result.confidence * 100).toFixed(0)}%)`);
});
```

### Speech Synthesis
```typescript
const { speak, isSpeaking, queue } = useSpeechSynthesis({ 
  enabled: true,
  rate: 1,
  pitch: 1,
  volume: 1
});

// Narrate something:
speak("Person detected approaching from the left", "high");
```

### Attention Engine
```typescript
const { attention, updateAttention, focus } = useAttentionEngine();
updateAttention(detections);
console.log(`Focused on: ${attention.focusedObjectId}`);
console.log(`Priority objects:`, attention.prioritizedObjects);
```

## Deployment

### Build for Production
```bash
pnpm build
pnpm start
```

### Vercel Deployment
```bash
vercel deploy
```

### Environment Variables
No required environment variables. The model is loaded from HuggingFace CDN.

## Model Information

### YOLO Model
- **Model**: YOLOv8n (nano variant)
- **Format**: ONNX
- **Source**: HuggingFace Community Models
- **Inference Framework**: ONNX Runtime Web (WASM backend)
- **Input**: 640×640 RGB images
- **Output**: 8400 detections with 84-value outputs (4 bbox + 80 classes)
- **Classes**: 80 COCO dataset classes

### OCR Engine
- **Engine**: Tesseract.js
- **Language**: English (eng)
- **Preprocessing**: Custom pipeline with thresholding and upscaling
- **Confidence Threshold**: 0.6 (60%)

## Browser Requirements

- Modern browser with WebGL support (for canvas processing)
- WASM support (for ONNX Runtime)
- Camera access permission
- ~200MB free memory for models and inference

## Performance Metrics

Typical performance on modern hardware:
- **Detection FPS**: 10-20 FPS (depends on frame rate setting)
- **Detection Latency**: 50-150ms per frame
- **OCR Latency**: 200-500ms per frame
- **Memory Usage**: 150-250MB
- **CPU Usage**: 20-40% (single core utilization)

## Troubleshooting

### Camera Not Working
- Check browser permissions
- Ensure HTTPS in production (some browsers require it)
- Try a different browser

### Detection Not Working
- Check browser console for WASM errors
- Ensure sufficient memory available
- Check network connectivity for model loading

### OCR Not Detecting Text
- Ensure text regions are at least 50×30 pixels
- Check lighting conditions
- Verify text confidence is above 0.6 threshold

### High CPU Usage
- Reduce frame rate via FPS slider
- Disable OCR if not needed
- Close other browser tabs

## Architecture Decisions

### Why YOLO?
- Fast inference (~50ms on WASM)
- Accurate for real-time detection
- Pre-trained on 80 COCO classes
- Well-optimized ONNX format available

### Why Tesseract?
- Robust OCR with no ML model required
- Good confidence metrics
- Preprocessing capabilities
- Open-source and reliable

### Why Temporal Tracking?
- Prevents label flickering
- Maintains object identity
- Enables motion estimation
- Reduces computational load (reuse of high-confidence detections)

### Why Speech Synthesis?
- Accessible for visually impaired users
- Priority-based queue prevents speech spam
- Contextual narration with spatial awareness
- No external API calls required (uses Web Speech API)

## Code Organization

```
/components/VisionPlatform/
├── VisionAssistant.tsx    # Main orchestrator
├── VideoStream.tsx        # Camera input
├── DetectionOverlay.tsx   # Detection visualization
├── HUD.tsx               # Status display
├── InfoPanel.tsx         # Logs and events
├── ControlPanel.tsx      # Interactive controls
├── StatusBanner.tsx      # Toast messages
├── NavigationHUD.tsx     # Navigation indicators
└── index.ts             # Exports

/hooks/
├── useObjectDetection.ts   # Detection management
├── useOCR.ts              # Text recognition
├── useSpeechSynthesis.ts  # Voice narration
├── useValidationMetrics.ts # Health scoring
├── useBatteryOptimization.ts # Battery adaptive
├── useLowLightAwareness.ts # Low-light enhancement
├── useAssistantNarration.ts # Event narration
├── useNavigationGuidance.ts # Navigation
├── useAttentionEngine.ts    # Object prioritization
├── useEnvironmentMemory.ts  # Scene understanding
└── useMotionAwareness.ts   # Movement tracking

/lib/services/
├── detectionEngine.ts     # YOLO inference
└── ocrEngine.ts          # OCR preprocessing

/app/
├── page.tsx             # Main page (renders VisionAssistant)
├── layout.tsx           # Root layout
└── globals.css          # Global styles
```

## Contributing & Extending

### Adding New Detection Models
1. Update `detectionEngine.ts` to load new model
2. Adjust input/output parsing for new format
3. Update `COCO_CLASSES` if different class set

### Adding New UI Panels
1. Create new component in `/components/VisionPlatform/`
2. Import in `VisionAssistant.tsx`
3. Position with Tailwind classes

### Customizing Narration
1. Edit `useAssistantNarration.ts` narration templates
2. Adjust cooldown durations
3. Add priority logic as needed

## License

This project is provided as-is for demonstration and evaluation purposes.

## Support

For issues, questions, or improvements:
1. Check the troubleshooting section
2. Review console logs for errors
3. Verify browser compatibility
4. Check internet connectivity

---

**Built with**: Next.js 16 • React 19 • YOLO • Tesseract • ONNX Runtime • Tailwind CSS
