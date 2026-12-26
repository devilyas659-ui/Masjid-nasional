import type { PrayerTimeEntry } from '../types/mosque';

// Official coordinates for Kota Surabaya (Balai Kota Surabaya area), UTC+7 (WIB)
export const SURABAYA_LAT = -7.2575;
export const SURABAYA_LNG = 112.7521;
export const SURABAYA_TZ = 7;

export interface PrayerOffsets {
  offsetSubuh?: number;
  offsetDzuhur?: number;
  offsetAshar?: number;
  offsetMaghrib?: number;
  offsetIsya?: number;
}

const toRad = (deg: number) => (deg * Math.PI) / 180;
const toDeg = (rad: number) => (rad * 180) / Math.PI;

function normalizeAngle(deg: number): number {
  let res = deg % 360;
  if (res < 0) res += 360;
  return res;
}

function julianDay(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5;
}

function sunPosition(jd: number): { declination: number; eqTime: number } {
  const d = jd - 2451545.0;
  const g = toRad(normalizeAngle(357.529 + 0.98560028 * d));
  const q = normalizeAngle(280.459 + 0.98564736 * d);
  const l = toRad(normalizeAngle(q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)));
  const e = toRad(23.439 - 0.00000036 * d);

  const ra = toDeg(Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l))) / 15;
  const raNormalized = normalizeAngle(ra * 15) / 15;
  const decl = toDeg(Math.asin(Math.sin(e) * Math.sin(l)));
  let eqTime = q / 15 - raNormalized;
  if (eqTime > 12) eqTime -= 24;
  if (eqTime < -12) eqTime += 24;

  return { declination: decl, eqTime };
}

function hourAngleForElevation(lat: number, decl: number, elevationDeg: number): number {
  const latR = toRad(lat);
  const declR = toRad(decl);
  const elevR = toRad(elevationDeg);
  const cosH = (Math.sin(elevR) - Math.sin(latR) * Math.sin(declR)) / (Math.cos(latR) * Math.cos(declR));
  const clamped = Math.max(-1, Math.min(1, cosH));
  return toDeg(Math.acos(clamped)) / 15;
}

function formatMinutes(totalMinutes: number): string {
  const rounded = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Returns current Date shifted to Surabaya WIB (UTC+7) wall-clock fields.
 */
export function getSurabayaNow(baseDate = new Date()): {
  year: number;
  month: number;
  day: number;
  hours: number;
  minutes: number;
  seconds: number;
  dayOfWeek: number;
  totalMinutes: number;
  isoDate: string;
  formattedTime: string;
  formattedDate: string;
} {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(baseDate);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value || 0);
  const year = get('year');
  const month = get('month');
  const day = get('day');
  const hours = get('hour') === 24 ? 0 : get('hour');
  const minutes = get('minute');
  const seconds = get('second');

  const wibDateObj = new Date(Date.UTC(year, month - 1, day, hours, minutes, seconds));
  const dayOfWeek = wibDateObj.getUTCDay();

  const formattedDate = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(baseDate);

  return {
    year,
    month,
    day,
    hours,
    minutes,
    seconds,
    dayOfWeek,
    totalMinutes: hours * 60 + minutes,
    isoDate: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    formattedTime: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`,
    formattedDate,
  };
}

/**
 * Kemenag RI standard prayer times for Kota Surabaya (Fajr 20°, Isha 18°, +2 min ihtiyat).
 */
export function calculateSurabayaPrayerTimes(
  year: number,
  month: number,
  day: number,
  offsets: PrayerOffsets = {}
): PrayerTimeEntry[] {
  const jd = julianDay(year, month, day) + 0.5 - SURABAYA_TZ / 24;
  const { declination, eqTime } = sunPosition(jd);

  const solarNoon = 12 + SURABAYA_TZ - SURABAYA_LNG / 15 - eqTime;

  // Kemenag RI angles
  const fajrH = hourAngleForElevation(SURABAYA_LAT, declination, -20);
  const sunriseH = hourAngleForElevation(SURABAYA_LAT, declination, -0.833);
  const dhuhaH = hourAngleForElevation(SURABAYA_LAT, declination, 4.5);
  const ishaH = hourAngleForElevation(SURABAYA_LAT, declination, -18);

  // Asr (Shafi'i shadow ratio = 1)
  const asrAngle = toDeg(Math.atan(1 / (1 + Math.tan(toRad(Math.abs(SURABAYA_LAT - declination))))));
  const asrH = hourAngleForElevation(SURABAYA_LAT, declination, asrAngle);

  // +2 minutes ihtiyat (Kemenag RI)
  const ihtiyat = 2;

  const subuhMin = (solarNoon - fajrH) * 60 + ihtiyat + (offsets.offsetSubuh ?? 0);
  const imsakMin = subuhMin - 10;
  const terbitMin = (solarNoon - sunriseH) * 60;
  const dhuhaMin = (solarNoon - dhuhaH) * 60 + 2;
  const dzuhurMin = solarNoon * 60 + ihtiyat + (offsets.offsetDzuhur ?? 0);
  const asharMin = (solarNoon + asrH) * 60 + ihtiyat + (offsets.offsetAshar ?? 0);
  const maghribMin = (solarNoon + sunriseH) * 60 + ihtiyat + (offsets.offsetMaghrib ?? 0);
  const isyaMin = (solarNoon + ishaH) * 60 + ihtiyat + (offsets.offsetIsya ?? 0);

  return [
    { key: 'imsak', label: 'Imsak', arabicLabel: 'الإمساك', time: formatMinutes(imsakMin), minutes: Math.round(imsakMin), isObligatory: false },
    { key: 'subuh', label: 'Subuh', arabicLabel: 'الفجر', time: formatMinutes(subuhMin), minutes: Math.round(subuhMin), isObligatory: true },
    { key: 'terbit', label: 'Terbit', arabicLabel: 'الشروق', time: formatMinutes(terbitMin), minutes: Math.round(terbitMin), isObligatory: false },
    { key: 'dhuha', label: 'Dhuha', arabicLabel: 'الضحى', time: formatMinutes(dhuhaMin), minutes: Math.round(dhuhaMin), isObligatory: false },
    { key: 'dzuhur', label: 'Dzuhur', arabicLabel: 'الظهر', time: formatMinutes(dzuhurMin), minutes: Math.round(dzuhurMin), isObligatory: true },
    { key: 'ashar', label: 'Ashar', arabicLabel: 'العصر', time: formatMinutes(asharMin), minutes: Math.round(asharMin), isObligatory: true },
    { key: 'maghrib', label: 'Maghrib', arabicLabel: 'المغرب', time: formatMinutes(maghribMin), minutes: Math.round(maghribMin), isObligatory: true },
    { key: 'isya', label: 'Isya', arabicLabel: 'العشاء', time: formatMinutes(isyaMin), minutes: Math.round(isyaMin), isObligatory: true },
  ];
}

export function getNextPrayer(
  times: PrayerTimeEntry[],
  nowMinutes: number,
  nowSeconds: number
): { next: PrayerTimeEntry; remainingSeconds: number; countdownText: string } {
  const obligatory = times.filter((t) => t.isObligatory);
  const currentSec = nowMinutes * 60 + nowSeconds;

  let next = obligatory.find((t) => t.minutes * 60 > currentSec);
  let remainingSeconds = 0;

  if (next) {
    remainingSeconds = next.minutes * 60 - currentSec;
  } else {
    next = obligatory[0];
    remainingSeconds = 24 * 3600 - currentSec + next.minutes * 60;
  }

  const h = Math.floor(remainingSeconds / 3600);
  const m = Math.floor((remainingSeconds % 3600) / 60);
  const s = remainingSeconds % 60;
  const countdownText = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;

  return { next, remainingSeconds, countdownText };
}

export function getUpcomingFridays(count = 4): string[] {
  const now = getSurabayaNow();
  const base = new Date(Date.UTC(now.year, now.month - 1, now.day));
  const diff = (5 - now.dayOfWeek + 7) % 7;
  base.setUTCDate(base.getUTCDate() + diff);

  const result: string[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(base.getTime());
    d.setUTCDate(base.getUTCDate() + i * 7);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    result.push(`${y}-${m}-${day}`);
  }
  return result;
}

export function formatIndonesianDate(isoDate: string): string {
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return isoDate;
  const d = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

export function formatShortHijriDate(baseDate = new Date()): string {
  try {
    return new Intl.DateTimeFormat('id-ID-u-ca-islamic-umalqura', {
      timeZone: 'Asia/Jakarta',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(baseDate);
  } catch {
    return '';
  }
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function parseYouTubeEmbedUrl(rawUrl: string): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith('https://') && !trimmed.startsWith('http://')) {
    return null;
  }
  try {
    const u = new URL(trimmed);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (u.pathname.startsWith('/embed/')) {
        return `https://www.youtube-nocookie.com${u.pathname}?rel=0&modestbranding=1`;
      }
      if (u.pathname.startsWith('/live/')) {
        const vid = u.pathname.replace('/live/', '').split('/')[0];
        if (/^[a-zA-Z0-9_-]{6,20}$/.test(vid)) {
          return `https://www.youtube-nocookie.com/embed/${vid}?rel=0&modestbranding=1`;
        }
      }
      const v = u.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) {
        return `https://www.youtube-nocookie.com/embed/${v}?rel=0&modestbranding=1`;
      }
    }
    if (host === 'youtu.be') {
      const vid = u.pathname.slice(1).split('/')[0];
      if (/^[a-zA-Z0-9_-]{6,20}$/.test(vid)) {
        return `https://www.youtube-nocookie.com/embed/${vid}?rel=0&modestbranding=1`;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function isValidSafeUrl(url: string): boolean {
  if (!url) return true;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
