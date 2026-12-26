/**
 * Shared decoded Liaoning 100-county stippled geographic dataset + neighboring provinces context.
 * Baked from the verified national county shapefile (gary_district.shp) with crisp municipal
 * white-space channels and population-density layering.
 */
import raw from "../../data/explore/liaoning-geo.json";

export interface GeoPlace {
  /** visual pole-of-inaccessibility label anchor [x, y] in [0..aspect, 0..1] */
  l: [number, number];
  /** bounding box [x0, y0, x1, y1] in [0..aspect, 0..1] */
  b: [number, number, number, number];
}

export interface LiaoningGeo {
  aspect: number;
  n: number;
  /** Liaoning dots */
  x: Float32Array;
  y: Float32Array;
  county: Uint8Array;
  /** density hierarchy tier [0..3] for organic dot size & alpha depth */
  tier: Uint8Array;
  /** Neighboring provinces pale-grey context dots (Jilin, Inner Mongolia, Hebei, Shandong...) */
  nBg: number;
  bgX: Float32Array;
  bgY: Float32Array;
  bgFade: Float32Array;
  cities: GeoPlace[];
  counties: GeoPlace[];
}

let cached: LiaoningGeo | null = null;

function decodeU16(b64: string): Uint16Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Uint16Array(bytes.buffer);
}

export function loadLiaoningGeo(): LiaoningGeo {
  if (cached) return cached;
  const r = raw as unknown as {
    aspect: number;
    bounds: [number, number, number, number];
    n: number;
    nBg: number;
    dots: string;
    bgDots: string;
    cities: GeoPlace[];
    counties: GeoPlace[];
  };
  const [xMin, xMax, yMin, yMax] = r.bounds;
  const xSpan = xMax - xMin;
  const ySpan = yMax - yMin;

  const view = decodeU16(r.dots);
  const n = r.n;
  const x = new Float32Array(n);
  const y = new Float32Array(n);
  const county = new Uint8Array(n);
  const tier = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    x[i] = xMin + (view[i * 3] / 65535) * xSpan;
    y[i] = yMin + (view[i * 3 + 1] / 65535) * ySpan;
    const packed = view[i * 3 + 2];
    county[i] = packed & 0xff;
    tier[i] = (packed >> 8) & 0xff;
  }

  const bgView = decodeU16(r.bgDots);
  const nBg = r.nBg;
  const bgX = new Float32Array(nBg);
  const bgY = new Float32Array(nBg);
  const bgFade = new Float32Array(nBg);
  for (let i = 0; i < nBg; i++) {
    bgX[i] = xMin + (bgView[i * 3] / 65535) * xSpan;
    bgY[i] = yMin + (bgView[i * 3 + 1] / 65535) * ySpan;
    bgFade[i] = bgView[i * 3 + 2] / 1000;
  }

  cached = {
    aspect: r.aspect,
    n,
    x,
    y,
    county,
    tier,
    nBg,
    bgX,
    bgY,
    bgFade,
    cities: r.cities,
    counties: r.counties,
  };
  return cached;
}
