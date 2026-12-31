/**
 * Where the sun stands over Wuhan, which hour of the day that makes it, how the moon is and which
 * season it is, for the landscape in characters (scripts/ascii/shanhai.js). Low-precision positions,
 * good to about a hundredth of a degree; the seasons turn at 立春, 立夏, 立秋 and 立冬.
 */
const RAD = Math.PI / 180, LAT = 30.59 * RAD, LON = 114.31, DAY = 86400000;
const clamp = (v: number) => Math.max(0, Math.min(1, v));

export const HOURS = ["dawn", "day", "dusk", "night"] as const;
export const SEASONS = ["spring", "summer", "autumn", "winter"] as const;
export type Hour = (typeof HOURS)[number];
export type Season = (typeof SEASONS)[number];
export interface Sky {
  phase: Hour;
  elevation: number;
  /** 0 new, .5 full */
  moon: number;
  season: Season;
  strength: number;
  /** how far through the day, and through the night */
  day: number;
  night: number;
  /** how far through the year from 立春 */
  year: number;
}

function sunAt(ms: number) {
  const n = (ms - 946728000000) / DAY;
  const anomaly = (357.528 + 0.9856003 * n) * RAD;
  const longitude = (280.46 + 0.9856474 * n + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * RAD;
  const tilt = (23.439 - 4e-7 * n) * RAD;
  const declination = Math.asin(Math.sin(tilt) * Math.sin(longitude));
  const ascension = Math.atan2(Math.cos(tilt) * Math.sin(longitude), Math.cos(longitude)) / RAD;
  const sidereal = (18.697374558 + 24.06570982441908 * n) * 15 + LON;
  // hour angle: 0 at noon, negative before it
  const hour = ((((sidereal - ascension) % 360) + 540) % 360) - 180;
  const elevation = Math.asin(Math.sin(LAT) * Math.sin(declination) + Math.cos(LAT) * Math.cos(declination) * Math.cos(hour * RAD)) / RAD;
  const half = Math.acos(-Math.tan(LAT) * Math.tan(declination)) / RAD;
  return { elevation, hour, half, longitude: (((longitude / RAD) % 360) + 360) % 360 };
}
export function skyAt(ms: number): Sky {
  const { elevation, hour, half, longitude } = sunAt(ms);
  const turn = ((longitude + 45) % 360) / 90, part = turn % 1;
  const moon = ((((ms - 947182440000) / DAY) % 29.530588853) + 29.530588853) % 29.530588853 / 29.530588853;
  return {
    phase: elevation < -6 ? "night" : elevation < 8 ? (hour < 0 ? "dawn" : "dusk") : "day",
    elevation, moon,
    season: SEASONS[Math.floor(turn)],
    // a season comes in over about a month and fades over its last fortnight
    strength: clamp(Math.min(part / 0.33, (1 - part) / 0.16)),
    day: clamp((hour + half) / (2 * half)),
    night: clamp(((hour - half + 360) % 360) / (360 - 2 * half)),
    year: turn / 4,
  };
}
/** the four hours as set pieces */
export const FIXED: Record<Hour, Partial<Sky>> = {
  dawn: { phase: "dawn", elevation: 1, day: 0.03, night: 1 },
  day: { phase: "day", elevation: 50, day: 0.4, night: 0 },
  dusk: { phase: "dusk", elevation: 1, day: 0.97, night: 0 },
  night: { phase: "night", elevation: -30, day: 1, night: 0.3 },
};

const TERMS_ZH = [
  "立春", "雨水", "惊蛰", "春分", "清明", "谷雨",
  "立夏", "小满", "芒种", "夏至", "小暑", "大暑",
  "立秋", "处暑", "白露", "秋分", "寒露", "霜降",
  "立冬", "小雪", "大雪", "冬至", "小寒", "大寒",
];
const TERMS_EN = [
  "Start of Spring", "Rain Water", "Awakening of Insects", "Vernal Equinox", "Pure Brightness", "Grain Rain",
  "Start of Summer", "Grain Buds", "Grain in Ear", "Summer Solstice", "Minor Heat", "Major Heat",
  "Start of Autumn", "End of Heat", "White Dew", "Autumnal Equinox", "Cold Dew", "Frost's Descent",
  "Start of Winter", "Minor Snow", "Major Snow", "Winter Solstice", "Minor Cold", "Major Cold",
];
const PENTAD_ZH = ["初候", "二候", "三候"];
const PENTAD_EN = ["1st pentad", "2nd pentad", "3rd pentad"];
const SEASON_ANCHOR: Record<Season, [number, number]> = {
  spring: [2, 21],
  summer: [5, 21],
  autumn: [8, 23],
  winter: [11, 22],
};

export interface SolarTerm {
  index: number;
  zh: string;
  en: string;
  pentad: number;
  pentadZh: string;
  pentadEn: string;
}

export function solarTermAt(ms: number): SolarTerm {
  const { longitude } = sunAt(ms);
  const shifted = (((longitude - 315) % 360) + 360) % 360;
  const index = Math.floor(shifted / 15) % 24;
  const pentad = Math.min(2, Math.floor((shifted % 15) / 5));
  return {
    index,
    zh: TERMS_ZH[index],
    en: TERMS_EN[index],
    pentad,
    pentadZh: PENTAD_ZH[pentad],
    pentadEn: PENTAD_EN[pentad],
  };
}

export function wuhanMinutesNow(ms = Date.now()): number {
  const d = new Date(ms + 8 * 3600_000);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}

export function formatClock(minutes: number): string {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(m / 60)).padStart(2, "0");
  const mm = String(m % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function skyAtWuhanMinutes(minutes: number, season?: Season, refMs = Date.now()): Sky {
  const nowWuhan = new Date(refMs + 8 * 3600_000);
  const year = nowWuhan.getUTCFullYear();
  const [month, day] = season ? SEASON_ANCHOR[season] : [nowWuhan.getUTCMonth(), nowWuhan.getUTCDate()];
  const targetMs = Date.UTC(year, month, day, 0, 0, 0) - 8 * 3600_000 + minutes * 60_000;
  const s = skyAt(targetMs);
  return season ? { ...s, season, strength: 1 } : s;
}
