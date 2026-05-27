import Tesseract from 'tesseract.js';

export interface OCRResult {
  text: string;
  confidence: number;
  bbox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  timestamp: number;
  language: string;
}

const MIN_CONFIDENCE = 0.6;
const OCR_COOLDOWN = 1000; // ms between OCR runs on same region
const TEXT_DEDUPLICATE_THRESHOLD = 0.95; // Similarity threshold

export class OCREngine {
  private worker: Tesseract.Worker | null = null;
  private lastOCRTime = 0;
  private lastOCRText = '';
  private textHistory: Map<string, number> = new Map(); // text -> timestamp
  private initialized = false;

  async initialize() {
    try {
      this.worker = await Tesseract.createWorker('eng');
      this.initialized = true;
      console.log('[v0] OCR engine initialized');
      return true;
    } catch (error) {
      console.error('[v0] Failed to initialize OCR:', error);
      this.initialized = false;
      return false;
    }
  }

  async recognizeText(
    canvas: HTMLCanvasElement | OffscreenCanvas,
    bbox?: { x: number; y: number; width: number; height: number }
  ): Promise<OCRResult | null> {
    if (!this.initialized || !this.worker) {
      return null;
    }

    const now = performance.now();

    // Apply cooldown
    if (now - this.lastOCRTime < OCR_COOLDOWN) {
      return null;
    }

    try {
      let processingCanvas = canvas as any;

      // Crop to bbox if provided
      if (bbox) {
        processingCanvas = this.cropAndPreprocess(canvas, bbox);
      } else {
        processingCanvas = this.preprocessImage(canvas);
      }

      // Run OCR
      const result = await this.worker.recognize(processingCanvas);
      const text = result.data.text.trim();
      const confidence = result.data.confidence / 100;

      // Filter by confidence
      if (confidence < MIN_CONFIDENCE || !text) {
        return null;
      }

      // Deduplication
      if (this.isSimilarToLastText(text)) {
        return null;
      }

      // Clean up gibberish
      const cleanText = this.cleanText(text);
      if (!cleanText) {
        return null;
      }

      this.lastOCRTime = now;
      this.lastOCRText = cleanText;

      // Track in history
      this.textHistory.set(cleanText, now);

      return {
        text: cleanText,
        confidence: Math.min(confidence, 1),
        bbox,
        timestamp: now,
        language: 'eng',
      };
    } catch (error) {
      console.error('[v0] OCR error:', error);
      return null;
    }
  }

  private cropAndPreprocess(
    canvas: HTMLCanvasElement | OffscreenCanvas,
    bbox: { x: number; y: number; width: number; height: number }
  ): OffscreenCanvas {
    const ctx = canvas instanceof OffscreenCanvas 
      ? canvas.getContext('2d')! 
      : (canvas as HTMLCanvasElement).getContext('2d')!;

    // Crop region
    const cropped = new OffscreenCanvas(bbox.width, bbox.height);
    const croppedCtx = cropped.getContext('2d')!;

    // Add padding
    const padding = 10;
    const padded = new OffscreenCanvas(bbox.width + padding * 2, bbox.height + padding * 2);
    const paddedCtx = padded.getContext('2d')!;

    // Extract region
    const imageData = ctx.getImageData(bbox.x, bbox.y, bbox.width, bbox.height);
    croppedCtx.putImageData(imageData, 0, 0);

    // Add padding with white background
    paddedCtx.fillStyle = 'white';
    paddedCtx.fillRect(0, 0, padded.width, padded.height);
    paddedCtx.drawImage(cropped as any, padding, padding);

    // Upscale if small
    if (bbox.width < 100 || bbox.height < 100) {
      return this.upscaleCanvas(padded, 2);
    }

    return this.adaptiveThreshold(padded);
  }

  private preprocessImage(canvas: HTMLCanvasElement | OffscreenCanvas): OffscreenCanvas {
    const ctx = canvas instanceof OffscreenCanvas 
      ? canvas.getContext('2d')! 
      : (canvas as HTMLCanvasElement).getContext('2d')!;

    // Get image data
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

    // Apply edge detection to find text regions
    const textRegions = this.detectTextRegions(imageData);

    if (textRegions.length === 0) {
      // No clear text regions, return adaptive threshold of entire image
      return this.adaptiveThreshold(canvas as any);
    }

    // Combine regions
    const combined = new OffscreenCanvas(canvas.width, canvas.height);
    const combinedCtx = combined.getContext('2d')!;
    combinedCtx.putImageData(imageData, 0, 0);

    return this.adaptiveThreshold(combined);
  }

  private detectTextRegions(imageData: ImageData): Array<{ x: number; y: number; width: number; height: number }> {
    const { data, width, height } = imageData;
    const regions: Array<{ x: number; y: number; width: number; height: number }> = [];

    // Simple edge detection for text
    const edges = new Uint8ClampedArray(width * height);

    for (let i = 0; i < height - 1; i++) {
      for (let j = 0; j < width - 1; j++) {
        const idx = (i * width + j) * 4;
        const gray1 = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;

        const rightIdx = (i * width + (j + 1)) * 4;
        const gray2 = (data[rightIdx] + data[rightIdx + 1] + data[rightIdx + 2]) / 3;

        const downIdx = ((i + 1) * width + j) * 4;
        const gray3 = (data[downIdx] + data[downIdx + 1] + data[downIdx + 2]) / 3;

        const edge = Math.abs(gray1 - gray2) + Math.abs(gray1 - gray3);
        edges[i * width + j] = edge > 30 ? 255 : 0;
      }
    }

    // Find connected regions
    const visited = new Set<number>();
    for (let i = 0; i < edges.length; i++) {
      if (edges[i] > 128 && !visited.has(i)) {
        const region = this.floodFill(edges, i, width, height, visited);
        if (region.width > 20 && region.height > 10) {
          regions.push(region);
        }
      }
    }

    return regions;
  }

  private floodFill(
    data: Uint8ClampedArray,
    start: number,
    width: number,
    height: number,
    visited: Set<number>
  ): { x: number; y: number; width: number; height: number } {
    const queue = [start];
    let minX = width, maxX = 0, minY = height, maxY = 0;

    while (queue.length > 0) {
      const idx = queue.shift()!;
      if (visited.has(idx)) continue;

      visited.add(idx);
      const y = Math.floor(idx / width);
      const x = idx % width;

      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);

      // Check neighbors
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const nx = x + dx, ny = y + dy;
        const nidx = ny * width + nx;
        if (nx >= 0 && nx < width && ny >= 0 && ny < height && data[nidx] > 128 && !visited.has(nidx)) {
          queue.push(nidx);
        }
      }
    }

    return {
      x: minX,
      y: minY,
      width: maxX - minX + 1,
      height: maxY - minY + 1,
    };
  }

  private upscaleCanvas(canvas: OffscreenCanvas, scale: number): OffscreenCanvas {
    const upscaled = new OffscreenCanvas(canvas.width * scale, canvas.height * scale);
    const ctx = upscaled.getContext('2d')!;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(canvas as any, 0, 0, upscaled.width, upscaled.height);

    return upscaled;
  }

  private adaptiveThreshold(canvas: OffscreenCanvas | HTMLCanvasElement): OffscreenCanvas {
    const ctx = canvas instanceof OffscreenCanvas 
      ? canvas.getContext('2d')! 
      : (canvas as HTMLCanvasElement).getContext('2d')!;

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    // Convert to grayscale and apply threshold
    for (let i = 0; i < data.length; i += 4) {
      const gray = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;

      // Adaptive threshold - compare to local average
      const threshold = 128;
      const bw = gray > threshold ? 255 : 0;

      data[i] = bw;
      data[i + 1] = bw;
      data[i + 2] = bw;
    }

    const processed = new OffscreenCanvas(canvas.width, canvas.height);
    const processedCtx = processed.getContext('2d')!;
    processedCtx.putImageData(imageData, 0, 0);

    return processed;
  }

  private isSimilarToLastText(text: string): boolean {
    if (!this.lastOCRText) return false;

    const similarity = this.calculateSimilarity(text, this.lastOCRText);
    return similarity > TEXT_DEDUPLICATE_THRESHOLD;
  }

  private calculateSimilarity(str1: string, str2: string): number {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;

    if (longer.length === 0) return 1.0;

    const editDistance = this.levenshteinDistance(longer, shorter);
    return (longer.length - editDistance) / longer.length;
  }

  private levenshteinDistance(s1: string, s2: string): number {
    const costs: number[] = [];

    for (let i = 0; i <= s1.length; i++) {
      let lastValue = i;
      for (let j = 0; j <= s2.length; j++) {
        if (i === 0) {
          costs[j] = j;
        } else if (j > 0) {
          let newValue = costs[j - 1];
          if (s1.charAt(i - 1) !== s2.charAt(j - 1)) {
            newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1;
          }
          costs[j - 1] = lastValue;
          lastValue = newValue;
        }
      }
      if (i > 0) costs[s2.length] = lastValue;
    }

    return costs[s2.length];
  }

  private cleanText(text: string): string {
    // Remove common OCR artifacts
    let cleaned = text
      .replace(/[^\w\s\.\,\!\?\-\:\;\'\"]/g, '') // Remove special chars
      .replace(/\s+/g, ' ') // Normalize spaces
      .trim();

    // Filter if too much nonsense
    if (cleaned.length < 2) return '';

    return cleaned;
  }

  async terminate() {
    if (this.worker) {
      await this.worker.terminate();
      this.worker = null;
      this.initialized = false;
    }
  }
}

export const ocrEngine = new OCREngine();
