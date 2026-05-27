import * as ort from 'onnxruntime-web';
import { v4 as uuidv4 } from 'uuid';

export interface DetectedObject {
  id: string;
  class: string;
  confidence: number;
  bbox: [number, number, number, number]; // x, y, width, height
  age: number;
  position: 'left' | 'center' | 'right' | 'top' | 'bottom';
  velocity?: { x: number; y: number };
  confidenceHistory: number[];
  labelHistory: string[];
  lastSeen: number;
  isMoving: boolean;
}

interface RawDetection {
  class: string;
  confidence: number;
  bbox: [number, number, number, number];
}

const COCO_CLASSES = [
  'person', 'bicycle', 'car', 'motorcycle', 'airplane', 'bus', 'train', 'truck',
  'boat', 'traffic light', 'fire hydrant', 'stop sign', 'parking meter', 'bench',
  'cat', 'dog', 'horse', 'sheep', 'cow', 'elephant', 'bear', 'zebra', 'giraffe',
  'backpack', 'umbrella', 'handbag', 'tie', 'suitcase', 'frisbee', 'skis',
  'snowboard', 'sports ball', 'kite', 'baseball bat', 'baseball glove',
  'skateboard', 'surfboard', 'tennis racket', 'bottle', 'wine glass', 'cup',
  'fork', 'knife', 'spoon', 'bowl', 'banana', 'apple', 'sandwich', 'orange',
  'broccoli', 'carrot', 'hot dog', 'pizza', 'donut', 'cake', 'chair', 'couch',
  'potted plant', 'bed', 'dining table', 'toilet', 'tv', 'laptop', 'mouse',
  'remote', 'keyboard', 'microwave', 'oven', 'toaster', 'sink', 'refrigerator',
  'book', 'clock', 'vase', 'scissors', 'teddy bear', 'hair drier', 'toothbrush'
];

const CONFIDENCE_THRESHOLD = 0.4;
const IOU_THRESHOLD = 0.5;
const LABEL_HYSTERESIS = 0.3; // Threshold for label switching
const MAX_TRACKING_DISTANCE = 100; // pixels
const OBJECT_TIMEOUT = 3000; // ms

export class DetectionEngine {
  private session: ort.InferenceSession | null = null;
  private trackedObjects: Map<string, DetectedObject> = new Map();
  private inputShape = [1, 3, 640, 640];
  private modelReady = false;
  private lastFrameTime = 0;
  private frameProcessingTime = 0;

  async initialize() {
    try {
      // Load YOLOv8n model from CDN
      const modelUrl = 'https://cdn-lfs.huggingface.co/repos/onnx-community/yolov8n/resolved/4d49e6ff89f4aa9c6d66a6018fbfafc4e2f86b5c/model.onnx';
      
      this.session = await ort.InferenceSession.create(modelUrl, {
        executionProviders: ['wasm'],
      });
      
      this.modelReady = true;
      console.log('[v0] YOLO model loaded successfully');
      return true;
    } catch (error) {
      console.error('[v0] Failed to load YOLO model:', error);
      // Fallback to mock mode if model fails
      this.modelReady = false;
      return false;
    }
  }

  async detectObjects(canvas: HTMLCanvasElement | OffscreenCanvas): Promise<DetectedObject[]> {
    const startTime = performance.now();

    if (!this.modelReady || !this.session) {
      return Array.from(this.trackedObjects.values());
    }

    try {
      const ctx = canvas instanceof OffscreenCanvas 
        ? canvas.getContext('2d')! 
        : (canvas as HTMLCanvasElement).getContext('2d')!;

      // Prepare input tensor
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const input = this.preprocessImage(imageData, 640, 640);
      const inputTensor = new ort.Tensor('float32', input, this.inputShape);

      // Run inference
      const outputs = await this.session.run({ images: inputTensor });
      
      // Parse detections
      const predictions = outputs.output0.data as Float32Array;
      const rawDetections = this.parseYOLOOutput(predictions, canvas.width, canvas.height);

      // Apply NMS
      const nmsedDetections = this.nonMaxSuppression(rawDetections);

      // Update tracking
      const detectedObjects = this.updateTracking(nmsedDetections);

      this.frameProcessingTime = performance.now() - startTime;
      return detectedObjects;
    } catch (error) {
      console.error('[v0] Detection error:', error);
      return Array.from(this.trackedObjects.values());
    }
  }

  private preprocessImage(imageData: ImageData, width: number, height: number): Float32Array {
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d')!;

    // Create image and resize
    const imgCanvas = new OffscreenCanvas(imageData.width, imageData.height);
    const imgCtx = imgCanvas.getContext('2d')!;
    imgCtx.putImageData(imageData, 0, 0);

    ctx.drawImage(imgCanvas as unknown as CanvasImageSource, 0, 0, width, height);

    const resizedImageData = ctx.getImageData(0, 0, width, height);
    const data = resizedImageData.data;

    // Convert to float32 and normalize
    const float32data = new Float32Array(3 * width * height);

    // RGB channels normalized to [0, 1]
    for (let i = 0; i < data.length; i += 4) {
      float32data[i / 4] = data[i] / 255.0; // R
      float32data[(width * height) + i / 4] = data[i + 1] / 255.0; // G
      float32data[(2 * width * height) + i / 4] = data[i + 2] / 255.0; // B
    }

    return float32data;
  }

  private parseYOLOOutput(predictions: Float32Array, imgWidth: number, imgHeight: number): RawDetection[] {
    const detections: RawDetection[] = [];

    // YOLO output format: [batch, 84, 8400] or similar
    const numDetections = predictions.length / 84; // 80 classes + 4 bbox coords
    
    for (let i = 0; i < numDetections; i++) {
      const offset = i * 84;
      
      const x = predictions[offset];
      const y = predictions[offset + 1];
      const w = predictions[offset + 2];
      const h = predictions[offset + 3];
      
      // Class scores
      let maxConfidence = 0;
      let maxClass = 0;
      
      for (let j = 4; j < 84; j++) {
        const score = predictions[offset + j];
        if (score > maxConfidence) {
          maxConfidence = score;
          maxClass = j - 4;
        }
      }

      if (maxConfidence > CONFIDENCE_THRESHOLD) {
        // Scale coordinates back to image size
        const bboxX = (x - w / 2) * (imgWidth / 640);
        const bboxY = (y - h / 2) * (imgHeight / 640);
        const bboxW = w * (imgWidth / 640);
        const bboxH = h * (imgHeight / 640);

        detections.push({
          class: COCO_CLASSES[Math.min(maxClass, COCO_CLASSES.length - 1)] || 'unknown',
          confidence: maxConfidence,
          bbox: [bboxX, bboxY, bboxW, bboxH],
        });
      }
    }

    return detections;
  }

  private nonMaxSuppression(detections: RawDetection[]): RawDetection[] {
    const sorted = [...detections].sort((a, b) => b.confidence - a.confidence);
    const kept: RawDetection[] = [];

    for (const detection of sorted) {
      let suppressed = false;

      for (const kept_det of kept) {
        const iou = this.calculateIOU(detection.bbox, kept_det.bbox);
        if (iou > IOU_THRESHOLD && detection.class === kept_det.class) {
          suppressed = true;
          break;
        }
      }

      if (!suppressed) {
        kept.push(detection);
      }
    }

    return kept;
  }

  private calculateIOU(box1: [number, number, number, number], box2: [number, number, number, number]): number {
    const [x1, y1, w1, h1] = box1;
    const [x2, y2, w2, h2] = box2;

    const x1_min = x1, x1_max = x1 + w1;
    const y1_min = y1, y1_max = y1 + h1;
    const x2_min = x2, x2_max = x2 + w2;
    const y2_min = y2, y2_max = y2 + h2;

    const inter_x_min = Math.max(x1_min, x2_min);
    const inter_y_min = Math.max(y1_min, y2_min);
    const inter_x_max = Math.min(x1_max, x2_max);
    const inter_y_max = Math.min(y1_max, y2_max);

    if (inter_x_max < inter_x_min || inter_y_max < inter_y_min) {
      return 0;
    }

    const inter_area = (inter_x_max - inter_x_min) * (inter_y_max - inter_y_min);
    const box1_area = w1 * h1;
    const box2_area = w2 * h2;
    const union_area = box1_area + box2_area - inter_area;

    return inter_area / union_area;
  }

  private updateTracking(rawDetections: RawDetection[]): DetectedObject[] {
    const now = performance.now();
    const used = new Set<number>();
    const updated = new Map<string, DetectedObject>();

    // Match detections to existing tracks
    for (const [id, tracked] of this.trackedObjects) {
      let bestMatch = -1;
      let bestDistance = MAX_TRACKING_DISTANCE;

      for (let i = 0; i < rawDetections.length; i++) {
        if (used.has(i)) continue;

        const det = rawDetections[i];
        const distance = this.bboxDistance(tracked.bbox, det.bbox);

        if (distance < bestDistance) {
          bestDistance = distance;
          bestMatch = i;
        }
      }

      if (bestMatch !== -1) {
        const det = rawDetections[bestMatch];
        used.add(bestMatch);

        // Update tracking info
        const newConfidence = det.confidence;
        const confidenceHistory = [...tracked.confidenceHistory, newConfidence].slice(-5);

        // Label hysteresis - stick with old label unless confidence is high
        let label = tracked.class;
        if (det.class !== tracked.class) {
          const confDiff = newConfidence - (tracked.confidenceHistory[tracked.confidenceHistory.length - 1] || 0);
          if (confDiff > LABEL_HYSTERESIS) {
            label = det.class;
          }
        }

        const labelHistory = [...tracked.labelHistory, label].slice(-5);
        const prevCenter = [tracked.bbox[0] + tracked.bbox[2] / 2, tracked.bbox[1] + tracked.bbox[3] / 2];
        const newCenter = [det.bbox[0] + det.bbox[2] / 2, det.bbox[1] + det.bbox[3] / 2];
        const velocity = {
          x: newCenter[0] - prevCenter[0],
          y: newCenter[1] - prevCenter[1],
        };
        const isMoving = Math.abs(velocity.x) > 2 || Math.abs(velocity.y) > 2;

        updated.set(id, {
          ...tracked,
          class: label,
          confidence: newConfidence,
          bbox: det.bbox,
          age: tracked.age + 1,
          position: this.calculatePosition(det.bbox),
          velocity,
          isMoving,
          confidenceHistory,
          labelHistory,
          lastSeen: now,
        });
      } else {
        // Track not matched, mark for removal if old enough
        if (now - tracked.lastSeen > OBJECT_TIMEOUT) {
          this.trackedObjects.delete(id);
        }
      }
    }

    // Create new tracks for unmatched detections
    for (let i = 0; i < rawDetections.length; i++) {
      if (!used.has(i)) {
        const det = rawDetections[i];
        const id = uuidv4();

        updated.set(id, {
          id,
          class: det.class,
          confidence: det.confidence,
          bbox: det.bbox,
          age: 0,
          position: this.calculatePosition(det.bbox),
          velocity: { x: 0, y: 0 },
          isMoving: false,
          confidenceHistory: [det.confidence],
          labelHistory: [det.class],
          lastSeen: now,
        });
      }
    }

    this.trackedObjects = updated;
    return Array.from(updated.values());
  }

  private bboxDistance(box1: [number, number, number, number], box2: [number, number, number, number]): number {
    const center1 = [box1[0] + box1[2] / 2, box1[1] + box1[3] / 2];
    const center2 = [box2[0] + box2[2] / 2, box2[1] + box2[3] / 2];

    return Math.sqrt(Math.pow(center1[0] - center2[0], 2) + Math.pow(center1[1] - center2[1], 2));
  }

  private calculatePosition(bbox: [number, number, number, number]): 'left' | 'center' | 'right' | 'top' | 'bottom' {
    const centerX = bbox[0] + bbox[2] / 2;
    const centerY = bbox[1] + bbox[3] / 2;

    if (centerY < 200) return 'top';
    if (centerY > 440) return 'bottom';
    if (centerX < 213) return 'left';
    if (centerX > 427) return 'right';
    return 'center';
  }

  getFrameProcessingTime(): number {
    return this.frameProcessingTime;
  }
}

export const detectionEngine = new DetectionEngine();
