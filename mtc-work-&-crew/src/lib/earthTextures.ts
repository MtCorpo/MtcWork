import * as THREE from 'three';

type LonLat = [number, number];

// Stylized simplified world continent outlines [longitude, latitude] for zero-404 crisp Earth rendering
const CONTINENTS: LonLat[][] = [
  // Europe (mainland)
  [
    [-9, 37], [-9, 43], [-2, 43], [-4, 48], [2, 51], [6, 53], [9, 55],
    [10, 58], [15, 55], [21, 55], [24, 59], [28, 60], [31, 69], [21, 70],
    [12, 65], [5, 61], [5, 59], [9, 58], [12, 56], [19, 60], [22, 64],
    [28, 68], [42, 67], [58, 69], [60, 52], [48, 47], [40, 44], [36, 46],
    [30, 46], [28, 41], [23, 37], [20, 39], [16, 40], [18, 41], [13, 45],
    [8, 44], [4, 43], [-2, 36], [-9, 37],
  ],
  // UK & Ireland
  [
    [-6, 50], [-4, 54], [-5, 58], [-2, 58], [0, 55], [2, 52], [-1, 50], [-6, 50],
  ],
  // Scandinavia (extra clarity)
  [
    [5, 60], [10, 59], [14, 56], [18, 60], [20, 64], [26, 66], [30, 69],
    [25, 71], [17, 69], [11, 64], [5, 60],
  ],
  // Iceland
  [
    [-24, 64], [-18, 63.5], [-14, 65], [-17, 66.5], [-23, 66], [-24, 64],
  ],
  // Africa
  [
    [-17, 15], [-13, 28], [-6, 36], [10, 37], [20, 32], [32, 31], [35, 22],
    [43, 12], [51, 11], [41, -2], [40, -15], [35, -24], [28, -33], [18, -34],
    [15, -24], [12, -6], [8, 4], [-5, 5], [-15, 11], [-17, 15],
  ],
  // Madagascar
  [
    [44, -25], [47, -25], [50, -13], [46, -15], [44, -25],
  ],
  // Asia
  [
    [26, 41], [35, 42], [42, 42], [50, 40], [54, 46], [60, 54], [60, 69],
    [82, 72], [110, 74], [140, 72], [170, 66], [160, 55], [142, 54],
    [136, 45], [129, 36], [122, 39], [122, 31], [114, 22], [108, 18],
    [105, 9], [100, 14], [97, 2], [93, 16], [88, 22], [80, 10], [72, 20],
    [66, 25], [57, 26], [51, 29], [44, 13], [35, 29], [28, 36], [26, 41],
  ],
  // Japan
  [
    [130, 31], [135, 34], [141, 36], [142, 41], [145, 44], [140, 42],
    [136, 36], [130, 33], [130, 31],
  ],
  // Indonesia / SE islands
  [
    [95, 5], [104, -5], [116, -8], [112, -6], [102, 0], [95, 5],
  ],
  // Australia
  [
    [114, -22], [123, -15], [136, -12], [142, -11], [153, -27], [150, -37],
    [140, -38], [128, -32], [115, -34], [113, -26], [114, -22],
  ],
  // North America
  [
    [-166, 65], [-140, 70], [-110, 70], [-95, 72], [-78, 63], [-64, 60],
    [-55, 52], [-66, 44], [-75, 36], [-81, 25], [-84, 30], [-97, 26],
    [-97, 19], [-88, 21], [-83, 10], [-79, 8], [-86, 12], [-96, 16],
    [-106, 22], [-113, 30], [-118, 34], [-125, 42], [-131, 55], [-145, 60],
    [-162, 56], [-166, 65],
  ],
  // Greenland
  [
    [-52, 60], [-40, 62], [-22, 72], [-28, 82], [-58, 81], [-70, 74], [-58, 66], [-52, 60],
  ],
  // South America
  [
    [-79, 9], [-68, 11], [-51, 3], [-35, -6], [-39, -15], [-43, -23],
    [-53, -34], [-65, -45], [-70, -55], [-75, -48], [-71, -30], [-81, -5],
    [-79, 9],
  ],
  // Antarctica
  [
    [-180, -72], [-120, -73], [-60, -68], [0, -71], [60, -70], [120, -68],
    [180, -72], [180, -90], [-180, -90], [-180, -72],
  ],
];

// City light hubs [lon, lat, radius, intensity]
const CITY_LIGHTS: Array<[number, number, number, number]> = [
  // Europe (Poland, Germany, France, NL, SE, NO, UK, Spain, Italy)
  [19.56, 50.28, 5, 1.0], // Olkusz / Kraków / Silesia
  [21.01, 52.23, 6, 1.0], // Warsaw
  [16.92, 52.4, 4, 0.85], // Poznań
  [18.64, 54.35, 4, 0.85], // Gdańsk
  [13.4, 52.52, 6, 0.95], // Berlin
  [11.58, 48.14, 5, 0.9], // Munich
  [8.68, 50.11, 5, 0.9], // Frankfurt
  [4.9, 52.37, 5, 0.95], // Amsterdam
  [2.35, 48.85, 6, 1.0], // Paris
  [18.07, 59.33, 5, 0.9], // Stockholm
  [10.75, 59.91, 4, 0.85], // Oslo
  [-0.12, 51.5, 6, 1.0], // London
  [-3.7, 40.42, 5, 0.85], // Madrid
  [12.5, 41.9, 5, 0.85], // Rome
  [14.25, 40.85, 4, 0.75], // Naples
  [28.97, 41.01, 5, 0.85], // Istanbul
  [37.62, 55.75, 6, 0.9], // Moscow
  // North America
  [-74.0, 40.71, 6, 1.0], // New York
  [-87.63, 41.88, 5, 0.85], // Chicago
  [-118.24, 34.05, 6, 0.95], // LA
  [-122.42, 37.77, 4, 0.8], // SF
  [-95.37, 29.76, 5, 0.8], // Houston
  [-80.19, 25.76, 4, 0.8], // Miami
  // Asia / Africa / SA / AU
  [139.69, 35.69, 6, 1.0], // Tokyo
  [121.47, 31.23, 6, 0.95], // Shanghai
  [116.4, 39.9, 6, 0.95], // Beijing
  [77.21, 28.61, 6, 0.9], // Delhi
  [72.88, 19.08, 5, 0.85], // Mumbai
  [55.27, 25.2, 5, 0.9], // Dubai
  [31.24, 30.04, 5, 0.85], // Cairo
  [103.82, 1.35, 4, 0.85], // Singapore
  [151.21, -33.87, 5, 0.85], // Sydney
  [-46.63, -23.55, 5, 0.9], // Sao Paulo
  [-58.38, -34.6, 5, 0.8], // Buenos Aires
  [28.05, -26.2, 4, 0.75], // Johannesburg
];

function lonLatToCanvas(lon: number, lat: number, w: number, h: number): [number, number] {
  const x = ((lon + 180) / 360) * w;
  const y = ((90 - lat) / 180) * h;
  return [x, y];
}

export function createEarthTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 512;

  // 1. Albedo / Color map
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const oceanGrad = ctx.createLinearGradient(0, 0, 0, h);
  oceanGrad.addColorStop(0, '#0b2545');
  oceanGrad.addColorStop(0.25, '#071b36');
  oceanGrad.addColorStop(0.5, '#05152b');
  oceanGrad.addColorStop(0.75, '#071b36');
  oceanGrad.addColorStop(1, '#0e2d4f');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle graticule grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = 0.8;
  for (let lon = -180; lon <= 180; lon += 15) {
    const [x] = lonLatToCanvas(lon, 0, w, h);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const [, y] = lonLatToCanvas(0, lat, w, h);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Continents with luminous cyan coastlines
  for (const poly of CONTINENTS) {
    ctx.beginPath();
    poly.forEach(([lon, lat], idx) => {
      const [x, y] = lonLatToCanvas(lon, lat, w, h);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();

    const landGrad = ctx.createLinearGradient(0, 0, 0, h);
    landGrad.addColorStop(0, '#1c4260');
    landGrad.addColorStop(0.35, '#13314d');
    landGrad.addColorStop(0.65, '#0f2840');
    landGrad.addColorStop(1, '#1e4260');
    ctx.fillStyle = landGrad;
    ctx.fill();

    ctx.strokeStyle = 'rgba(56, 224, 255, 0.82)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // Highlight Poland slightly brighter cyan/gold border cue
  ctx.save();
  ctx.beginPath();
  const plPoly: LonLat[] = [
    [14.1, 53.9], [18.6, 54.8], [23.6, 54.2], [24.1, 50.8],
    [22.8, 49.0], [18.8, 49.5], [14.8, 51.1], [14.1, 53.9],
  ];
  plPoly.forEach(([lon, lat], i) => {
    const [x, y] = lonLatToCanvas(lon, lat, w, h);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = 'rgba(34, 211, 238, 0.25)';
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.restore();

  // 2. Emissive city lights & faint network lines map
  const emCanvas = document.createElement('canvas');
  emCanvas.width = w;
  emCanvas.height = h;
  const emCtx = emCanvas.getContext('2d')!;
  emCtx.fillStyle = '#000000';
  emCtx.fillRect(0, 0, w, h);

  // Subtle cyan network web between European/global hubs
  emCtx.strokeStyle = 'rgba(34, 211, 238, 0.32)';
  emCtx.lineWidth = 0.8;
  for (let i = 0; i < 16; i += 1) {
    const [x1, y1] = lonLatToCanvas(CITY_LIGHTS[0][0], CITY_LIGHTS[0][1], w, h);
    const [x2, y2] = lonLatToCanvas(CITY_LIGHTS[i][0], CITY_LIGHTS[i][1], w, h);
    emCtx.beginPath();
    emCtx.moveTo(x1, y1);
    emCtx.lineTo(x2, y2);
    emCtx.stroke();
  }

  for (const [lon, lat, rad, intensity] of CITY_LIGHTS) {
    const [x, y] = lonLatToCanvas(lon, lat, w, h);
    const g = emCtx.createRadialGradient(x, y, 0, x, y, rad * 2.2);
    g.addColorStop(0, `rgba(255, 224, 150, ${intensity})`);
    g.addColorStop(0.35, `rgba(255, 160, 48, ${intensity * 0.72})`);
    g.addColorStop(0.7, `rgba(34, 211, 238, ${intensity * 0.22})`);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    emCtx.fillStyle = g;
    emCtx.beginPath();
    emCtx.arc(x, y, rad * 2.2, 0, Math.PI * 2);
    emCtx.fill();
  }

  // Random tiny coastal / inland light specks (deterministic pseudo-random)
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 160; i += 1) {
    const lon = -12 + rand() * 52;
    const lat = 36 + rand() * 28;
    const [x, y] = lonLatToCanvas(lon, lat, w, h);
    emCtx.fillStyle = rand() > 0.35 ? 'rgba(251, 191, 36, 0.45)' : 'rgba(56, 224, 255, 0.4)';
    emCtx.fillRect(x, y, 1.4, 1.4);
  }

  // 3. Roughness map (oceans sleeker than continents)
  const rCanvas = document.createElement('canvas');
  rCanvas.width = w;
  rCanvas.height = h;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#4a4a4a'; // Ocean: semi-gloss
  rCtx.fillRect(0, 0, w, h);
  for (const poly of CONTINENTS) {
    rCtx.beginPath();
    poly.forEach(([lon, lat], idx) => {
      const [x, y] = lonLatToCanvas(lon, lat, w, h);
      if (idx === 0) rCtx.moveTo(x, y);
      else rCtx.lineTo(x, y);
    });
    rCtx.closePath();
    rCtx.fillStyle = '#d4d4d4'; // Land: matte
    rCtx.fill();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const emissiveMap = new THREE.CanvasTexture(emCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, emissiveMap, roughnessMap };
}

export function createMoonTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#6b7280';
  ctx.fillRect(0, 0, w, h);

  let seed = 9187;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 65; i += 1) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 2 + rand() * 14;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const dark = rand() > 0.45;
    g.addColorStop(0, dark ? 'rgba(30,36,48,0.65)' : 'rgba(209,213,219,0.5)');
    g.addColorStop(0.8, dark ? 'rgba(55,65,81,0.3)' : 'rgba(156,163,175,0.2)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}
