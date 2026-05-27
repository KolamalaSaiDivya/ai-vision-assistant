# Deployment Guide - AI Perception Platform

## Quick Start

### Local Development
```bash
# Install dependencies
pnpm install

# Start dev server
pnpm dev

# Navigate to http://localhost:3000
```

### Production Build
```bash
# Build for production
pnpm build

# Start production server
pnpm start
```

## Vercel Deployment

### Automatic Deployment
1. Connect your GitHub repository to Vercel
2. Vercel automatically detects Next.js and builds
3. No configuration needed - builds automatically succeed

### Manual Deployment
```bash
# Install Vercel CLI
pnpm install -g vercel

# Deploy
vercel deploy

# View logs
vercel logs
```

## Environment Variables

**No environment variables required.** The application is fully self-contained:
- YOLO model loads from HuggingFace CDN
- OCR uses Tesseract.js WASM
- Speech synthesis uses native Web Speech API
- No backend required

## Browser Compatibility

### Supported Browsers
- ✅ Chrome/Edge 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Mobile Safari (iOS 14+)
- ✅ Android Chrome

### Requirements
- WebGL support
- WASM support (for ONNX Runtime)
- Camera access permission
- ~200MB available memory

## Performance Optimization

### Client-Side
1. **Frame rate control**: Slider in UI adjusts from 1-30 FPS
2. **Battery awareness**: Automatically reduces quality on low battery
3. **Quality levels**: 
   - High: Full 640×640 detection
   - Medium: 480×360 (faster)
   - Low: 320×240 (battery saving mode)

### Network
- Models are cached by the browser after first load
- No API calls required during operation
- Zero dependency on backend servers

### Memory
- Detection engine: ~50MB
- OCR engine: ~80MB
- Browser overhead: ~50MB
- Total: ~180MB typical usage

## Security Considerations

### Privacy
- All processing happens **locally in the browser**
- No data sent to servers
- No analytics or tracking
- Camera feed never leaves the device

### HTTPS
- Required for camera access in production
- Vercel automatically provides HTTPS
- Self-hosted deployments must use HTTPS

### Content Security Policy
The application works with standard CSP headers. For custom deployments, allow:
- `wasm-unsafe-eval` for WASM execution
- `blob:` for canvas operations

## Monitoring & Logging

### Browser Console
Check DevTools Console (F12) for:
- `[v0]` prefixed debug logs
- Error messages from detection/OCR
- Performance metrics

### Common Issues

#### 1. Camera Not Initialized
```
Error: NotAllowedError: Permission denied
```
**Solution**: Grant camera permissions in browser settings

#### 2. WASM Module Not Loading
```
Error: Failed to load model
```
**Solution**: Check internet connection, ensure HTTPS in production

#### 3. High Memory Usage
```
Memory increasing continuously
```
**Solution**: 
- Reduce frame rate
- Disable OCR
- Restart browser

#### 4. Poor Detection Accuracy
**Solution**:
- Improve lighting
- Reduce camera distance
- Adjust `CONFIDENCE_THRESHOLD` in detectionEngine.ts

## Scaling & Multi-User

### Deployment Architecture
```
┌─────────────────────────────────────┐
│         Vercel Edge Network         │
│  (Static assets, caching)           │
└────────────────┬────────────────────┘
                 │
        ┌────────▼────────┐
        │   Next.js App   │
        │  (API routes)   │
        └─────────────────┘
                 │
        ┌────────▼────────┐
        │  Browser Client │
        │  (All AI logic)  │
        └─────────────────┘
```

### Concurrent Users
- **No server load** - all processing is client-side
- Unlimited concurrent users supported
- Only costs: bandwidth for asset delivery

## Cost Analysis

### Vercel Hosting
- **Free tier**: Sufficient for most use cases
- **Pro ($20/month)**: For high traffic
- **Enterprise**: Custom pricing

### Model Serving
- **First load**: ~50MB download (HuggingFace CDN)
- **Subsequent loads**: Browser cache (instant)
- **Monthly bandwidth**: ~10-50MB per user depending on usage

## Advanced Configuration

### Custom Model Loading
Edit `lib/services/detectionEngine.ts`:

```typescript
// Use local model instead of CDN
const modelUrl = '/models/yolov8n.onnx';

// Or custom CDN
const modelUrl = 'https://your-cdn.com/yolov8n.onnx';
```

### Custom Detection Parameters
```typescript
// In detectionEngine.ts
const CONFIDENCE_THRESHOLD = 0.5;      // Increase for fewer detections
const IOU_THRESHOLD = 0.4;            // Lower for better separation
const LABEL_HYSTERESIS = 0.4;         // Higher for stable labels
const MAX_TRACKING_DISTANCE = 150;    // Larger for smoother tracking
```

### Custom UI Colors
Edit Tailwind classes in components. Example:
```tsx
// Change detection box color
<ctx.strokeStyle = '#ff00ff'> // Magenta instead of green
```

## Database Integration (Optional)

If you want to add backend features:

### Add Supabase
```bash
pnpm add @supabase/supabase-js
```

Use in a new `/app/api/` route to store:
- Detection results
- Detected object history
- User preferences
- Analytics data

### Example API Route
```typescript
// app/api/detections/route.ts
export async function POST(req: Request) {
  const { detections, timestamp } = await req.json();
  
  // Store in Supabase
  const { data, error } = await supabase
    .from('detections')
    .insert([{ detections, timestamp }]);
  
  return Response.json({ success: !error });
}
```

## CI/CD Pipeline

### GitHub Actions Example
```yaml
name: Deploy to Vercel

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'pnpm'
      
      - run: pnpm install
      - run: pnpm build
      - run: pnpm vercel deploy --prod
        env:
          VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN }}
```

## Troubleshooting Deployment

### Build Fails
```bash
# Clear build cache
rm -rf .next

# Rebuild
pnpm build
```

### App Not Loading After Deploy
1. Check Vercel logs: `vercel logs`
2. Clear browser cache (Ctrl+Shift+Delete)
3. Check browser console for errors (F12)

### Performance Degradation
1. Check network tab for slow assets
2. Verify CDN is serving models
3. Monitor memory usage in DevTools

## Rollback

### Quick Rollback (Vercel)
```bash
# View deployments
vercel deployments

# Promote previous deployment
vercel promote <deployment-id>
```

## Monitoring

### Performance Metrics
The app includes real-time metrics visible in the HUD:
- **FPS**: Detection frame rate
- **Objects**: Count of detected objects
- **Text**: OCR text detections
- **System Health**: 0-100% score

### Alert Conditions
Set up Vercel alerts for:
- Build failures
- Deploy errors
- High error rates

## Support & Maintenance

### Regular Updates
- Check for YOLO model updates on HuggingFace
- Update Tesseract.js when new version released
- Keep Next.js and dependencies current

### Version Pinning
Current production versions:
- Next.js: 16.2.6
- React: 19.2.4
- ONNX Runtime: 1.26.0
- Tesseract.js: 7.0.0

### Upgrade Path
```bash
# Check for updates
pnpm outdated

# Update all deps
pnpm update

# Update specific package
pnpm update onnxruntime-web
```

## Support Contacts

For issues with:
- **Vercel Deployment**: https://vercel.com/support
- **Next.js**: https://github.com/vercel/next.js/issues
- **YOLO/ONNX**: https://github.com/microsoft/onnxruntime
- **Tesseract**: https://github.com/naptha/tesseract.js

---

**Questions?** Review the main README.md or check deployment logs via `vercel logs`
