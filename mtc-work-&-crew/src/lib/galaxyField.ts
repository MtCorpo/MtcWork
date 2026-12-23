import * as THREE from 'three';

export interface ConstellationLabelNode {
  id: string;
  name: string;
  latin: string;
  sectorHint: string;
  position: THREE.Vector3;
  lookFrom: THREE.Vector3;
}

export interface GalaxyEnvironment {
  group: THREE.Group;
  skyMat: THREE.ShaderMaterial;
  spiralGroup: THREE.Group;
  spiralMat: THREE.PointsMaterial;
  constellationLinesMat: THREE.LineBasicMaterial;
  constellationStarsMat: THREE.PointsMaterial;
  distantStars: THREE.Points;
  constellationLabels: ConstellationLabelNode[];
  update: (elapsed: number, camDist: number, showConstellations: boolean) => void;
  dispose: () => void;
}

interface RawConstellation {
  id: string;
  name: string;
  latin: string;
  sectorHint: string;
  // [rightAscensionHours, declinationDeg]
  stars: Array<[number, number]>;
  edges: Array<[number, number]>;
}

const CELESTIAL_RADIUS = 28;

// Authentic simplified constellations using real J2000 RA (hours) / Dec (degrees)
const CONSTELLATIONS: RawConstellation[] = [
  {
    id: 'ursa-major',
    name: 'Wielki Wóz',
    latin: 'Ursa Major',
    sectorHint: 'Północ • Nawigacja PL / Skandynawia',
    stars: [
      [11.06, 61.75], // Dubhe
      [11.03, 56.38], // Merak
      [11.9, 53.69],  // Phecda
      [12.26, 57.03], // Megrez
      [12.9, 55.96],  // Alioth
      [13.4, 54.93],  // Mizar
      [13.79, 49.31], // Alkaid
    ],
    edges: [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [3, 4], [4, 5], [5, 6],
    ],
  },
  {
    id: 'cassiopeia',
    name: 'Kasjopeja',
    latin: 'Cassiopeia',
    sectorHint: 'Północny-Wschód • Trasy DE / NL',
    stars: [
      [0.15, 59.15], // Caph
      [0.67, 56.54], // Schedar
      [0.95, 60.72], // Gamma Cas
      [1.43, 60.24], // Ruchbah
      [1.91, 63.67], // Segin
    ],
    edges: [
      [0, 1], [1, 2], [2, 3], [3, 4],
    ],
  },
  {
    id: 'orion',
    name: 'Orion',
    latin: 'Orion',
    sectorHint: 'Równik • Szybkie zlecenia dnia',
    stars: [
      [5.92, 7.41],  // Betelgeuse
      [5.42, 6.35],  // Bellatrix
      [5.53, -0.3],  // Mintaka
      [5.6, -1.2],   // Alnilam
      [5.68, -1.94], // Alnitak
      [5.8, -9.67],  // Saiph
      [5.24, -8.2],  // Rigel
    ],
    edges: [
      [0, 1], [0, 4], [1, 2], [2, 3], [3, 4],
      [4, 5], [2, 6], [5, 6],
    ],
  },
  {
    id: 'cygnus',
    name: 'Łabędź',
    latin: 'Cygnus',
    sectorHint: 'Droga Mleczna • Zachód FR / UK',
    stars: [
      [20.69, 45.28], // Deneb
      [20.37, 40.26], // Sadr
      [19.51, 27.96], // Albireo
      [19.75, 45.13], // Gienah/Fawaris
      [20.77, 33.97], // Gienah
    ],
    edges: [
      [0, 1], [1, 2], [3, 1], [1, 4],
    ],
  },
  {
    id: 'lyra',
    name: 'Lutnia',
    latin: 'Lyra',
    sectorHint: 'Wega • Kreatywne & eventowe',
    stars: [
      [18.62, 38.78], // Vega
      [18.74, 39.61], // Epsilon
      [18.83, 33.36], // Sheliak
      [18.98, 32.69], // Sulafat
      [18.91, 36.9],  // Delta
    ],
    edges: [
      [0, 1], [0, 4], [4, 3], [3, 2], [2, 4],
    ],
  },
  {
    id: 'scorpius',
    name: 'Skorpion',
    latin: 'Scorpius',
    sectorHint: 'Południe • Praca sezonowa & nocna',
    stars: [
      [16.0, -22.62],  // Graffias
      [16.01, -19.81], // Dschubba
      [16.49, -26.43], // Antares
      [16.6, -28.22],  // Tau Sco
      [16.84, -34.29], // Epsilon
      [17.2, -43.24],  // Sargas
      [17.56, -37.1],  // Shaula
    ],
    edges: [
      [0, 2], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6],
    ],
  },
  {
    id: 'draco',
    name: 'Smok',
    latin: 'Draco',
    sectorHint: 'Biegun • Przemysł & logistyka',
    stars: [
      [17.94, 51.49], // Eltanin
      [17.51, 52.3],  // Rastaban
      [17.89, 56.87], // Xi Dra
      [16.4, 61.51],  // Athebyne
      [15.42, 58.97], // Edasich
      [14.07, 64.38], // Thuban
      [12.56, 69.79], // Kappa Dra
    ],
    edges: [
      [0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 5], [5, 6],
    ],
  },
];

function raDecToVec3(raHours: number, decDeg: number, radius: number): THREE.Vector3 {
  const ra = (raHours / 24) * Math.PI * 2;
  const dec = decDeg * (Math.PI / 180);
  const cosDec = Math.cos(dec);
  return new THREE.Vector3(
    radius * cosDec * Math.cos(ra),
    radius * Math.sin(dec),
    radius * cosDec * Math.sin(ra)
  );
}

function createStarSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
  g.addColorStop(0.18, 'rgba(235, 248, 255, 0.92)');
  g.addColorStop(0.45, 'rgba(130, 210, 255, 0.28)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Realistic star spectral palette (O/B blue, A white, F/G cream-gold, K/M amber)
const SPECTRAL_COLORS: Array<[number, number, number]> = [
  [0.64, 0.80, 1.0], // O/B hot blue-white
  [0.82, 0.91, 1.0], // B/A pale blue-white
  [0.98, 0.99, 1.0], // A pure white
  [1.0, 0.95, 0.84], // F/G solar warm white
  [1.0, 0.82, 0.62], // K warm amber
  [1.0, 0.66, 0.48], // M orange tint
];

export function createGalaxyEnvironment(): GalaxyEnvironment {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const starSprite = createStarSpriteTexture();
  disposables.push(starSprite);

  // 1. Deep-Space Milky Way & Nebula Sky Dome (GLSL shader)
  const skyGeo = new THREE.SphereGeometry(48, 36, 28);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uGalacticBoost: { value: 0.35 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uGalacticBoost;
      varying vec3 vDir;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float noise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }

      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.03 + vec3(0.4, -0.2, 0.3);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        // Tilt Milky Way plane diagonally across the sky
        vec3 mw = vec3(
          d.x * 0.85 - d.y * 0.52,
          d.x * 0.52 + d.y * 0.85,
          d.z
        );
        float band = exp(-abs(mw.y) * 4.2);
        float core = exp(-length(vec2(mw.x - 0.15, mw.y)) * 2.6);
        float n1 = fbm(mw * 3.8 + vec3(uTime * 0.008, 0.0, 0.0));
        float n2 = fbm(mw * 7.5 - vec3(0.0, uTime * 0.005, 0.0));

        vec3 baseSpace = vec3(0.009, 0.018, 0.048);
        vec3 cyanNebula = vec3(0.06, 0.34, 0.58) * band * n1 * (0.55 + uGalacticBoost * 0.65);
        vec3 violetNebula = vec3(0.24, 0.11, 0.44) * band * n2 * (0.45 + uGalacticBoost * 0.55);
        vec3 goldCore = vec3(0.75, 0.48, 0.22) * core * n1 * (0.28 + uGalacticBoost * 0.4);
        // Subtle dark galactic dust lanes
        float dust = smoothstep(0.42, 0.72, n2) * band * 0.42;

        vec3 col = baseSpace + cyanNebula + violetNebula + goldCore;
        col *= (1.0 - dust);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);
  disposables.push(skyGeo, skyMat);

  // 2. Realistic Spectral Starfield (1,600 round luminous stars)
  const starCount = 1600;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  let seed = 202612;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < starCount; i += 1) {
    const inMilkyBand = rand() < 0.42;
    const th = rand() * Math.PI * 2;
    let ph: number;
    if (inMilkyBand) {
      // Cluster softly along tilted galactic plane
      const spread = (rand() - 0.5) * 0.48;
      ph = Math.PI * 0.5 + spread;
    } else {
      ph = Math.acos(2 * rand() - 1);
    }
    const r = 18 + rand() * 24;
    let x = r * Math.sin(ph) * Math.cos(th);
    let y = r * Math.cos(ph);
    let z = r * Math.sin(ph) * Math.sin(th);
    if (inMilkyBand) {
      // Tilt plane matching sky shader
      const ny = x * 0.52 + y * 0.85;
      const nx = x * 0.85 - y * 0.52;
      x = nx;
      y = ny;
    }
    starPos[i * 3] = x;
    starPos[i * 3 + 1] = y;
    starPos[i * 3 + 2] = z;

    const sp = SPECTRAL_COLORS[Math.floor(rand() * SPECTRAL_COLORS.length)];
    const brightness = 0.52 + rand() * 0.48;
    starCol[i * 3] = sp[0] * brightness;
    starCol[i * 3 + 1] = sp[1] * brightness;
    starCol[i * 3 + 2] = sp[2] * brightness;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const starMat = new THREE.PointsMaterial({
    size: 0.42,
    map: starSprite,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const distantStars = new THREE.Points(starGeo, starMat);
  group.add(distantStars);
  disposables.push(starGeo, starMat);

  // 3. Real Constellations Network (lines + bright named anchor stars)
  const linePositions: number[] = [];
  const anchorPositions: number[] = [];
  const anchorColors: number[] = [];
  const constellationLabels: ConstellationLabelNode[] = [];

  CONSTELLATIONS.forEach((c, idx) => {
    const pts = c.stars.map(([ra, dec]) => raDecToVec3(ra, dec, CELESTIAL_RADIUS));
    const centroid = new THREE.Vector3();
    pts.forEach((p, si) => {
      centroid.add(p);
      anchorPositions.push(p.x, p.y, p.z);
      const isLead = si === 0 || (c.id === 'orion' && si === 6);
      const col = isLead ? [1.0, 0.88, 0.58] : idx % 2 === 0 ? [0.58, 0.9, 1.0] : [0.85, 0.94, 1.0];
      anchorColors.push(col[0], col[1], col[2]);
    });
    centroid.divideScalar(pts.length);

    c.edges.forEach(([a, b]) => {
      const pa = pts[a];
      const pb = pts[b];
      linePositions.push(pa.x, pa.y, pa.z, pb.x, pb.y, pb.z);
    });

    // Camera position sitting across origin looking directly toward this constellation
    const lookFrom = centroid.clone().normalize().multiplyScalar(-11.2);
    constellationLabels.push({
      id: c.id,
      name: c.name,
      latin: c.latin,
      sectorHint: c.sectorHint,
      position: centroid,
      lookFrom,
    });
  });

  const cLinesGeo = new THREE.BufferGeometry();
  cLinesGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
  const constellationLinesMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const cLines = new THREE.LineSegments(cLinesGeo, constellationLinesMat);
  group.add(cLines);
  disposables.push(cLinesGeo, constellationLinesMat);

  const cStarsGeo = new THREE.BufferGeometry();
  cStarsGeo.setAttribute('position', new THREE.Float32BufferAttribute(anchorPositions, 3));
  cStarsGeo.setAttribute('color', new THREE.Float32BufferAttribute(anchorColors, 3));
  const constellationStarsMat = new THREE.PointsMaterial({
    size: 1.05,
    map: starSprite,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const cStars = new THREE.Points(cStarsGeo, constellationStarsMat);
  group.add(cStars);
  disposables.push(cStarsGeo, constellationStarsMat);

  // 4. Swirling 4-Arm Spiral Galaxy surrounding the Earth Sector (fades in when zooming out!)
  const spiralGroup = new THREE.Group();
  spiralGroup.rotation.x = 0.24;
  spiralGroup.rotation.z = -0.14;

  const spiralCount = 2200;
  const sPos = new Float32Array(spiralCount * 3);
  const sCol = new Float32Array(spiralCount * 3);
  const arms = 4;

  for (let i = 0; i < spiralCount; i += 1) {
    const t = Math.pow(rand(), 0.85);
    const radius = 3.2 + t * 11.8;
    const armIndex = i % arms;
    const baseAngle = (armIndex / arms) * Math.PI * 2;
    const twist = radius * 0.42;
    const scatter = (rand() - 0.5) * (0.45 + t * 0.95);
    const angle = baseAngle + twist + scatter;

    const yScatter = (rand() - 0.5) * (0.45 + (1 - t) * 0.65);
    sPos[i * 3] = Math.cos(angle) * radius;
    sPos[i * 3 + 1] = yScatter;
    sPos[i * 3 + 2] = Math.sin(angle) * radius;

    // Warm golden inner arms blending into luminous cyan/indigo outer arms
    const mixVal = t;
    const innerR = 1.0;
    const innerG = 0.78;
    const innerB = 0.42;
    const outerR = rand() > 0.35 ? 0.24 : 0.62;
    const outerG = rand() > 0.35 ? 0.82 : 0.48;
    const outerB = 1.0;
    const lum = 0.65 + rand() * 0.35;
    sCol[i * 3] = (innerR * (1 - mixVal) + outerR * mixVal) * lum;
    sCol[i * 3 + 1] = (innerG * (1 - mixVal) + outerG * mixVal) * lum;
    sCol[i * 3 + 2] = (innerB * (1 - mixVal) + outerB * mixVal) * lum;
  }

  const spiralGeo = new THREE.BufferGeometry();
  spiralGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  spiralGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
  const spiralMat = new THREE.PointsMaterial({
    size: 0.34,
    map: starSprite,
    vertexColors: true,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const spiralPoints = new THREE.Points(spiralGeo, spiralMat);
  spiralGroup.add(spiralPoints);
  group.add(spiralGroup);
  disposables.push(spiralGeo, spiralMat);

  const update = (elapsed: number, camDist: number, showConstellations: boolean) => {
    skyMat.uniforms.uTime.value = elapsed;

    // Fade spiral galaxy arms seamlessly in as camera zooms out into constellation / galactic view
    const galaxyReveal = THREE.MathUtils.clamp((camDist - 5.4) / 7.2, 0, 1);
    skyMat.uniforms.uGalacticBoost.value = 0.28 + galaxyReveal * 0.82;
    spiralMat.opacity = galaxyReveal * 0.82;
    spiralGroup.visible = spiralMat.opacity > 0.015;
    spiralGroup.rotation.y = elapsed * 0.045;

    // Subtle cosmic rotation of background stars & constellations
    distantStars.rotation.y = elapsed * 0.008;
    cLines.rotation.y = elapsed * 0.008;
    cStars.rotation.y = elapsed * 0.008;

    // Constellations always softly frame the night sky, extra luminous when zoomed out
    cLines.visible = showConstellations;
    cStars.visible = true;
    constellationLinesMat.opacity = showConstellations
      ? 0.26 + galaxyReveal * 0.56
      : 0.0;
    constellationStarsMat.opacity = 0.72 + galaxyReveal * 0.28;
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return {
    group,
    skyMat,
    spiralGroup,
    spiralMat,
    constellationLinesMat,
    constellationStarsMat,
    distantStars,
    constellationLabels,
    update,
    dispose,
  };
}
