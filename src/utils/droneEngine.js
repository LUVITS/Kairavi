/**
 * ============================================================================
 * CHOREOGRAPHED NIGHT-SKY DRONE PORTRAIT & FIREWORKS ENGINE
 * ============================================================================
 * Runs 100% client-side on HTML5 Canvas:
 * - 4-cluster K-means edge background segmentation + connected foreground flood-fill
 * - Automatic small-subject crop refinement & YCbCr skin/face oval detection
 * - Exposure normalization (p2..p98.5 stretch + adaptive gamma)
 * - 3-layer drone cloud: contour silhouette, skin hex-grid w/ feature gaps + blinking
 *   eyelids, and blurred brightness-gradient hair/clothing lines
 * - Single-stroke 4x6 calligraphy glyphs under the portrait
 * - 27s choreography loop: launch grid -> 3D Fibonacci globe -> portrait hold
 *   (with subtle breathing & hair wind sway) -> globe -> launch return -> fade
 * - Safe-zone peripheral fireworks system & clean t=14s PNG snapshot renderer
 */

export const DRONE_LOOP_DURATION = 15.5;

export const DRONE_TIMELINE = {
  IGNITION_END: 0.85,
  ASCENT_END: 2.95,
  GLOBE_END: 4.35,
  REVEAL_END: 7.0,
  HOLD_END: 13.2,
  TO_GLOBE_END: 14.3,
  DESCENT_END: 15.1,
  LOOP_DURATION: DRONE_LOOP_DURATION,
};

export function clamp(val, min, max) {
  return val < min ? min : val > max ? max : val;
}

export function smoothstep(x) {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
}

export function smootherstep(x) {
  const t = clamp(x, 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function percentile(arr, p) {
  if (!arr || arr.length === 0) return 0;
  const sorted = Float64Array.from(arr).sort();
  const idx = clamp(p * (sorted.length - 1), 0, sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

// Single-stroke 4x6 drone calligraphy font
const GLYPHS = (() => {
  const O_ = [
    [1, 0],
    [3, 0],
    [4, 1],
    [4, 5],
    [3, 6],
    [1, 6],
    [0, 5],
    [0, 1],
    [1, 0],
  ];
  const P_ = [
    [0, 6],
    [0, 0],
    [3, 0],
    [4, 1],
    [4, 2],
    [3, 3],
    [0, 3],
  ];
  return {
    A: [
      [
        [0, 6],
        [2, 0],
        [4, 6],
      ],
      [
        [0.7, 4],
        [3.3, 4],
      ],
    ],
    B: [
      P_,
      [
        [3, 3],
        [4, 4],
        [4, 5],
        [3, 6],
        [0, 6],
      ],
    ],
    C: [
      [
        [4, 1],
        [3, 0],
        [1, 0],
        [0, 1],
        [0, 5],
        [1, 6],
        [3, 6],
        [4, 5],
      ],
    ],
    D: [
      [
        [0, 0],
        [0, 6],
        [2.5, 6],
        [4, 4.5],
        [4, 1.5],
        [2.5, 0],
        [0, 0],
      ],
    ],
    E: [
      [
        [4, 0],
        [0, 0],
        [0, 6],
        [4, 6],
      ],
      [
        [0, 3],
        [3, 3],
      ],
    ],
    F: [
      [
        [4, 0],
        [0, 0],
        [0, 6],
      ],
      [
        [0, 3],
        [3, 3],
      ],
    ],
    G: [
      [
        [4, 1],
        [3, 0],
        [1, 0],
        [0, 1],
        [0, 5],
        [1, 6],
        [3, 6],
        [4, 5],
        [4, 3.5],
        [2.5, 3.5],
      ],
    ],
    H: [
      [
        [0, 0],
        [0, 6],
      ],
      [
        [4, 0],
        [4, 6],
      ],
      [
        [0, 3],
        [4, 3],
      ],
    ],
    I: [
      [
        [1, 0],
        [3, 0],
      ],
      [
        [2, 0],
        [2, 6],
      ],
      [
        [1, 6],
        [3, 6],
      ],
    ],
    J: [
      [
        [4, 0],
        [4, 5],
        [3, 6],
        [1, 6],
        [0, 5],
      ],
    ],
    K: [
      [
        [0, 0],
        [0, 6],
      ],
      [
        [4, 0],
        [0, 3.5],
      ],
      [
        [1.3, 2.6],
        [4, 6],
      ],
    ],
    L: [
      [
        [0, 0],
        [0, 6],
        [4, 6],
      ],
    ],
    M: [
      [
        [0, 6],
        [0, 0],
        [2, 3],
        [4, 0],
        [4, 6],
      ],
    ],
    N: [
      [
        [0, 6],
        [0, 0],
        [4, 6],
        [4, 0],
      ],
    ],
    O: [O_],
    P: [P_],
    Q: [
      O_,
      [
        [2.5, 4.5],
        [4, 6],
      ],
    ],
    R: [
      P_,
      [
        [2, 3],
        [4, 6],
      ],
    ],
    S: [
      [
        [4, 1],
        [3, 0],
        [1, 0],
        [0, 1],
        [0, 2],
        [1, 3],
        [3, 3],
        [4, 4],
        [4, 5],
        [3, 6],
        [1, 6],
        [0, 5],
      ],
    ],
    T: [
      [
        [0, 0],
        [4, 0],
      ],
      [
        [2, 0],
        [2, 6],
      ],
    ],
    U: [
      [
        [0, 0],
        [0, 5],
        [1, 6],
        [3, 6],
        [4, 5],
        [4, 0],
      ],
    ],
    V: [
      [
        [0, 0],
        [2, 6],
        [4, 0],
      ],
    ],
    W: [
      [
        [0, 0],
        [1, 6],
        [2, 3],
        [3, 6],
        [4, 0],
      ],
    ],
    X: [
      [
        [0, 0],
        [4, 6],
      ],
      [
        [4, 0],
        [0, 6],
      ],
    ],
    Y: [
      [
        [0, 0],
        [2, 3],
        [4, 0],
      ],
      [
        [2, 3],
        [2, 6],
      ],
    ],
    Z: [
      [
        [0, 0],
        [4, 0],
        [0, 6],
        [4, 6],
      ],
    ],
    0: [O_],
    1: [
      [
        [1, 1],
        [2, 0],
        [2, 6],
      ],
      [
        [1, 6],
        [3, 6],
      ],
    ],
    2: [
      [
        [0, 1],
        [1, 0],
        [3, 0],
        [4, 1],
        [4, 2],
        [0, 6],
        [4, 6],
      ],
    ],
    3: [
      [
        [0, 1],
        [1, 0],
        [3, 0],
        [4, 1],
        [4, 2],
        [3, 3],
        [1.5, 3],
      ],
      [
        [3, 3],
        [4, 4],
        [4, 5],
        [3, 6],
        [1, 6],
        [0, 5],
      ],
    ],
    4: [
      [
        [3, 6],
        [3, 0],
        [0, 4],
        [4, 4],
      ],
    ],
    5: [
      [
        [4, 0],
        [0, 0],
        [0, 3],
        [3, 3],
        [4, 4],
        [4, 5],
        [3, 6],
        [0, 6],
      ],
    ],
    6: [
      [
        [4, 0.5],
        [3, 0],
        [1, 0],
        [0, 1],
        [0, 5],
        [1, 6],
        [3, 6],
        [4, 5],
        [4, 4],
        [3, 3],
        [0, 3],
      ],
    ],
    7: [
      [
        [0, 0],
        [4, 0],
        [1.5, 6],
      ],
    ],
    8: [
      [
        [1, 3],
        [0, 2],
        [0, 1],
        [1, 0],
        [3, 0],
        [4, 1],
        [4, 2],
        [3, 3],
        [1, 3],
        [0, 4],
        [0, 5],
        [1, 6],
        [3, 6],
        [4, 5],
        [4, 4],
        [3, 3],
      ],
    ],
    9: [
      [
        [4, 3],
        [1, 3],
        [0, 2],
        [0, 1],
        [1, 0],
        [3, 0],
        [4, 1],
        [4, 5],
        [3, 6],
        [1, 6],
      ],
    ],
    '-': [
      [
        [1, 3],
        [3, 3],
      ],
    ],
    '!': [
      [
        [2, 0],
        [2, 4.2],
      ],
      [
        [2, 6],
        [2, 6],
      ],
    ],
    '.': [
      [
        [2, 6],
        [2, 6],
      ],
    ],
    '♥': [
      [
        [2, 6],
        [0, 3],
        [0, 1],
        [1, 0],
        [2, 1],
        [3, 0],
        [4, 1],
        [4, 3],
        [2, 6],
      ],
    ],
  };
})();

class SpatialHash {
  constructor(cellSize) {
    this.cellSize = Math.max(1, cellSize);
    this.grid = new Map();
  }

  _key(cx, cy) {
    return (cx + 32768) * 65536 + (cy + 32768);
  }

  hasWithin(x, y, minDist) {
    const r = minDist;
    const r2 = r * r;
    const minCx = Math.floor((x - r) / this.cellSize);
    const maxCx = Math.floor((x + r) / this.cellSize);
    const minCy = Math.floor((y - r) / this.cellSize);
    const maxCy = Math.floor((y + r) / this.cellSize);
    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const bucket = this.grid.get(this._key(cx, cy));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i += 2) {
          const dx = bucket[i] - x;
          const dy = bucket[i + 1] - y;
          if (dx * dx + dy * dy < r2) return true;
        }
      }
    }
    return false;
  }

  insert(x, y) {
    const cx = Math.floor(x / this.cellSize);
    const cy = Math.floor(y / this.cellSize);
    const k = this._key(cx, cy);
    let bucket = this.grid.get(k);
    if (!bucket) {
      bucket = [];
      this.grid.set(k, bucket);
    }
    bucket.push(x, y);
  }
}

/**
 * Analyzes an HTMLImageElement and converts it into a choreographed 3-layer drone formation
 * plus calligraphic name drones, launch grid positions, and 3D Fibonacci globe coordinates.
 */
export function analyzePhotoAndBuildDrones(img, W, H, horizon, nameStr, options = {}) {
  const topSafeOffset = typeof options.topSafeOffset === 'number' ? options.topSafeOffset : H * 0.025;
  const bottomSafeMargin =
    typeof options.bottomSafeMargin === 'number'
      ? options.bottomSafeMargin
      : H * (W > H ? 0.14 : 0.11);
  const analysisWidth = typeof options.analysisWidth === 'number' ? options.analysisWidth : 480;

  function runSegmentationAndFace(cropX, cropY, cropW, cropH) {
    const targetW = analysisWidth;
    const targetH = Math.max(40, Math.round((cropH / cropW) * targetW));
    const off = document.createElement('canvas');
    off.width = targetW;
    off.height = targetH;
    const octx = off.getContext('2d', { willReadFrequently: true });
    octx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, targetW, targetH);

    const imgData = octx.getImageData(0, 0, targetW, targetH);
    const data = imgData.data;
    const totalPx = targetW * targetH;

    // Sample top 3 rows and outer 3 columns of upper 62% for background estimation
    const bgSamples = [];
    const upperRows = Math.floor(targetH * 0.62);
    for (let y = 0; y < targetH; y++) {
      for (let x = 0; x < targetW; x++) {
        const isTop = y < 3;
        const isOuterSide = y < upperRows && (x < 3 || x >= targetW - 3);
        if (isTop || isOuterSide) {
          const idx = (y * targetW + x) * 4;
          if (data[idx + 3] >= 128) {
            bgSamples.push([data[idx], data[idx + 1], data[idx + 2]]);
          }
        }
      }
    }

    let clusters = [];
    if (bgSamples.length >= 4) {
      for (let k = 0; k < 4; k++) {
        const s = bgSamples[Math.floor((k / 4) * bgSamples.length)];
        clusters.push([s[0], s[1], s[2]]);
      }
      const counts = new Int32Array(4);
      const sums = [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ];
      for (let iter = 0; iter < 10; iter++) {
        counts.fill(0);
        for (let k = 0; k < 4; k++) {
          sums[k][0] = 0;
          sums[k][1] = 0;
          sums[k][2] = 0;
        }
        for (let i = 0; i < bgSamples.length; i++) {
          const p = bgSamples[i];
          let bestK = 0;
          let bestD = Infinity;
          for (let k = 0; k < 4; k++) {
            const dr = p[0] - clusters[k][0];
            const dg = p[1] - clusters[k][1];
            const db = p[2] - clusters[k][2];
            const d = dr * dr + dg * dg + db * db;
            if (d < bestD) {
              bestD = d;
              bestK = k;
            }
          }
          counts[bestK]++;
          sums[bestK][0] += p[0];
          sums[bestK][1] += p[1];
          sums[bestK][2] += p[2];
        }
        for (let k = 0; k < 4; k++) {
          if (counts[k] > 0) {
            clusters[k][0] = sums[k][0] / counts[k];
            clusters[k][1] = sums[k][1] / counts[k];
            clusters[k][2] = sums[k][2] / counts[k];
          }
        }
      }
      const validClusters = [];
      for (let k = 0; k < 4; k++) {
        if (counts[k] >= bgSamples.length * 0.1) {
          validClusters.push(clusters[k]);
        }
      }
      if (validClusters.length > 0) clusters = validClusters;
    } else {
      clusters = [[0, 0, 0]];
    }

    function calcBgDist(r, g, b) {
      let best = Infinity;
      for (let k = 0; k < clusters.length; k++) {
        const dr = r - clusters[k][0];
        const dg = g - clusters[k][1];
        const db = b - clusters[k][2];
        const d = Math.sqrt(dr * dr + dg * dg + db * db);
        if (d < best) best = d;
      }
      return best;
    }

    const sampleDists = new Float32Array(bgSamples.length);
    for (let i = 0; i < bgSamples.length; i++) {
      sampleDists[i] = calcBgDist(bgSamples[i][0], bgSamples[i][1], bgSamples[i][2]);
    }
    const spread = percentile(sampleDists, 0.85);
    const tol = clamp(spread * 1.6 + 16, 24, 72);

    const bgDistMap = new Float32Array(totalPx);
    for (let i = 0; i < totalPx; i++) {
      const idx = i * 4;
      bgDistMap[i] = data[idx + 3] < 128 ? 0 : calcBgDist(data[idx], data[idx + 1], data[idx + 2]);
    }

    function floodFillBackground(ovalCx, ovalCy, ovalRx, ovalRy) {
      const isBg = new Uint8Array(totalPx);
      const queue = new Int32Array(totalPx);
      let head = 0;
      let tail = 0;

      function tryPush(x, y) {
        if (x < 0 || x >= targetW || y < 0 || y >= targetH) return;
        const p = y * targetW + x;
        if (isBg[p]) return;
        const alpha = data[p * 4 + 3];
        if (alpha >= 128) {
          const nx = (x - ovalCx) / ovalRx;
          const ny = (y - ovalCy) / ovalRy;
          if (nx * nx + ny * ny <= 1.0) return;
          if (bgDistMap[p] >= tol) return;
        }
        isBg[p] = 1;
        queue[tail++] = p;
      }

      for (let x = 0; x < targetW; x++) {
        tryPush(x, 0);
        tryPush(x, targetH - 1);
      }
      for (let y = 0; y < targetH; y++) {
        tryPush(0, y);
        tryPush(targetW - 1, y);
      }

      while (head < tail) {
        const p = queue[head++];
        const x = p % targetW;
        const y = (p - x) / targetW;
        if (x > 0) tryPush(x - 1, y);
        if (x + 1 < targetW) tryPush(x + 1, y);
        if (y > 0) tryPush(x, y - 1);
        if (y + 1 < targetH) tryPush(x, y + 1);
      }

      const visited = new Uint8Array(totalPx);
      const compQueue = new Int32Array(totalPx);
      let bestComp = null;
      let bestSize = 0;

      for (let i = 0; i < totalPx; i++) {
        if (isBg[i] || visited[i]) continue;
        let cHead = 0;
        let cTail = 0;
        visited[i] = 1;
        compQueue[cTail++] = i;
        while (cHead < cTail) {
          const cur = compQueue[cHead++];
          const cx = cur % targetW;
          const cy = (cur - cx) / targetW;
          if (cx > 0 && !isBg[cur - 1] && !visited[cur - 1]) {
            visited[cur - 1] = 1;
            compQueue[cTail++] = cur - 1;
          }
          if (cx + 1 < targetW && !isBg[cur + 1] && !visited[cur + 1]) {
            visited[cur + 1] = 1;
            compQueue[cTail++] = cur + 1;
          }
          if (cy > 0 && !isBg[cur - targetW] && !visited[cur - targetW]) {
            visited[cur - targetW] = 1;
            compQueue[cTail++] = cur - targetW;
          }
          if (cy + 1 < targetH && !isBg[cur + targetW] && !visited[cur + targetW]) {
            visited[cur + targetW] = 1;
            compQueue[cTail++] = cur + targetW;
          }
        }
        if (cTail > bestSize) {
          bestSize = cTail;
          bestComp = compQueue.slice(0, cTail);
        }
      }

      const subjectMask = new Uint8Array(totalPx);
      if (bestComp) {
        for (let i = 0; i < bestComp.length; i++) {
          subjectMask[bestComp[i]] = 1;
        }
      }
      return { subjectMask, subjectCount: bestSize };
    }

    let seg = floodFillBackground(
      targetW * 0.5,
      targetH * 0.42,
      targetW * 0.13,
      targetH * 0.18
    );
    const ratio = seg.subjectCount / totalPx;
    let fallbackMask = ratio < 0.05 || ratio > 0.92;
    if (fallbackMask) {
      seg.subjectMask.fill(1);
    }

    let colorSpreadSum = 0;
    let subjPxCount = 0;
    for (let i = 0; i < totalPx; i++) {
      if (!seg.subjectMask[i]) continue;
      const idx = i * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      colorSpreadSum += Math.max(r, g, b) - Math.min(r, g, b);
      subjPxCount++;
    }
    const meanChroma = subjPxCount > 0 ? colorSpreadSum / subjPxCount : 0;
    const isGrayscale = meanChroma < 16;

    const skinCand = new Uint8Array(totalPx);
    const lumas = [];
    let subjMinY = targetH;
    let subjMaxY = 0;
    for (let y = 0; y < targetH; y++) {
      for (let x = 0; x < targetW; x++) {
        const p = y * targetW + x;
        if (!seg.subjectMask[p]) continue;
        if (y < subjMinY) subjMinY = y;
        if (y > subjMaxY) subjMaxY = y;
        const idx = p * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const Y = 0.299 * r + 0.587 * g + 0.114 * b;
        if (!isGrayscale) {
          const Cb = 128 - 0.1687 * r - 0.3313 * g + 0.5 * b;
          const Cr = 128 + 0.5 * r - 0.4187 * g - 0.0813 * b;
          if (Y > 30 && Cr > 136 && Cr < 178 && Cb > 80 && Cb < 132 && r > b) {
            skinCand[p] = 1;
            lumas.push(Y);
          }
        } else if (y < targetH * 0.7) {
          lumas.push(Y);
        }
      }
    }

    const skinMask = new Uint8Array(totalPx);
    if (!isGrayscale) {
      const p90 = percentile(lumas, 0.9);
      const thresh = 0.55 * p90;
      for (let i = 0; i < totalPx; i++) {
        if (!skinCand[i]) continue;
        const idx = i * 4;
        const Y = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
        if (Y > thresh) skinMask[i] = 1;
      }
    } else {
      const p62 = percentile(lumas, 0.62);
      for (let y = 0; y < Math.floor(targetH * 0.7); y++) {
        for (let x = 0; x < targetW; x++) {
          const p = y * targetW + x;
          if (!seg.subjectMask[p]) continue;
          const idx = p * 4;
          const Y = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
          if (Y > p62) skinMask[p] = 1;
        }
      }
    }

    const minBlobSize = Math.max(30, Math.floor(totalPx * 0.0004));
    const bVis = new Uint8Array(totalPx);
    const bQueue = new Int32Array(totalPx);
    const subjSpanY = Math.max(1, subjMaxY - subjMinY);

    let bestScore = -1;
    let bestBlobPixels = null;

    for (let i = 0; i < totalPx; i++) {
      if (!skinMask[i] || bVis[i]) continue;
      let qh = 0;
      let qt = 0;
      bVis[i] = 1;
      bQueue[qt++] = i;

      let minX = targetW;
      let maxX = 0;
      let minY = targetH;
      let maxY = 0;
      let touchesEdge = false;
      let sumX = 0;

      while (qh < qt) {
        const cur = bQueue[qh++];
        const cx = cur % targetW;
        const cy = (cur - cx) / targetW;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;
        if (cx === 0 || cx === targetW - 1 || cy === 0 || cy === targetH - 1) {
          touchesEdge = true;
        }
        sumX += cx;

        if (cx > 0 && skinMask[cur - 1] && !bVis[cur - 1]) {
          bVis[cur - 1] = 1;
          bQueue[qt++] = cur - 1;
        }
        if (cx + 1 < targetW && skinMask[cur + 1] && !bVis[cur + 1]) {
          bVis[cur + 1] = 1;
          bQueue[qt++] = cur + 1;
        }
        if (cy > 0 && skinMask[cur - targetW] && !bVis[cur - targetW]) {
          bVis[cur - targetW] = 1;
          bQueue[qt++] = cur - targetW;
        }
        if (cy + 1 < targetH && skinMask[cur + targetW] && !bVis[cur + targetW]) {
          bVis[cur + targetW] = 1;
          bQueue[qt++] = cur + targetW;
        }
      }

      if (qt < minBlobSize) continue;

      const bw = Math.max(1, maxX - minX + 1);
      const bh = Math.max(1, maxY - minY + 1);
      const aspect = bh / bw;
      const fillRatio = qt / (bw * bh);

      const aspectScore = aspect >= 0.7 && aspect <= 3.0 ? 1.0 : 0.35;
      const fillScore = fillRatio > 0.4 ? 1.0 : fillRatio > 0.25 ? 0.6 : 0.3;
      const shapeScore = aspectScore * fillScore;
      const edgePen = touchesEdge ? 0.12 : 1.0;
      const sizePen = qt > totalPx * 0.25 ? 0.1 : 1.0;

      const meanX = sumX / qt;
      const centrality = Math.max(0.2, 1.0 - Math.abs(meanX - targetW * 0.5) / (targetW * 0.65));
      const topCloseness = Math.max(0.25, 1.0 - clamp((minY - subjMinY) / subjSpanY, 0, 1));

      const score = Math.sqrt(qt) * shapeScore * edgePen * sizePen * centrality * topCloseness;
      if (score > bestScore) {
        bestScore = score;
        bestBlobPixels = bQueue.slice(0, qt);
      }
    }

    let faceBox = null;
    if (bestBlobPixels && bestBlobPixels.length > 0) {
      let bMinY = targetH;
      let bMaxY = 0;
      for (let i = 0; i < bestBlobPixels.length; i++) {
        const y = Math.floor(bestBlobPixels[i] / targetW);
        if (y < bMinY) bMinY = y;
        if (y > bMaxY) bMaxY = y;
      }
      const blobH = Math.max(1, bMaxY - bMinY + 1);
      const topRowsEnd = bMinY + Math.max(1, Math.floor(blobH * 0.45));

      const rowMinX = new Int32Array(targetH).fill(targetW);
      const rowMaxX = new Int32Array(targetH).fill(-1);
      for (let i = 0; i < bestBlobPixels.length; i++) {
        const p = bestBlobPixels[i];
        const x = p % targetW;
        const y = (p - x) / targetW;
        if (y <= topRowsEnd) {
          if (x < rowMinX[y]) rowMinX[y] = x;
          if (x > rowMaxX[y]) rowMaxX[y] = x;
        }
      }

      const widths = [];
      let sumMidX = 0;
      let rowCount = 0;
      for (let y = bMinY; y <= topRowsEnd; y++) {
        if (rowMaxX[y] >= rowMinX[y]) {
          widths.push(rowMaxX[y] - rowMinX[y] + 1);
          sumMidX += (rowMinX[y] + rowMaxX[y]) * 0.5;
          rowCount++;
        }
      }

      const faceW = Math.max(16, percentile(widths, 0.7));
      const faceH = 1.32 * faceW;
      const faceCx = rowCount > 0 ? sumMidX / rowCount : targetW * 0.5;
      const faceTop = Math.max(0, bMinY - 0.08 * faceW);
      const faceCy = faceTop + faceH * 0.5;

      faceBox = {
        x: faceCx - faceW * 0.5,
        y: faceTop,
        w: faceW,
        h: faceH,
        cx: faceCx,
        cy: faceCy,
        rx: faceW * 0.5 * 1.06,
        ry: faceH * 0.5 * 1.06,
      };
    } else {
      const faceW = targetW * 0.34;
      const faceH = 1.32 * faceW;
      const faceCx = targetW * 0.5;
      const faceCy = targetH * 0.36;
      faceBox = {
        x: faceCx - faceW * 0.5,
        y: faceCy - faceH * 0.5,
        w: faceW,
        h: faceH,
        cx: faceCx,
        cy: faceCy,
        rx: faceW * 0.5 * 1.06,
        ry: faceH * 0.5 * 1.06,
      };
    }

    if (!fallbackMask) {
      const seg2 = floodFillBackground(
        faceBox.cx,
        faceBox.cy,
        faceBox.rx * 1.2,
        faceBox.ry * 1.2
      );
      const r2 = seg2.subjectCount / totalPx;
      if (r2 >= 0.05 && r2 <= 0.92) {
        seg = seg2;
      } else {
        fallbackMask = true;
      }
    }

    return {
      targetW,
      targetH,
      data,
      subjectMask: seg.subjectMask,
      fallbackMask,
      faceBox,
    };
  }

  let res = runSegmentationAndFace(0, 0, img.naturalWidth, img.naturalHeight);

  if (res.faceBox.h / res.targetH < 0.24 && res.faceBox.w / res.targetW < 0.26) {
    const scaleToOrigX = img.naturalWidth / res.targetW;
    const scaleToOrigY = img.naturalHeight / res.targetH;
    const origFaceW = res.faceBox.w * scaleToOrigX;
    const origFaceH = res.faceBox.h * scaleToOrigY;
    const origFaceCx = res.faceBox.cx * scaleToOrigX;
    const origFaceTop = res.faceBox.y * scaleToOrigY;

    const newCropW = Math.min(img.naturalWidth, origFaceW * 3.6);
    const newCropH = Math.min(img.naturalHeight, origFaceH * 3.3);
    const newCropX = clamp(origFaceCx - newCropW * 0.5, 0, img.naturalWidth - newCropW);
    const newCropY = clamp(origFaceTop - origFaceH * 0.75, 0, img.naturalHeight - newCropH);

    if (newCropW >= 40 && newCropH >= 40) {
      res = runSegmentationAndFace(newCropX, newCropY, newCropW, newCropH);
    }
  }

  const AW = res.targetW;
  const AH = res.targetH;
  const totalPx = AW * AH;
  const data = res.data;
  const face = res.faceBox;

  const subjectWeight = new Float32Array(totalPx);
  if (!res.fallbackMask) {
    for (let i = 0; i < totalPx; i++) {
      subjectWeight[i] = res.subjectMask[i] ? 1.0 : 0.0;
    }
  } else {
    const hsCx = face.cx;
    const hsCy = face.cy + face.h * 0.42;
    const hsRx = Math.max(AW * 0.34, face.w * 1.45);
    const hsRy = Math.max(AH * 0.44, face.h * 1.55);
    for (let y = 0; y < AH; y++) {
      for (let x = 0; x < AW; x++) {
        const nx = (x - hsCx) / hsRx;
        const ny = (y - hsCy) / hsRy;
        const d = Math.sqrt(nx * nx + ny * ny);
        subjectWeight[y * AW + x] = 1.0 - smoothstep((d - 0.78) / 0.24);
      }
    }
  }

  // Raw exposure normalization across active foreground region
  const rawBust = new Uint8Array(totalPx);
  const subjL = [];
  const rawL = new Float32Array(totalPx);
  for (let y = 0; y < AH; y++) {
    for (let x = 0; x < AW; x++) {
      const p = y * AW + x;
      const idx = p * 4;
      const l = (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]) / 255;
      rawL[p] = l;
      if (subjectWeight[p] > 0.15 && y < AH * 0.94) {
        rawBust[p] = 1;
        subjL.push(l);
      }
    }
  }

  const p2 = percentile(subjL, 0.02);
  const p985 = Math.max(p2 + 0.05, percentile(subjL, 0.985));

  const faceStretchedL = [];
  for (let y = 0; y < AH; y++) {
    for (let x = 0; x < AW; x++) {
      const p = y * AW + x;
      if (!rawBust[p]) continue;
      const nx = (x - face.cx) / face.rx;
      const ny = (y - face.cy) / face.ry;
      if (nx * nx + ny * ny <= 1.0) {
        faceStretchedL.push(clamp((rawL[p] - p2) / (p985 - p2), 0.001, 1.0));
      }
    }
  }
  const f60 = clamp(percentile(faceStretchedL, 0.6), 0.08, 0.92);
  const gamma = Math.log(0.66) / Math.log(f60);

  const normRGB = new Float32Array(totalPx * 3);
  const normL = new Float32Array(totalPx);
  const normSat = new Float32Array(totalPx);

  for (let i = 0; i < totalPx; i++) {
    const idx = i * 4;
    const oldL = Math.max(0.004, rawL[i]);
    const stretched = clamp((rawL[i] - p2) / (p985 - p2), 0, 1);
    const newL = Math.pow(stretched, gamma);
    normL[i] = newL;

    const scaleFactor = newL / oldL;
    const nr = clamp(data[idx] * scaleFactor, 0, 255);
    const ng = clamp(data[idx + 1] * scaleFactor, 0, 255);
    const nb = clamp(data[idx + 2] * scaleFactor, 0, 255);
    normRGB[i * 3] = nr;
    normRGB[i * 3 + 1] = ng;
    normRGB[i * 3 + 2] = nb;

    const mx = Math.max(nr, ng, nb);
    const mn = Math.min(nr, ng, nb);
    normSat[i] = mx > 0 ? (mx - mn) / mx : 0;
  }

  // Dual-Eye Sclera-Bracketed Iris Detector for tilt-aligned facial precision
  let detectedLeftEye = null;
  let detectedRightEye = null;
  {
    const off1 = Math.max(3, Math.round(face.w * 0.036));
    const off2 = Math.max(7, Math.round(face.w * 0.115));
    const cheekOff1 = Math.max(4, Math.round(face.w * 0.08));
    const cheekOff2 = Math.max(9, Math.round(face.w * 0.23));
    const sy0 = Math.max(3, Math.floor(face.y + face.h * 0.10));
    const sy1 = Math.min(AH - cheekOff2 - 2, Math.ceil(face.y + face.h * 0.56));

    const findBestEye = (rx0, rx1) => {
      const ix0 = Math.max(off2 + 2, Math.floor(rx0));
      const ix1 = Math.min(AW - off2 - 3, Math.ceil(rx1));
      let bestScore = -1;
      let best = null;
      for (let y = sy0; y <= sy1; y++) {
        for (let x = ix0; x <= ix1; x++) {
          let coreSum = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              coreSum += normL[(y + dy) * AW + (x + dx)];
            }
          }
          const coreL = coreSum / 9;
          if (coreL > 0.40) continue;

          // Bright warm cheek directly underneath separates eye iris from dark beanie/hair
          let cheekSum = 0;
          let cheekCnt = 0;
          for (let cy = y + cheekOff1; cy <= y + cheekOff2; cy++) {
            for (let cx = x - 3; cx <= x + 3; cx++) {
              if (cx < 0 || cx >= AW) continue;
              const cp = cy * AW + cx;
              if (rawBust[cp]) {
                cheekSum += normL[cp];
                cheekCnt++;
              }
            }
          }
          if (cheekCnt < 6) continue;
          const cheekL = cheekSum / cheekCnt;
          if (cheekL < coreL + 0.14) continue;

          // Low-saturation bright sclera flanking left AND right of the dark iris
          let lSclMax = 0;
          let rSclMax = 0;
          for (let dy = -2; dy <= 2; dy++) {
            const yy = y + dy;
            for (let d = off1; d <= off2; d++) {
              const lp = yy * AW + (x - d);
              const lw = normL[lp] * Math.max(0.22, 1.0 - normSat[lp] * 1.8);
              if (lw > lSclMax) lSclMax = lw;
              const rp = yy * AW + (x + d);
              const rw = normL[rp] * Math.max(0.22, 1.0 - normSat[rp] * 1.8);
              if (rw > rSclMax) rSclMax = rw;
            }
          }
          if (Math.min(lSclMax, rSclMax) < 0.16) continue;

          const darkness = cheekL - coreL;
          const scleraScore = 0.35 * (lSclMax + rSclMax) + 1.4 * Math.min(lSclMax, rSclMax);
          const sc = darkness * scleraScore;
          if (sc > bestScore) {
            bestScore = sc;
            best = { x, y, coreL, score: sc };
          }
        }
      }
      return best;
    };

    const candL = findBestEye(face.cx - face.w * 0.50, face.cx - face.w * 0.08);
    const candR = findBestEye(face.cx + face.w * 0.08, face.cx + face.w * 0.62);
    if (candL && candR) {
      const dist = Math.hypot(candR.x - candL.x, candR.y - candL.y);
      const dyAbs = Math.abs(candR.y - candL.y);
      if (dist >= face.w * 0.34 && dist <= face.w * 0.90 && dyAbs <= dist * 0.45) {
        detectedLeftEye = candL;
        detectedRightEye = candR;
      }
    }
  }

  const hasEyes = Boolean(detectedLeftEye && detectedRightEye);
  const eyeMidX = hasEyes ? (detectedLeftEye.x + detectedRightEye.x) * 0.5 : face.cx;
  const eyeMidY = hasEyes ? (detectedLeftEye.y + detectedRightEye.y) * 0.5 : face.y + face.h * 0.34;
  const ipd = hasEyes
    ? Math.hypot(detectedRightEye.x - detectedLeftEye.x, detectedRightEye.y - detectedLeftEye.y)
    : face.w * 0.44;
  const cosT = hasEyes ? (detectedRightEye.x - detectedLeftEye.x) / ipd : 1;
  const sinT = hasEyes ? (detectedRightEye.y - detectedLeftEye.y) / ipd : 0;

  if (hasEyes) {
    face.cx = eyeMidX - sinT * ipd * 0.46;
    face.cy = eyeMidY + cosT * ipd * 0.46;
    face.w = ipd * 1.92;
    face.h = ipd * 1.84;
    face.rx = face.w * 0.5;
    face.ry = face.h * 0.5;
    face.x = face.cx - face.rx;
    face.y = face.cy - face.ry;
  }

  const toFaceAxes = (px, py) => {
    const dx = px - eyeMidX;
    const dy = py - eyeMidY;
    return {
      ux: (dx * cosT + dy * sinT) / ipd,
      uy: (-dx * sinT + dy * cosT) / ipd,
    };
  };

  const fromFaceAxes = (ux, uy) => ({
    px: eyeMidX + (ux * cosT - uy * sinT) * ipd,
    py: eyeMidY + (ux * sinT + uy * cosT) * ipd,
  });

  // Sculpt a coherent, symmetrical bust boundary (no straggly jagged hair spikes at bottom)
  const bustMask = new Uint8Array(totalPx);
  const bustCutY = Math.min(AH * 0.915, face.y + face.h * 1.48);
  const shoulderStartY = face.y + face.h * 0.65;
  const maxBustHalfW = Math.max(face.w * 0.96, AW * 0.25);

  for (let y = 0; y < AH; y++) {
    for (let x = 0; x < AW; x++) {
      const p = y * AW + x;
      if (!rawBust[p]) continue;
      const dxBust = (x - face.cx) / maxBustHalfW;
      const maxY = bustCutY - AH * 0.055 * dxBust * dxBust;
      if (y >= maxY) continue;
      if (y > shoulderStartY && Math.abs(x - face.cx) > maxBustHalfW * 1.15) continue;
      bustMask[p] = 1;
    }
  }

  // Tight bounding box around active coherent bust for maximum crisp sky presence
  let sMinX = AW;
  let sMaxX = 0;
  let sMinY = AH;
  let sMaxY = 0;
  for (let y = 0; y < AH; y++) {
    for (let x = 0; x < AW; x++) {
      if (!bustMask[y * AW + x]) continue;
      if (x < sMinX) sMinX = x;
      if (x > sMaxX) sMaxX = x;
      if (y < sMinY) sMinY = y;
      if (y > sMaxY) sMaxY = y;
    }
  }
  if (sMaxX <= sMinX || sMaxY <= sMinY) {
    sMinX = 0;
    sMaxX = AW - 1;
    sMinY = 0;
    sMaxY = AH - 1;
  }
  const activeW = sMaxX - sMinX + 1;
  const activeH = sMaxY - sMinY + 1;
  const activeMidX = (sMinX + sMaxX) * 0.5;

  let sumFaceR = 0;
  let sumFaceG = 0;
  let sumFaceB = 0;
  let sumFaceL = 0;
  let centerCount = 0;
  for (let y = 0; y < AH; y++) {
    for (let x = 0; x < AW; x++) {
      const p = y * AW + x;
      if (!bustMask[p]) continue;
      const { ux, uy } = toFaceAxes(x, y);
      if ((ux / 0.48) ** 2 + ((uy - 0.45) / 0.48) ** 2 <= 1.0) {
        sumFaceR += normRGB[p * 3];
        sumFaceG += normRGB[p * 3 + 1];
        sumFaceB += normRGB[p * 3 + 2];
        sumFaceL += normL[p];
        centerCount++;
      }
    }
  }

  const avgFaceR = centerCount > 0 ? sumFaceR / centerCount : 210;
  const avgFaceG = centerCount > 0 ? sumFaceG / centerCount : 170;
  const avgFaceB = centerCount > 0 ? sumFaceB / centerCount : 145;
  const avgFaceL = centerCount > 0 ? sumFaceL / centerCount : 0.62;
  const FACE_L = Math.max(0.3, avgFaceL);

  const isSkinMap = new Uint8Array(totalPx);
  const inFaceOval = new Uint8Array(totalPx);
  let skinArea = 0;

  for (let y = 0; y < AH; y++) {
    for (let x = 0; x < AW; x++) {
      const p = y * AW + x;
      if (!bustMask[p]) continue;
      const nr = normRGB[p * 3];
      const ng = normRGB[p * 3 + 1];
      const nb = normRGB[p * 3 + 2];
      const dr = nr - avgFaceR;
      const dg = ng - avgFaceG;
      const db = nb - avgFaceB;
      const dist = Math.sqrt(dr * dr + dg * dg + db * db);
      // Cover both midtones AND sunlit cheekbone highlights seamlessly without gaps
      const isWarmLitCheek = nr > ng && ng > nb && dist < 88 && normL[p] > 0.50 * avgFaceL;
      if ((dist < 64 || isWarmLitCheek) && normL[p] > 0.52 * avgFaceL) {
        isSkinMap[p] = 1;
      }

      const { ux, uy } = toFaceAxes(x, y);
      const ovalDist2 = (ux / 1.03) ** 2 + ((uy - 0.52) / 0.94) ** 2;
      // Preserve dark beanie brim edge crisp above brows instead of pulling hat brim into face skin
      const insideOval = ovalDist2 <= 1.0 && (uy >= -0.10 || normL[p] >= 0.22 || isSkinMap[p] === 1);
      if (insideOval) inFaceOval[p] = 1;

      if (insideOval || isSkinMap[p]) {
        skinArea++;
      }
    }
  }

  // Screen layout geometry (centered hero bust scaled crisply above calligraphy)
  const textH = nameStr ? Math.min(H * 0.06, W * 0.1) : 0;
  const gap = nameStr ? H * 0.022 : 0;
  const room = horizon - bottomSafeMargin;
  const scale = Math.max(0.1, Math.min((W * 0.9) / activeW, (room - textH - gap) / activeH));
  const portraitW = activeW * scale;
  const portraitH = activeH * scale;
  const spare = room - portraitH - gap - textH;
  const screenPortraitTop = Math.max(topSafeOffset, W > H ? spare - H * 0.025 : spare * 0.45);
  const portraitLeft = W * 0.5 - activeMidX * scale;
  const portraitTop = screenPortraitTop - sMinY * scale;

  const widthFactor = clamp(portraitW / 900, 0.65, 1.05);
  const sp = Math.max(
    3.5,
    Math.sqrt((Math.max(100, skinArea) * scale * scale) / (4400 * widthFactor))
  );
  const faceSp = Math.max(2.74, sp * 0.71);
  const nonSkinSp = Math.max(4.4, sp * 1.15);
  const rad = Math.max(1, Math.round((faceSp / scale) * 0.35));

  // Integral luminance table for 17x17 local contrast
  const integW = AW + 1;
  const integH = AH + 1;
  const integL = new Float64Array(integW * integH);
  for (let y = 0; y < AH; y++) {
    let rowSum = 0;
    for (let x = 0; x < AW; x++) {
      rowSum += normL[y * AW + x];
      integL[(y + 1) * integW + (x + 1)] = integL[y * integW + (x + 1)] + rowSum;
    }
  }

  function getLocalAvg17(px, py) {
    const cx = clamp(px, 0, AW - 1);
    const cy = clamp(py, 0, AH - 1);
    const x0 = Math.max(0, cx - 8);
    const y0 = Math.max(0, cy - 8);
    const x1 = Math.min(AW - 1, cx + 8);
    const y1 = Math.min(AH - 1, cy + 8);
    const count = (x1 - x0 + 1) * (y1 - y0 + 1);
    const sum =
      integL[(y1 + 1) * integW + (x1 + 1)] -
      integL[y0 * integW + (x1 + 1)] -
      integL[(y1 + 1) * integW + x0] +
      integL[y0 * integW + x0];
    return sum / count;
  }

  function samplePatch(px, py) {
    const cx = clamp(Math.round(px), 0, AW - 1);
    const cy = clamp(Math.round(py), 0, AH - 1);
    let sr = 0;
    let sg = 0;
    let sb = 0;
    let sl = 0;
    let count = 0;
    let skinCount = 0;

    for (let dy = -rad; dy <= rad; dy++) {
      const yy = cy + dy;
      if (yy < 0 || yy >= AH) continue;
      for (let dx = -rad; dx <= rad; dx++) {
        const xx = cx + dx;
        if (xx < 0 || xx >= AW) continue;
        const p = yy * AW + xx;
        sr += normRGB[p * 3];
        sg += normRGB[p * 3 + 1];
        sb += normRGB[p * 3 + 2];
        sl += normL[p];
        if (isSkinMap[p]) skinCount++;
        count++;
      }
    }

    if (count === 0) count = 1;
    const r = sr / count;
    const g = sg / count;
    const b = sb / count;
    const l = sl / count;
    const sharpIdx = cy * AW + cx;
    const sharpL = normL[sharpIdx];
    const sharpSat = normSat[sharpIdx];

    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const mx = Math.max(rn, gn, bn);
    const mn = Math.min(rn, gn, bn);
    const d = mx - mn;
    const sat = mx === 0 ? 0 : d / mx;
    let hue = 0;
    if (d > 0) {
      if (mx === rn) hue = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
      else if (mx === gn) hue = ((bn - rn) / d + 2) * 60;
      else hue = ((rn - gn) / d + 4) * 60;
    }

    return {
      cx,
      cy,
      r,
      g,
      b,
      l,
      sharpL,
      sharpSat,
      skinFrac: skinCount / count,
      isLip: (hue < 16 || hue > 334) && sat > 0.28,
    };
  }

  function computeDroneColor(r, g, b, l, mode, py = 0) {
    let cr = r * 1.28 + 20;
    let cg = g * 1.28 + 16;
    let cb = b * 1.28 + 20;

    const mean = (cr + cg + cb) / 3;
    cr = Math.max(0, mean + (cr - mean) * 1.38);
    cg = Math.max(0, mean + (cg - mean) * 1.38);
    cb = Math.max(0, mean + (cb - mean) * 1.38);

    const maxC = Math.max(1, cr, cg, cb);
    cr = (cr / maxC) * 255;
    cg = (cg / maxC) * 255;
    cb = (cb / maxC) * 255;

    if (mode === 'skin') {
      // Sculpted 3D facial modeling: warm glowing cheekbone/nose highlights vs rich deep jaw/socket shadows
      const tone = smoothstep((l - 0.12) / 0.78);
      const v = 0.26 + 0.74 * Math.pow(tone, 0.85);
      return {
        rgb: [
          Math.round(clamp(cr * v, 0, 255)),
          Math.round(clamp(cg * v, 0, 255)),
          Math.round(clamp(cb * v, 0, 255)),
        ],
        coreMix: 0.36,
        sizeMult: 0.78 + 0.26 * v,
      };
    }

    if (mode === 'contour') {
      // Crisp outer portrait rim glow so silhouette reads cleanly against deep sky
      const v = 0.70 + 0.26 * smoothstep((l - 0.08) / 0.65);
      const isUpperPom = py < face.y - face.h * 0.35;
      const tr = isUpperPom ? 242 : 210;
      const tg = isUpperPom ? 236 : 218;
      const tb = isUpperPom ? 232 : 242;
      return {
        rgb: [
          Math.round(clamp((cr * 0.45 + tr * 0.55) * v, 0, 255)),
          Math.round(clamp((cg * 0.45 + tg * 0.55) * v, 0, 255)),
          Math.round(clamp((cb * 0.45 + tb * 0.55) * v, 0, 255)),
        ],
        coreMix: 0.65,
        sizeMult: 0.96,
      };
    }

    // 'hair_beanie': dark knit beanie & hair with crisp silver cable-knit ridges so the glowing face remains hero
    const isPomPom = py < face.y - face.h * 0.38 && l > 0.28;
    const tone = smoothstep((l - 0.04) / 0.66);
    if (isPomPom) {
      const v = 0.56 + 0.40 * tone;
      return {
        rgb: [
          Math.round(clamp((cr * 0.5 + 126) * v, 0, 255)),
          Math.round(clamp((cg * 0.5 + 124) * v, 0, 255)),
          Math.round(clamp((cb * 0.5 + 130) * v, 0, 255)),
        ],
        coreMix: 0.65,
        sizeMult: 0.94,
      };
    }
    const v = 0.34 + 0.44 * tone;
    return {
      rgb: [
        Math.round(clamp((cr * 0.48 + 114) * v, 0, 255)),
        Math.round(clamp((cg * 0.50 + 118) * v, 0, 255)),
        Math.round(clamp((cb * 0.58 + 134) * v, 0, 255)),
      ],
      coreMix: 0.34,
      sizeMult: 0.84,
    };
  }

  const spatial = new SpatialHash(faceSp);
  const drones = [];

  const toScreenX = (px) => portraitLeft + px * scale;
  const toScreenY = (py) => portraitTop + py * scale;
  const bottomFadeAlpha = (py) =>
    0.42 + 0.58 * smoothstep((bustCutY - py) / Math.max(12, activeH * 0.16));

  // Dedicated micro-precision Eye Socket Reservation & Dual-Eye Builder (anatomical almond proportions)
  const isReservedEyeSocket = (px, py) => {
    if (!hasEyes) return false;
    const { ux, uy } = toFaceAxes(px, py);
    const lDist = ((ux + 0.50) / 0.145) ** 2 + (uy / 0.072) ** 2;
    const rDist = ((ux - 0.50) / 0.145) ** 2 + (uy / 0.072) ** 2;
    return lDist <= 1.0 || rDist <= 1.0;
  };

  if (hasEyes) {
    const buildCrispEye = (sideCenterUx) => {
      const eyePoint = (ux, uy, r, g, b, coreMix = 0.25, sizeMult = 0.84, eyelidOnly = false) => {
        const pt = fromFaceAxes(ux, uy);
        const sx = toScreenX(pt.px);
        const sy = toScreenY(pt.py);
        if (!eyelidOnly && spatial.hasWithin(sx, sy, faceSp * 0.62)) return;
        if (!eyelidOnly) spatial.insert(sx, sy);
        drones.push({
          tx: sx,
          ty: sy,
          px: pt.px,
          py: pt.py,
          r,
          g,
          b,
          coreMix,
          sizeMult,
          baseAlpha: 1.0,
          isFace: true,
          isHair: false,
          isEye: true,
          isEyelidOnly: eyelidOnly,
          isName: false,
        });
      };

      // Subtle muted warm-parchment sclera corners (zero stark white headlight dots)
      eyePoint(sideCenterUx - 0.095, 0.006, 186, 152, 128, 0.18, 0.78, false);
      eyePoint(sideCenterUx - 0.118, 0.010, 178, 146, 122, 0.16, 0.78, false);
      eyePoint(sideCenterUx + 0.095, 0.006, 186, 152, 128, 0.18, 0.78, false);
      eyePoint(sideCenterUx + 0.118, 0.010, 178, 146, 122, 0.16, 0.78, false);

      // Rich deep espresso-umber iris perimeter framing the dark central pupil
      eyePoint(sideCenterUx - 0.056, 0.014, 98, 66, 48, 0.14, 0.76, false);
      eyePoint(sideCenterUx + 0.056, 0.014, 98, 66, 48, 0.14, 0.76, false);
      eyePoint(sideCenterUx, 0.044, 108, 74, 54, 0.14, 0.76, false);

      // Balanced sculpted upper & lower eyelid rims preserving exact almond aperture shape
      eyePoint(sideCenterUx - 0.062, 0.064, Math.round(avgFaceR * 0.86), Math.round(avgFaceG * 0.84), Math.round(avgFaceB * 0.82), 0.30, 0.88, false);
      eyePoint(sideCenterUx, 0.068, Math.round(avgFaceR * 0.88), Math.round(avgFaceG * 0.86), Math.round(avgFaceB * 0.84), 0.32, 0.88, false);
      eyePoint(sideCenterUx + 0.062, 0.064, Math.round(avgFaceR * 0.86), Math.round(avgFaceG * 0.84), Math.round(avgFaceB * 0.82), 0.30, 0.88, false);
      eyePoint(sideCenterUx - 0.068, -0.066, Math.round(avgFaceR * 0.84), Math.round(avgFaceG * 0.80), Math.round(avgFaceB * 0.76), 0.28, 0.86, false);
      eyePoint(sideCenterUx, -0.072, Math.round(avgFaceR * 0.86), Math.round(avgFaceG * 0.82), Math.round(avgFaceB * 0.78), 0.30, 0.86, false);
      eyePoint(sideCenterUx + 0.068, -0.066, Math.round(avgFaceR * 0.84), Math.round(avgFaceG * 0.80), Math.round(avgFaceB * 0.76), 0.28, 0.86, false);

      // Blinking eyelid closure drones over the dark central iris/pupil
      eyePoint(sideCenterUx - 0.036, 0.0, Math.round(avgFaceR), Math.round(avgFaceG), Math.round(avgFaceB), 0.36, 0.90, true);
      eyePoint(sideCenterUx, 0.0, Math.round(avgFaceR), Math.round(avgFaceG), Math.round(avgFaceB), 0.36, 0.90, true);
      eyePoint(sideCenterUx + 0.036, 0.0, Math.round(avgFaceR), Math.round(avgFaceG), Math.round(avgFaceB), 0.36, 0.90, true);
    };

    buildCrispEye(-0.50);
    buildCrispEye(+0.50);
  }

  // LAYER 1: Clean outer portrait silhouette contour
  const edgeCandidates = [];
  for (let y = 1; y < AH - 1; y++) {
    for (let x = 1; x < AW - 1; x++) {
      const p = y * AW + x;
      if (!bustMask[p]) continue;

      const dxBust = (x - face.cx) / maxBustHalfW;
      const curveY = bustCutY - AH * 0.055 * dxBust * dxBust;
      if (y >= curveY - 3) continue;

      let nx = 0;
      let ny = 0;
      let isRealEdge = false;
      if (subjectWeight[p - 1] <= 0.15) {
        nx += 1;
        isRealEdge = true;
      }
      if (subjectWeight[p + 1] <= 0.15) {
        nx -= 1;
        isRealEdge = true;
      }
      if (subjectWeight[p - AW] <= 0.15) {
        ny += 1;
        isRealEdge = true;
      }
      if (subjectWeight[p + AW] <= 0.15) {
        ny -= 1;
        isRealEdge = true;
      }

      if (isRealEdge) {
        const nLen = Math.hypot(nx, ny) || 1;
        edgeCandidates.push({
          x,
          y,
          inx: nx / nLen,
          iny: ny / nLen,
          isJaw: false,
        });
      }
    }
  }

  edgeCandidates.sort(
    (a, b) => Math.atan2(a.y - face.cy, a.x - face.cx) - Math.atan2(b.y - face.cy, b.x - face.cx)
  );

  for (let i = 0; i < edgeCandidates.length; i++) {
    const ec = edgeCandidates[i];
    const sx = toScreenX(ec.x);
    const sy = toScreenY(ec.y);
    if (spatial.hasWithin(sx, sy, 0.96 * sp)) continue;

    const inX = clamp(ec.x + ec.inx * 2.0 * rad, 0, AW - 1);
    const inY = clamp(ec.y + ec.iny * 2.0 * rad, 0, AH - 1);
    const patch = samplePatch(inX, inY);
    const pIdx = Math.round(inY) * AW + Math.round(inX);
    const isSkin = Boolean(inFaceOval[pIdx] || isSkinMap[pIdx]);
    const styled = computeDroneColor(patch.r, patch.g, patch.b, patch.l, isSkin ? 'skin' : 'contour', ec.y);

    spatial.insert(sx, sy);
    drones.push({
      tx: sx,
      ty: sy,
      px: ec.x,
      py: ec.y,
      r: styled.rgb[0],
      g: styled.rgb[1],
      b: styled.rgb[2],
      coreMix: styled.coreMix,
      sizeMult: styled.sizeMult,
      baseAlpha: bottomFadeAlpha(ec.y),
      isFace: Boolean(inFaceOval[ec.y * AW + ec.x]),
      isHair: !inFaceOval[ec.y * AW + ec.x] && !isSkin && patch.l < 0.55,
      isEye: false,
      isEyelidOnly: false,
      isName: false,
    });
  }

  // LAYER 2: High-precision 3D sculpted skin hex grid fill (seamless oval with zero arc scars)
  const faceRowStep = faceSp * 0.866;
  const minSy = Math.floor(toScreenY(sMinY));
  const maxSy = Math.ceil(toScreenY(sMaxY));
  const minSx = Math.floor(toScreenX(sMinX));
  const maxSx = Math.ceil(toScreenX(sMaxX));

  let rowIdx = 0;
  for (let sy = minSy; sy <= maxSy; sy += faceRowStep, rowIdx++) {
    const offsetX = rowIdx % 2 === 1 ? faceSp * 0.5 : 0;
    for (let sx = minSx + offsetX; sx <= maxSx; sx += faceSp) {
      const px = (sx - portraitLeft) / scale;
      const py = (sy - portraitTop) / scale;
      const ix = Math.round(px);
      const iy = Math.round(py);
      if (ix < 0 || ix >= AW || iy < 0 || iy >= AH) continue;

      const p = iy * AW + ix;
      if (!bustMask[p]) continue;

      const inOval = inFaceOval[p] === 1;
      const patch = samplePatch(px, py);
      const { ux: oux, uy: ouy } = toFaceAxes(px, py);
      const ovalDist2 = (oux / 1.03) ** 2 + ((ouy - 0.52) / 0.94) ** 2;
      const isWarmSkinPixel = isSkinMap[p] === 1 || (patch.skinFrac > 0.38 && patch.r > patch.b * 1.03);
      // Guard blue-black outer hair overlaps at lower-right/lower-left jaw edge, never sunlit cheeks
      const isBlueDarkBorder =
        ovalDist2 > 0.72 && (patch.b >= patch.r * 0.94 || (patch.l < 0.24 && ouy > 0.45));
      const isSkinSpot = isWarmSkinPixel || (inOval && !isBlueDarkBorder);
      if (!isSkinSpot) continue;

      // Upper face/cheeks stay seamless at faceSp; lower neck uses wider sp
      const inUpperBustFace = inOval || ouy <= 1.48;
      const reqDist = inUpperBustFace ? 0.62 * faceSp : 0.72 * sp;
      if (spatial.hasWithin(sx, sy, reqDist)) continue;

      if (isReservedEyeSocket(px, py)) continue;

      const localAvg = getLocalAvg17(ix, iy);
      const { ux, uy } = toFaceAxes(px, py);

      // Fine sculpted eyebrows & deep nostril/mouth shadow crevices (no thick hole punching)
      const inBrowBand =
        inOval && uy >= -0.25 && uy <= -0.105 && Math.abs(ux) >= 0.20 && Math.abs(ux) <= 0.80;
      const inNoseCreatBand =
        inOval && uy >= 0.40 && uy <= 0.64 && Math.abs(ux) <= 0.23 && Math.abs(ux) >= 0.07;
      const inMouthCreviceBand =
        inOval && uy >= 0.76 && uy <= 1.13 && Math.abs(ux) <= 0.41;

      const isDarkBrow = inBrowBand && patch.sharpL < Math.min(localAvg * 0.68, FACE_L * 0.54);
      const isDarkNostril = inNoseCreatBand && patch.sharpL < localAvg * 0.58;
      const isDarkSmilePart =
        inMouthCreviceBand && !patch.isLip && patch.sharpL < localAvg * 0.57;

      if (isDarkBrow || isDarkNostril || isDarkSmilePart) {
        continue;
      }

      const isTeethHighlight =
        inOval &&
        uy >= 0.78 &&
        uy <= 1.11 &&
        Math.abs(ux) <= 0.36 &&
        !patch.isLip &&
        patch.sharpSat < 0.34 &&
        patch.sharpL > Math.max(0.56, localAvg * 1.03);

      const styled = computeDroneColor(patch.r, patch.g, patch.b, patch.l, 'skin', py);
      let rgb = styled.rgb;
      let coreMix = styled.coreMix;
      let sizeMult = styled.sizeMult;

      if (isTeethHighlight) {
        const toothTone = smoothstep((patch.sharpL - 0.52) / 0.45);
        const tw = 0.72 + 0.28 * toothTone;
        rgb = [Math.round(252 * tw), Math.round(244 * tw), Math.round(232 * tw)];
        coreMix = 0.62 * toothTone;
        sizeMult = 0.90 + 0.10 * toothTone;
      } else if (patch.isLip && uy >= 0.72 && uy <= 1.22 && Math.abs(ux) <= 0.44) {
        rgb = [
          Math.round(clamp(rgb[0] * 1.12 + 18, 0, 255)),
          Math.round(clamp(rgb[1] * 0.88, 0, 255)),
          Math.round(clamp(rgb[2] * 0.94, 0, 255)),
        ];
        coreMix = 0.42;
      }

      spatial.insert(sx, sy);
      drones.push({
        tx: sx,
        ty: sy,
        px,
        py,
        r: rgb[0],
        g: rgb[1],
        b: rgb[2],
        coreMix,
        sizeMult,
        baseAlpha: bottomFadeAlpha(py),
        isFace: inOval,
        isHair: false,
        isEye: false,
        isEyelidOnly: false,
        isName: false,
      });
    }
  }

  // LAYER 3: Clean knit beanie cables, pom-pom & flowing hair lines (calibrated not to overpower face!)
  const blurL = new Float32Array(totalPx);
  for (let y = 0; y < AH; y++) {
    for (let x = 0; x < AW; x++) {
      let sum = 0;
      let cnt = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= AH) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= AW) continue;
          sum += normL[yy * AW + xx];
          cnt++;
        }
      }
      blurL[y * AW + x] = sum / cnt;
    }
  }

  const gradMag = new Float32Array(totalPx);
  const nonSkinGrads = [];
  for (let y = 1; y < AH - 1; y++) {
    for (let x = 1; x < AW - 1; x++) {
      const p = y * AW + x;
      if (!bustMask[p] || inFaceOval[p] || isSkinMap[p]) continue;
      const gx = blurL[p + 1] - blurL[p - 1];
      const gy = blurL[p + AW] - blurL[p - AW];
      const g = Math.hypot(gx, gy);
      gradMag[p] = g;
      nonSkinGrads.push(g);
    }
  }

  const gradCut = percentile(nonSkinGrads, 0.52);
  const lineCandidates = [];
  for (let y = 1; y < AH - 1; y++) {
    for (let x = 1; x < AW - 1; x++) {
      const p = y * AW + x;
      if (gradMag[p] >= gradCut && gradMag[p] > 0.005) {
        lineCandidates.push({ p, x, y, g: gradMag[p] });
      }
    }
  }
  lineCandidates.sort((a, b) => b.g - a.g);

  for (let i = 0; i < lineCandidates.length; i++) {
    const lc = lineCandidates[i];
    const sx = toScreenX(lc.x);
    const sy = toScreenY(lc.y);
    if (spatial.hasWithin(sx, sy, nonSkinSp)) continue;

    const patch = samplePatch(lc.x, lc.y);
    const styled = computeDroneColor(patch.r, patch.g, patch.b, patch.l, 'hair_beanie', lc.y);

    spatial.insert(sx, sy);
    drones.push({
      tx: sx,
      ty: sy,
      px: lc.x,
      py: lc.y,
      r: styled.rgb[0],
      g: styled.rgb[1],
      b: styled.rgb[2],
      coreMix: styled.coreMix,
      sizeMult: styled.sizeMult,
      baseAlpha: bottomFadeAlpha(lc.y),
      isFace: false,
      isHair: patch.l < 0.62 && lc.y < face.y + face.h * 1.4,
      isEye: false,
      isEyelidOnly: false,
      isName: false,
    });
  }

  // Name calligraphy in single-stroke drone letters
  const cleanName = (nameStr || '').trim().toUpperCase().slice(0, 24);
  if (cleanName.length > 0 && textH > 0) {
    const chars = Array.from(cleanName);
    const glyphW = 4;
    const glyphGap = 1.6;
    const totalUnitsW = chars.length * glyphW + (chars.length - 1) * glyphGap;

    let unit = textH / 6;
    if (totalUnitsW * unit > W * 0.82) {
      unit = (W * 0.82) / totalUnitsW;
    }
    const actualTextW = totalUnitsW * unit;
    const actualTextH = 6 * unit;
    const startX = (W - actualTextW) * 0.5;
    const startY = screenPortraitTop + portraitH + gap + (textH - actualTextH) * 0.5;

    const stepUnits = 0.78;
    const stepPx = stepUnits * unit;
    const nameHash = new SpatialHash(Math.max(2, stepPx));

    chars.forEach((ch, idx) => {
      const glyph = GLYPHS[ch];
      if (!glyph) return;
      const charOriginX = startX + idx * (glyphW + glyphGap) * unit;

      glyph.forEach((poly) => {
        if (poly.length === 1) {
          const sx = charOriginX + poly[0][0] * unit;
          const sy = startY + poly[0][1] * unit;
          if (!nameHash.hasWithin(sx, sy, 0.7 * stepPx)) {
            nameHash.insert(sx, sy);
            drones.push({
              tx: sx,
              ty: sy,
              px: AW * 0.5,
              py: AH,
              r: 255,
              g: 196,
              b: 140,
              coreMix: 0.72,
              sizeMult: 1.0,
              baseAlpha: 1.0,
              isFace: false,
              isHair: false,
              isEye: false,
              isEyelidOnly: false,
              isName: true,
            });
          }
          return;
        }

        for (let s = 0; s < poly.length - 1; s++) {
          const p0 = poly[s];
          const p1 = poly[s + 1];
          const segDx = p1[0] - p0[0];
          const segDy = p1[1] - p0[1];
          const segLenUnits = Math.hypot(segDx, segDy);
          const steps = Math.max(1, Math.round(segLenUnits / stepUnits));

          for (let k = 0; k <= steps; k++) {
            const t = k / steps;
            const ux = p0[0] + segDx * t;
            const uy = p0[1] + segDy * t;
            const sx = charOriginX + ux * unit;
            const sy = startY + uy * unit;

            if (!nameHash.hasWithin(sx, sy, 0.7 * stepPx)) {
              nameHash.insert(sx, sy);
              drones.push({
                tx: sx,
                ty: sy,
                px: AW * 0.5,
                py: AH,
                r: 255,
                g: 196,
                b: 140,
                coreMix: 0.72,
                sizeMult: 1.0,
                baseAlpha: 1.0,
                isFace: false,
                isHair: false,
                isEye: false,
                isEyelidOnly: false,
                isName: true,
              });
            }
          }
        }
      });
    });
  }

  // Launch grid & Fibonacci 3D sphere assignments (strictly active visible drones on unbroken Fibonacci lattice)
  const N = drones.length;
  if (N > 0) {
    const byX = drones.map((_, idx) => idx).sort((a, b) => drones[a].tx - drones[b].tx);
    const rows = 10;
    const cols = Math.max(1, Math.ceil(N / rows));
    for (let rank = 0; rank < N; rank++) {
      const dIdx = byX[rank];
      const row = rank % rows;
      const col = Math.floor(rank / rows);
      drones[dIdx].lx = 0.06 * W + (cols > 1 ? col / (cols - 1) : 0.5) * 0.88 * W;
      drones[dIdx].ly = 0.975 * H + row * 0.0016 * H;
      drones[dIdx].stagger = Math.random() * 0.12;
      drones[dIdx].gx = 0;
      drones[dIdx].gy = 0;
      drones[dIdx].gz = 1;
    }

    const sphereIndices = [];
    for (let i = 0; i < N; i++) {
      if (!drones[i].isEyelidOnly) {
        sphereIndices.push(i);
      }
    }
    const NS = sphereIndices.length;
    const fibPoints = new Array(NS);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < NS; i++) {
      const y = NS > 1 ? -1 + (2 * i) / (NS - 1) : 0;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      fibPoints[i] = {
        x: Math.cos(theta) * radiusAtY,
        y,
        z: Math.sin(theta) * radiusAtY,
      };
    }

    const byY = sphereIndices.slice().sort((a, b) => drones[a].ty - drones[b].ty);
    const numBands = Math.max(1, Math.round(Math.sqrt(NS) / 1.4));
    for (let b = 0; b < numBands; b++) {
      const start = Math.floor((b * NS) / numBands);
      const end = Math.floor(((b + 1) * NS) / numBands);
      const bandDrones = byY.slice(start, end).sort((a, c) => drones[a].tx - drones[c].tx);
      const bandSphere = fibPoints.slice(start, end).sort((a, c) => a.x - c.x);

      for (let j = 0; j < bandDrones.length; j++) {
        const d = drones[bandDrones[j]];
        const spPt = bandSphere[j];
        d.gx = spPt.x;
        d.gy = spPt.y;
        d.gz = spPt.z;
        // Luminous unified 3D Fibonacci sphere colors (never dimmed by dark beanie/hair regions)
        const latMix = (spPt.y + 1) * 0.5;
        d.globeR = Math.round(255 - 24 * latMix);
        d.globeG = Math.round(218 - 44 * Math.abs(latMix - 0.45));
        d.globeB = Math.round(148 + 95 * latMix);
        const gHotR = Math.round(d.globeR + (255 - d.globeR) * 0.65);
        const gHotG = Math.round(d.globeG + (255 - d.globeG) * 0.65);
        const gHotB = Math.round(d.globeB + (255 - d.globeB) * 0.65);
        d.gFill = `rgb(${d.globeR}, ${d.globeG}, ${d.globeB})`;
        d.gHot = `rgb(${gHotR}, ${gHotG}, ${gHotB})`;
      }
    }
    for (let i = 0; i < N; i++) {
      const d = drones[i];
      const cm = d.coreMix ?? 0.42;
      const pHotR = Math.round(d.r + (255 - d.r) * cm);
      const pHotG = Math.round(d.g + (255 - d.g) * cm);
      const pHotB = Math.round(d.b + (255 - d.b) * cm);
      d.pFill = `rgb(${d.r}, ${d.g}, ${d.b})`;
      d.pHot = `rgb(${pHotR}, ${pHotG}, ${pHotB})`;
    }
  }

  const blockTop = screenPortraitTop;
  const blockBottom = screenPortraitTop + portraitH + gap + textH;
  const blockHeight = Math.max(40, blockBottom - blockTop);
  const globeCx = W * 0.5;
  const globeCy = blockTop + blockHeight * 0.47;
  const globeRadius = Math.min(
    W * 0.41,
    blockHeight * 0.46,
    Math.max(portraitW * 0.54, blockHeight * 0.35)
  );

  return {
    drones,
    sp,
    faceSp,
    hasEyes,
    detectedEyes: hasEyes ? { left: detectedLeftEye, right: detectedRightEye, ipd } : null,
    dotRadius: Math.max(1.04, faceSp * 0.255),
    avgSkinRGB: [Math.round(avgFaceR), Math.round(avgFaceG), Math.round(avgFaceB)],
    faceScreen: {
      cx: toScreenX(face.cx),
      cy: toScreenY(face.cy),
      rx: face.rx * scale,
      ry: face.ry * scale,
      topY: toScreenY(face.y),
      bottomY: toScreenY(face.y + face.h),
      chinX: toScreenX(face.cx),
      chinY: toScreenY(face.y + face.h),
    },
    portraitBounds: {
      left: W * 0.5 - portraitW * 0.5,
      right: W * 0.5 + portraitW * 0.5,
      top: blockTop,
      bottom: blockBottom,
      width: portraitW,
      height: portraitH,
    },
    globe: {
      cx: globeCx,
      cy: globeCy,
      radius: globeRadius,
    },
  };
}

/**
 * Pre-renders the dark city skyline with horizon glow and lit windows onto an offscreen canvas.
 */
export function createSkylineCanvas(W, H, dpr, horizon) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const sctx = canvas.getContext('2d');
  sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  sctx.clearRect(0, 0, W, H);

  const glowGrad = sctx.createLinearGradient(0, H * 0.8, 0, horizon);
  glowGrad.addColorStop(0, 'rgba(70, 35, 90, 0)');
  glowGrad.addColorStop(1, 'rgba(90, 45, 80, 0.45)');
  sctx.fillStyle = glowGrad;
  sctx.fillRect(0, H * 0.8, W, horizon - H * 0.8);

  const wScale = clamp(W / 1100, 0.45, 1.0);
  const maxHFactor = W > H ? 0.1 : 0.07;
  let x = -4;

  while (x < W + 4) {
    const bw = (18 + Math.random() * 55) * wScale;
    const r = Math.random();
    const bh = H * (0.03 + r * r * maxHFactor);
    const by = horizon - bh;

    sctx.fillStyle = '#030306';
    sctx.fillRect(x, by, bw + 0.6, bh + 2);

    if (Math.random() < 0.12) {
      const antH = H * 0.025;
      sctx.fillRect(x + bw * 0.5 - 1, by - antH, 2, antH);
    }

    for (let wy = by + 5; wy < horizon - 5; wy += 7) {
      for (let wx = x + 4; wx < x + bw - 4; wx += 6) {
        if (Math.random() < 0.06) {
          const gTone = 190 + Math.floor(Math.random() * 51);
          const alpha = (0.25 + Math.random() * 0.35).toFixed(2);
          sctx.fillStyle = `rgba(255, ${gTone}, 120, ${alpha})`;
          sctx.fillRect(wx, wy, 2, 2);
        }
      }
    }

    x += bw;
  }

  sctx.fillStyle = '#000000';
  sctx.fillRect(0, horizon, W, H - horizon + 2);
  return canvas;
}

export function pickSafeFireworkTarget(W, H, horizon, showData) {
  const pad = 0.1 * Math.min(W, H);
  const pb = showData ? showData.portraitBounds : null;

  for (let attempt = 0; attempt < 30; attempt++) {
    const tx = (0.04 + Math.random() * 0.92) * W;
    const ty = (0.08 + Math.random() * 0.72) * horizon;
    if (!pb) return { x: tx, y: ty };

    const insideBox =
      tx >= pb.left - pad &&
      tx <= pb.right + pad &&
      ty >= pb.top - pad &&
      ty <= pb.bottom + pad;

    if (!insideBox) return { x: tx, y: ty };
  }

  const sideLeft = Math.random() < 0.5;
  return {
    x: sideLeft ? W * 0.08 : W * 0.92,
    y: horizon * (0.18 + Math.random() * 0.35),
  };
}

export function spawnFireworkBurst(fireworks, W, H, bx, by) {
  const count = 110 + Math.floor(Math.random() * 81);
  const isRing = Math.random() < 0.3;
  const isWillow = Math.random() < 0.18;
  const baseSpeed = Math.min(W, H) * (0.2 + Math.random() * 0.12);

  const palettes = [
    [0, 30],
    [45, 55],
    [120, 160],
    [190, 210],
    [280, 320],
    [330, 350],
  ];
  const pal = palettes[Math.floor(Math.random() * palettes.length)];
  const hue = pal[0] + Math.random() * (pal[1] - pal[0]);
  const colorStr = isWillow ? 'rgb(255, 200, 120)' : `hsl(${hue.toFixed(1)}, 100%, 64%)`;

  const maxLife = isWillow ? 2.6 + Math.random() * 1.0 : 1.3 + Math.random() * 0.9;
  const drag = isWillow ? 1.6 : 1.1;

  for (let i = 0; i < count; i++) {
    const angle = isRing
      ? (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.04
      : Math.random() * Math.PI * 2;
    const speed = isRing
      ? baseSpeed * (0.94 + Math.random() * 0.12)
      : baseSpeed * Math.sqrt(Math.random());

    fireworks.sparks.push({
      x: bx,
      y: by,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      age: 0,
      maxLife: maxLife * (0.85 + Math.random() * 0.3),
      drag,
      color: colorStr,
      phase: Math.random() * 10,
    });
  }

  fireworks.flashes.push({
    x: bx,
    y: by,
    age: 0,
    dur: 0.6,
    radius: 0.32 * Math.min(W, H),
  });

  return isWillow;
}

export function launchFireworkRocket(fireworks, W, H, horizon, showData, onLaunchAudio) {
  const target = pickSafeFireworkTarget(W, H, horizon, showData);
  const startX = clamp(target.x + (Math.random() - 0.5) * W * 0.14, W * 0.04, W * 0.96);
  const dur = 0.9 + Math.random() * 0.6;
  fireworks.rockets.push({
    sx: startX,
    sy: horizon,
    tx: target.x,
    ty: target.y,
    age: 0,
    dur,
  });
  if (onLaunchAudio) {
    onLaunchAudio(startX / W, dur);
  }
}

export function updateFireworksState(fireworks, dt, loopT, W, H, horizon, showData, callbacks = {}) {
  fireworks.nextRocketTimer -= dt;
  if (fireworks.nextRocketTimer <= 0) {
    const peakWindow = loopT >= 5.2 && loopT <= 13.4;
    launchFireworkRocket(fireworks, W, H, horizon, showData, callbacks.onLaunch);
    if (peakWindow && Math.random() < 0.25) {
      launchFireworkRocket(fireworks, W, H, horizon, showData, callbacks.onLaunch);
    }
    fireworks.nextRocketTimer = peakWindow
      ? 0.3 + Math.random() * 0.5
      : 0.9 + Math.random() * 1.3;
  }

  for (let i = fireworks.rockets.length - 1; i >= 0; i--) {
    const r = fireworks.rockets[i];
    r.age += dt;
    if (r.age >= r.dur) {
      const isWillow = spawnFireworkBurst(fireworks, W, H, r.tx, r.ty);
      if (callbacks.onBurst) {
        callbacks.onBurst(r.tx / W, clamp(r.ty / H, 0, 1), isWillow);
      }
      fireworks.rockets.splice(i, 1);
    }
  }

  const grav = H * 0.09;
  for (let i = fireworks.sparks.length - 1; i >= 0; i--) {
    const s = fireworks.sparks[i];
    s.age += dt;
    if (s.age >= s.maxLife) {
      fireworks.sparks.splice(i, 1);
      continue;
    }
    const damp = Math.exp(-s.drag * dt);
    s.vx *= damp;
    s.vy = s.vy * damp + grav * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
  }

  for (let i = fireworks.flashes.length - 1; i >= 0; i--) {
    fireworks.flashes[i].age += dt;
    if (fireworks.flashes[i].age >= fireworks.flashes[i].dur) {
      fireworks.flashes.splice(i, 1);
    }
  }
}

function drawFireworks(ctx, fireworks) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (let i = 0; i < fireworks.flashes.length; i++) {
    const f = fireworks.flashes[i];
    const a = 0.22 * (1 - f.age / f.dur);
    if (a <= 0) continue;
    const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius);
    g.addColorStop(0, `rgba(255, 225, 190, ${a.toFixed(3)})`);
    g.addColorStop(1, 'rgba(255, 225, 190, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(255, 220, 180, 0.8)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < fireworks.rockets.length; i++) {
    const r = fireworks.rockets[i];
    const u = r.age / r.dur;
    const uPrev = Math.max(0, (r.age - 0.045) / r.dur);
    const ease = 1 - Math.pow(1 - u, 2.2);
    const easePrev = 1 - Math.pow(1 - uPrev, 2.2);
    const cx = r.sx + (r.tx - r.sx) * ease;
    const cy = r.sy + (r.ty - r.sy) * ease;
    const px = r.sx + (r.tx - r.sx) * easePrev;
    const py = r.sy + (r.ty - r.sy) * easePrev;

    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(cx, cy);
    ctx.stroke();
  }

  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  for (let i = 0; i < fireworks.sparks.length; i++) {
    const s = fireworks.sparks[i];
    const ratio = s.age / s.maxLife;
    let alpha = Math.pow(Math.max(0, 1 - ratio), 1.5);
    if (ratio > 0.6) {
      alpha *= 0.6 + 0.4 * Math.sin(40 * s.age + s.phase);
    }
    if (alpha <= 0.01) continue;

    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.strokeStyle = s.color;
    ctx.beginPath();
    ctx.moveTo(s.x - s.vx * 0.07, s.y - s.vy * 0.07);
    ctx.lineTo(s.x, s.y);
    ctx.stroke();
  }

  ctx.restore();
}

function drawDrones(ctx, showData, t, totalTime, forceEyesOpen) {
  if (!showData || showData.drones.length === 0) return;

  const { drones, dotRadius, avgSkinRGB, faceScreen, portraitBounds, globe } = showData;
  const N = drones.length;

  const T = DRONE_TIMELINE;
  const rotAngle =
    Math.PI * 2 * (smootherstep((t - T.IGNITION_END) / 6.0) + smootherstep((t - T.HOLD_END) / 2.2));
  const cosA = Math.cos(rotAngle);
  const sinA = Math.sin(rotAngle);

  let blinkFactor = 0;
  if (!forceEyesOpen) {
    const modT = totalTime % T.LOOP_DURATION;
    const blinkStarts = [1.2, 5.1, 5.45, 9.6, 13.4];
    for (let i = 0; i < blinkStarts.length; i++) {
      const dtBlink = modT - blinkStarts[i];
      if (dtBlink >= 0 && dtBlink <= 0.26) {
        const u = dtBlink / 0.26;
        blinkFactor = Math.pow(Math.sin(Math.PI * u), 0.7);
        break;
      }
    }
  }

  const breathScale = 1 + 0.007 * Math.sin((2 * Math.PI * totalTime) / 4.8);
  const breathLift = -0.003 * portraitBounds.height;
  const headSpanY = Math.max(1, faceScreen.bottomY - faceScreen.topY);
  const coreR = dotRadius * 0.58;

  ctx.save();
  ctx.globalCompositeOperation = 'source-over';

  for (let i = 0; i < N; i++) {
    const d = drones[i];
    const stag = d.stagger;

    const rx = d.gx * cosA - d.gz * sinA;
    const rz = d.gx * sinA + d.gz * cosA;
    const ry = d.gy;
    const persp = 1 / (1.6 - rz * 0.5);
    const globeScreenX = globe.cx + rx * globe.radius * persp * 1.25;
    const globeScreenY = globe.cy + ry * globe.radius * persp * 1.25;
    const globeBright = 0.54 + 0.46 * ((rz + 1) * 0.5);

    let holdX = d.tx;
    let holdY = d.ty;
    let holdWeight = 0;
    if (t >= T.GLOBE_END && t <= T.TO_GLOBE_END) {
      if (t < T.REVEAL_END) {
        holdWeight = smootherstep((t - T.GLOBE_END) / (T.REVEAL_END - T.GLOBE_END));
      } else if (t <= T.HOLD_END) {
        holdWeight = 1.0;
      } else {
        holdWeight = 1.0 - smootherstep((t - T.HOLD_END) / (T.TO_GLOBE_END - T.HOLD_END));
      }
    }

    if (holdWeight > 0 && !d.isName) {
      const bx = faceScreen.chinX + (d.tx - faceScreen.chinX) * breathScale;
      const by = faceScreen.chinY + (d.ty - faceScreen.chinY) * breathScale + breathLift;

      holdX = d.tx + (bx - d.tx) * holdWeight;
      holdY = d.ty + (by - d.ty) * holdWeight;

      if (d.isHair) {
        const downFrac = clamp((d.ty - faceScreen.topY) / headSpanY, 0, 1);
        const ovalDist = Math.hypot(
          (d.tx - faceScreen.cx) / Math.max(1, faceScreen.rx),
          (d.ty - faceScreen.cy) / Math.max(1, faceScreen.ry)
        );
        const w = downFrac * smoothstep((ovalDist - 1.0) / 0.35) * holdWeight;
        if (w > 0.001) {
          const side = d.tx < faceScreen.cx ? -1 : 1;
          const swDx =
            w *
              (3.4 * Math.sin(1.1 * totalTime - d.ty * 0.011) +
                Math.sin(2.3 * totalTime + d.ty * 0.03)) +
            w * side * 1.1 * Math.sin(0.55 * totalTime - d.ty * 0.0055);
          const swDy = w * 0.6 * Math.sin(1.1 * totalTime - d.ty * 0.011 + 1.3);
          holdX += swDx;
          holdY += swDy;
        }
      }
    }

    let x = d.lx;
    let y = d.ly;
    let lightMult = 1.0;

    if (t < T.IGNITION_END) {
      x = d.lx;
      y = d.ly;
      lightMult = 0.55 * smootherstep(clamp((t - stag * 2.0) / 0.42, 0, 1));
    } else if (t < T.ASCENT_END) {
      const u = clamp((t - T.IGNITION_END) / (T.ASCENT_END - T.IGNITION_END), 0, 1);
      const q = smootherstep(clamp((u - stag) / (1 - stag), 0, 1));
      x = d.lx + (globeScreenX - d.lx) * q;
      y = d.ly + (globeScreenY - d.ly) * q;
      lightMult = 0.55 * (1 - q) + globeBright * q;
    } else if (t < T.GLOBE_END) {
      x = globeScreenX;
      y = globeScreenY;
      lightMult = globeBright;
    } else if (t < T.REVEAL_END) {
      const u = clamp((t - T.GLOBE_END) / (T.REVEAL_END - T.GLOBE_END), 0, 1);
      const q = smootherstep(clamp((u - stag) / (1 - stag), 0, 1));
      x = globeScreenX + (holdX - globeScreenX) * q;
      y = globeScreenY + (holdY - globeScreenY) * q;
      lightMult = globeBright * (1 - q) + 1.0 * q;
    } else if (t < T.HOLD_END) {
      x = holdX;
      y = holdY;
      lightMult = 1.0;
    } else if (t < T.TO_GLOBE_END) {
      const u = clamp((t - T.HOLD_END) / (T.TO_GLOBE_END - T.HOLD_END), 0, 1);
      const q = smootherstep(clamp((u - stag * 0.7) / (1 - stag * 0.7), 0, 1));
      x = holdX + (globeScreenX - holdX) * q;
      y = holdY + (globeScreenY - holdY) * q;
      lightMult = 1.0 * (1 - q) + globeBright * q;
    } else if (t < T.DESCENT_END) {
      const u = clamp((t - T.TO_GLOBE_END) / (T.DESCENT_END - T.TO_GLOBE_END), 0, 1);
      const q = smootherstep(clamp((u - stag * 0.7) / (1 - stag * 0.7), 0, 1));
      x = globeScreenX + (d.lx - globeScreenX) * q;
      y = globeScreenY + (d.ly - globeScreenY) * q;
      lightMult = globeBright * (1 - q) + 0.45 * q;
    } else {
      x = d.lx;
      y = d.ly;
      lightMult = 0.45 * (1 - smootherstep(clamp((t - T.DESCENT_END) / 0.4, 0, 1)));
    }

    // Keep full 100% alpha and celestial gold-to-moonlight palette across every globe drone
    const effectiveBaseAlpha = 1.0 * (1 - holdWeight) + d.baseAlpha * holdWeight;
    let alpha = effectiveBaseAlpha * lightMult;
    const isBlinkingEye = d.isEye && blinkFactor > 0 && holdWeight > 0;
    if (d.isEyelidOnly) {
      alpha *= blinkFactor * holdWeight;
    }
    if (alpha <= 0.01) continue;

    const rScale = 1.24 * (1 - holdWeight) + (d.sizeMult ?? 1.0) * holdWeight;
    const rDot = dotRadius * rScale;
    const rCore = coreR * rScale;

    let fillStr;
    let hotStr;
    if (holdWeight >= 1 && !isBlinkingEye && d.pFill) {
      fillStr = d.pFill;
      hotStr = d.pHot;
    } else if (holdWeight <= 0 && d.gFill) {
      fillStr = d.gFill;
      hotStr = d.gHot;
    } else {
      const gR = d.globeR ?? d.r;
      const gG = d.globeG ?? d.g;
      const gB = d.globeB ?? d.b;
      let cr = Math.round(gR + (d.r - gR) * holdWeight);
      let cg = Math.round(gG + (d.g - gG) * holdWeight);
      let cb = Math.round(gB + (d.b - gB) * holdWeight);
      if (isBlinkingEye) {
        const bf = blinkFactor * holdWeight;
        cr = Math.round(cr + (avgSkinRGB[0] - cr) * bf);
        cg = Math.round(cg + (avgSkinRGB[1] - cg) * bf);
        cb = Math.round(cb + (avgSkinRGB[2] - cb) * bf);
      }
      const cMix = 0.65 * (1 - holdWeight) + (d.coreMix ?? 0.42) * holdWeight;
      fillStr = `rgb(${cr}, ${cg}, ${cb})`;
      hotStr = `rgb(${Math.round(cr + (255 - cr) * cMix)}, ${Math.round(cg + (255 - cg) * cMix)}, ${Math.round(cb + (255 - cb) * cMix)})`;
    }

    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillStyle = fillStr;
    ctx.beginPath();
    ctx.arc(x, y, rDot, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = hotStr;
    if (rCore <= 1.05) {
      const cSize = rCore * 2;
      ctx.fillRect(x - rCore, y - rCore, cSize, cSize);
    } else {
      ctx.beginPath();
      ctx.arc(x, y, rCore, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Renders one complete frame: deep sky gradient, rear fireworks, choreographed drones, and skyline.
 */
export function renderDroneShowFrame(
  ctx,
  { W, H, horizon, skylineCanvas, showData, fireworks, loopT, totalTime, forceEyesOpen = false }
) {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizon);
  skyGrad.addColorStop(0, '#010207');
  skyGrad.addColorStop(1, '#0a0b1a');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, W, H);

  drawFireworks(ctx, fireworks);
  drawDrones(ctx, showData, loopT, totalTime, forceEyesOpen);

  if (skylineCanvas) {
    ctx.drawImage(skylineCanvas, 0, 0, W, H);
  }
}

/**
 * Renders a clean full-portrait PNG snapshot at t = 14s with 6 surrounding fireworks bursts.
 */
export function createDroneSnapshotDataUrl({ W, H, dpr, horizon, skylineCanvas, showData }) {
  if (!showData) return null;

  const snapFireworks = {
    rockets: [],
    sparks: [],
    flashes: [],
    nextRocketTimer: 99,
  };

  const pb = showData.portraitBounds;
  const cx = (pb.left + pb.right) * 0.5;
  const cy = (pb.top + pb.bottom) * 0.5;
  const rx = Math.min(W * 0.42, pb.width * 0.72 + W * 0.08);
  const ry = Math.min(horizon * 0.42, pb.height * 0.58 + H * 0.06);

  for (let i = 0; i < 6; i++) {
    const ang = -Math.PI * 0.85 + (i / 5) * Math.PI * 0.7 + (i % 2 === 0 ? -0.15 : 0.15);
    const bx = clamp(cx + Math.cos(ang) * rx, W * 0.06, W * 0.94);
    const by = clamp(cy + Math.sin(ang) * ry, horizon * 0.08, horizon * 0.78);
    spawnFireworkBurst(snapFireworks, W, H, bx, by);
  }

  const stepDt = 0.05;
  const grav = H * 0.09;
  for (let s = 0; s < 11; s++) {
    for (let i = 0; i < snapFireworks.sparks.length; i++) {
      const sp = snapFireworks.sparks[i];
      sp.age += stepDt;
      const damp = Math.exp(-sp.drag * stepDt);
      sp.vx *= damp;
      sp.vy = sp.vy * damp + grav * stepDt;
      sp.x += sp.vx * stepDt;
      sp.y += sp.vy * stepDt;
    }
    for (let i = 0; i < snapFireworks.flashes.length; i++) {
      snapFireworks.flashes[i].age += stepDt;
    }
  }

  const snapCanvas = document.createElement('canvas');
  snapCanvas.width = Math.round(W * dpr);
  snapCanvas.height = Math.round(H * dpr);
  const snapCtx = snapCanvas.getContext('2d');
  snapCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  renderDroneShowFrame(snapCtx, {
    W,
    H,
    horizon,
    skylineCanvas,
    showData,
    fireworks: snapFireworks,
    loopT: 10.0,
    totalTime: 10.0,
    forceEyesOpen: true,
  });

  return snapCanvas.toDataURL('image/png');
}
