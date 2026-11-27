import * as THREE from 'three';

/**
 * Shared HD Asset Processors
 * 1. Chroma-keys + despills green-screen frames into crisp transparent CanvasTextures.
 * 2. Extracts & keys real-time left/right turning frames from the 4 trimmed silent videos
 *    for smooth 60fps cursor tracking in the Memory Museum.
 * 3. Crops the 9 high-res 35mm editorial memory tiles from `assets/hd/museum-sheet.jpg`.
 */

let cachedCharacterResult = null;
let cachedTurnRigPromise = null;
let cachedSheetTiles = null;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function chromaKeyCanvas(canvas) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      let r = d[idx];
      let g = d[idx + 1];
      let b = d[idx + 2];

      const maxRB = Math.max(r, b);
      const greenExcess = g - maxRB;

      if (greenExcess > 36 && g > 68) {
        d[idx + 3] = 0;
        continue;
      } else if (greenExcess > 11 && g > 52) {
        const t = 1 - (greenExcess - 11) / 25;
        d[idx + 3] = Math.round(Math.max(0, Math.min(1, t)) * 255);
      }

      if (g > maxRB) {
        g = Math.round(maxRB * 0.90 + g * 0.10);
      }

      // Refine two-block hair region toward natural dark tone
      if (ny < 0.24 && r < 155 && g < 135 && b < 115 && (r - b) > 10 && (r - b) < 58) {
        r = Math.round(r * 0.56);
        g = Math.round(g * 0.54);
        b = Math.round(b * 0.65);
      }

      d[idx] = r;
      d[idx + 1] = g;
      d[idx + 2] = b;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}

export async function loadKeyedMinhQuocTexture() {
  if (cachedCharacterResult) return cachedCharacterResult;

  const img = await loadImage('./assets/hd/minhquoc-back-hd.jpg');
  const outW = 324;
  const outH = 504;
  const w = img.naturalWidth;
  const h = img.naturalHeight;

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, w * 0.04, h * 0.04, w * 0.92, h * 0.86, 0, 0, outW, outH);

  const texture = chromaKeyCanvas(canvas);
  cachedCharacterResult = {
    texture,
    aspect: outW / outH,
  };
  return cachedCharacterResult;
}

function seekVideoTo(video, timeSec) {
  return new Promise((resolve) => {
    const clamped = Math.max(0, Math.min(timeSec, Math.max(0.05, (video.duration || 3) - 0.04)));
    if (Math.abs(video.currentTime - clamped) < 0.015) {
      resolve();
      return;
    }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      video.removeEventListener('seeked', finish);
      resolve();
    };
    video.addEventListener('seeked', finish, { once: true });
    video.currentTime = clamped;
    window.setTimeout(finish, 450);
  });
}

async function sampleKeyedClipFrames(src, times, outW = 324, outH = 504) {
  const video = document.createElement('video');
  video.muted = true;
  video.defaultMuted = true;
  video.volume = 0;
  video.playsInline = true;
  video.preload = 'auto';
  video.crossOrigin = 'anonymous';
  video.src = src;

  await new Promise((resolve, reject) => {
    const onReady = () => resolve();
    video.addEventListener('loadeddata', onReady, { once: true });
    video.addEventListener('error', reject, { once: true });
    video.load();
    window.setTimeout(resolve, 4000);
  });

  const vw = video.videoWidth || 720;
  const vh = video.videoHeight || 1280;
  // Crop out far outer margins and bottom corner watermark cleanly
  const sx = vw * 0.14;
  const sy = vh * 0.04;
  const sw = vw * 0.72;
  const sh = vh * 0.80;

  const frames = [];
  for (const t of times) {
    await seekVideoTo(video, t);
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, outW, outH);
    frames.push(chromaKeyCanvas(canvas));
    await new Promise((r) => requestAnimationFrame(r));
  }

  video.removeAttribute('src');
  video.load();
  return frames;
}

function buildRange(start, end, count) {
  const arr = [];
  for (let i = 0; i < count; i++) {
    const p = count === 1 ? 0 : i / (count - 1);
    arr.push(start + (end - start) * p);
  }
  return arr;
}

/**
 * Loads and keys smooth left & right turning frame sequences from the 4 trimmed MP4 clips:
 * - leftFrames[0..15]: Full Left Profile -> Back-Left 3/4 -> Gentle Left Center
 * - rightFrames[0..15]: Gentle Right Center -> Back-Right 3/4 -> Full Right Profile
 */
export function loadMinhQuocTurnRig(onReady) {
  if (cachedTurnRigPromise) {
    if (onReady) cachedTurnRigPromise.then(onReady);
    return cachedTurnRigPromise;
  }

  cachedTurnRigPromise = (async () => {
    try {
      const [leftFar, leftNear, rightNear, rightFar] = await Promise.all([
        sampleKeyedClipFrames('./assets/hd/minhquoc-left-far.mp4', buildRange(2.95, 0.75, 10)),
        sampleKeyedClipFrames('./assets/hd/minhquoc-left-near.mp4', buildRange(1.60, 0.0, 6)),
        sampleKeyedClipFrames('./assets/hd/minhquoc-right-near.mp4', buildRange(0.0, 1.60, 6)),
        sampleKeyedClipFrames('./assets/hd/minhquoc-right-far.mp4', buildRange(0.75, 2.95, 10)),
      ]);

      const rig = {
        leftFrames: [...leftFar, ...leftNear],
        rightFrames: [...rightNear, ...rightFar],
        aspect: 324 / 504,
      };
      onReady?.(rig);
      return rig;
    } catch {
      return null;
    }
  })();

  return cachedTurnRigPromise;
}

export async function loadMuseumSheetTiles() {
  if (cachedSheetTiles) return cachedSheetTiles;

  const img = await loadImage('./assets/hd/museum-sheet.jpg');
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const cellW = w / 3;
  const cellH = h / 3;
  const inset = Math.round(w * 0.008);

  const tiles = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const sx = Math.round(col * cellW + inset);
      const sy = Math.round(row * cellH + inset);
      const sw = Math.round(cellW - inset * 2);
      const sh = Math.round(cellH - inset * 2);

      const c = document.createElement('canvas');
      c.width = sw;
      c.height = sh;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      tiles.push({
        texture: tex,
        dataUrl: c.toDataURL('image/jpeg', 0.92),
      });
    }
  }

  cachedSheetTiles = tiles;
  return tiles;
}
