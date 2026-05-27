# Quick Start Guide

## 30 Seconds to Running

```bash
# 1. Install dependencies
pnpm install

# 2. Start development server
pnpm dev

# 3. Open browser
# Navigate to http://localhost:3000

# 4. Grant camera permission when prompted
# Done! The app is running.
```

## What You'll See

1. **Top-left corner**: FPS, Object count, Text count
2. **Top-right corner**: System Health bar
3. **Right panel**: Detected text and events log
4. **Center**: Live camera feed (once permissions granted)
5. **Bottom**: Control buttons (Play, OCR, Narration) + FPS slider

## Interactive Features

### Controls
- **▶ Running** - Toggle detection on/off
- **📄 OCR On** - Toggle text detection
- **🔊 Narration On** - Toggle voice narration
- **FPS Slider** - Adjust detection speed (1-30 FPS)

### Outputs
- Detection boxes appear on video in real-time
- Detected text appears in right panel
- Events/narration appear below text
- System health score updates in real-time

## Key Files

| File | Purpose |
|------|---------|
| `app/page.tsx` | Main entry point |
| `components/VisionPlatform/VisionAssistant.tsx` | Orchestrator |
| `lib/services/detectionEngine.ts` | YOLO inference |
| `lib/services/ocrEngine.ts` | Text recognition |
| `hooks/useObjectDetection.ts` | Detection loop |
| `hooks/useOCR.ts` | OCR loop |
| `hooks/useSpeechSynthesis.ts` | Voice narration |

## Customization

### Change Detection Sensitivity
Edit `lib/services/detectionEngine.ts` line 45:
```typescript
const CONFIDENCE_THRESHOLD = 0.4;  // Lower = more detections (0.3-0.6)
```

### Change Detection Speed
Edit `components/VisionPlatform/VisionAssistant.tsx` line 50:
```typescript
const [fps, setFps] = useState(15);  // Higher = faster (but uses more CPU)
```

### Change UI Colors
Edit any component file. Example in `HUD.tsx`:
```tsx
// Change green to blue
ctx.strokeStyle = '#0084ff'; // Was '#1f2937'
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Camera not working | Grant permissions in browser settings |
| No detections | Check lighting, adjust confidence threshold |
| Speech not playing | Enable audio in browser, check system volume |
| High CPU usage | Reduce FPS slider, disable OCR |
| Can't find text | Text must be >50×30 pixels and clear |

## Common Modifications

### Add Backend Integration
```typescript
// app/api/detections/route.ts
export async function POST(req: Request) {
  const { detections } = await req.json();
  // Save to database
  return Response.json({ ok: true });
}
```

Then call from VisionAssistant:
```typescript
const saveDetections = async () => {
  await fetch('/api/detections', {
    method: 'POST',
    body: JSON.stringify({ detections: detectionHook.detections })
  });
};
```

### Add Custom Detection Classes
Edit `lib/services/detectionEngine.ts` COCO_CLASSES array to filter classes:
```typescript
const RELEVANT_CLASSES = ['person', 'car', 'dog', 'cat'];
// Then filter in parseYOLOOutput
```

### Add Object Counting
```typescript
const counts = new Map();
detectionHook.detections.forEach(obj => {
  counts.set(obj.class, (counts.get(obj.class) || 0) + 1);
});
```

### Add Recording
```typescript
const [isRecording, setIsRecording] = useState(false);

const startRecording = () => {
  const canvas = canvasRef.current;
  // Use canvas.captureStream() + MediaRecorder API
};
```

## Performance Tips

1. **Reduce FPS** for lower CPU usage (use slider)
2. **Disable OCR** if text detection not needed
3. **Reduce quality** on low-end devices
4. **Close browser tabs** to free memory
5. **Use wired camera** instead of USB (more stable)

## Deployment

### To Vercel
```bash
vercel deploy
```

### To Docker
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY . .
RUN pnpm install && pnpm build
EXPOSE 3000
CMD ["pnpm", "start"]
```

### To Self-Hosted
```bash
pnpm build
pnpm start
# App runs on http://localhost:3000
```

## API Reference

### Detection Hook
```typescript
const {
  detections,      // Array of detected objects
  fps,            // Frames per second
  isProcessing,   // Is detection running
  error,          // Any errors
  isReady         // Is engine loaded
} = useObjectDetection(videoRef, canvasRef);

// Each detection has:
detections[0].class;              // "person", "car", etc.
detections[0].confidence;         // 0.0-1.0
detections[0].bbox;               // [x, y, width, height]
detections[0].position;           // "left", "center", "right", etc.
detections[0].isMoving;           // true/false
detections[0].velocity;           // {x, y}
```

### OCR Hook
```typescript
const {
  results,        // Array of detected text
  isProcessing,   // Is OCR running
  error,          // Any errors
  isReady         // Is engine loaded
} = useOCR(canvasRef);

// Each result has:
results[0].text;                  // Detected text string
results[0].confidence;            // 0.0-1.0
results[0].timestamp;             // When detected
results[0].bbox;                  // Region {x, y, width, height}
```

### Speech Synthesis Hook
```typescript
const {
  speak,          // Function(text, priority)
  isSpeaking,     // Is speaking now
  queue,          // Pending narrations
  currentUtterance // What's being said
} = useSpeechSynthesis();

// Usage:
speak("Hello world", "high");     // "low", "medium", "high"
```

## Useful Debug Commands

Open browser console (F12) and run:

```javascript
// Check detection engine loaded
console.log("[v0] Ready:", window.detectionEngine);

// Check FPS
setInterval(() => {
  console.log("[v0] FPS: " + performance.measure());
}, 1000);

// Manually trigger detection
window.detectObjects(canvas);
```

## System Requirements

- Modern browser (Chrome, Firefox, Safari, Edge)
- Webcam or camera device
- ~200MB available memory
- Internet connection (for model download on first load)
- 640×480 minimum resolution recommended

## Support

1. Check **README.md** for detailed documentation
2. Check **DEPLOYMENT.md** for deployment help
3. Check **IMPLEMENTATION.md** for architecture details
4. Check browser console (F12) for error messages

---

**You're ready to go!** 🚀

Start with `pnpm dev` and explore the platform.
