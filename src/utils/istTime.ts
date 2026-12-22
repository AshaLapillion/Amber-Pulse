export const IST_TIMEZONE = 'America/Chicago';

export interface IstSnapshot {
  timeLabel: string;
  dateLabel: string;
  dateKey: string;
  weekKey: string;
  monthKey: string;
  termWeek: number;
  isExamWeek: boolean;
  hour24: number;
  dailyResetIn: string;
  weeklyResetIn: string;
  weatherLabel: string;
  weatherTempF: number;
}

function getChicagoParts(date: Date) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    weekday: 'short',
    hour12: false,
  });
  const map: Record<string, string> = {};
  for (const part of formatter.formatToParts(date)) {
    map[part.type] = part.value;
  }
  const year = Number(map.year);
  const month = Number(map.month);
  const day = Number(map.day);
  const rawHour = Number(map.hour);
  const hour24 = rawHour === 24 ? 0 : rawHour;
  const minute = Number(map.minute);
  const second = Number(map.second);
  return { year, month, day, hour24, minute, second, weekday: map.weekday };
}

function getIsoWeekKey(year: number, month: number, day: number): { weekKey: string; weekNumber: number } {
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  const dayNum = utcDate.getUTCDay() || 7;
  utcDate.setUTCDate(utcDate.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utcDate.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((utcDate.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  const pad = String(weekNo).padStart(2, '0');
  return { weekKey: `${utcDate.getUTCFullYear()}-W${pad}`, weekNumber: weekNo };
}

function formatDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const days = Math.floor(clamped / 86400);
  const hours = Math.floor((clamped % 86400) / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  return `${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`;
}

function getWeatherForHour(hour24: number, day: number): { label: string; tempF: number } {
  if (hour24 >= 5 && hour24 < 9) return { label: 'Morning Valley Mist', tempF: 72 + (day % 3) };
  if (hour24 >= 9 && hour24 < 13) return { label: 'Sunlit Canopy', tempF: 80 + (day % 4) };
  if (hour24 >= 13 && hour24 < 17) return { label: 'Trade Wind Breeze', tempF: 83 + (day % 3) };
  if (hour24 >= 17 && hour24 < 20) return { label: 'Amber Dusk', tempF: 77 + (day % 3) };
  return { label: 'Clear Lagoon Night', tempF: 71 + (day % 2) };
}

export function getIstSnapshot(now: Date = new Date()): IstSnapshot {
  const parts = getChicagoParts(now);
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const dateKey = `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`;
  const monthKey = `${parts.year}-${pad2(parts.month)}`;
  const { weekKey, weekNumber } = getIsoWeekKey(parts.year, parts.month, parts.day);
  const termWeek = ((weekNumber - 1) % 13) + 1;

  const timeLabel = new Intl.DateTimeFormat('en-US', {
    timeZone: IST_TIMEZONE,
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(now);

  const dateLabel = new Intl.DateTimeFormat('en-US', {
    timeZone: IST_TIMEZONE,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(now);

  const secondsToday = parts.hour24 * 3600 + parts.minute * 60 + parts.second;
  const dailyRemaining = 86400 - secondsToday;

  const weekdayIndexMap: Record<string, number> = {
    Mon: 0,
    Tue: 1,
    Wed: 2,
    Thu: 3,
    Fri: 4,
    Sat: 5,
    Sun: 6,
  };
  const dayOffset = weekdayIndexMap[parts.weekday] ?? 0;
  const weeklyRemaining = (7 - dayOffset) * 86400 - secondsToday;

  const weather = getWeatherForHour(parts.hour24, parts.day);

  return {
    timeLabel,
    dateLabel,
    dateKey,
    weekKey,
    monthKey,
    termWeek,
    isExamWeek: termWeek === 13,
    hour24: parts.hour24,
    dailyResetIn: formatDuration(dailyRemaining),
    weeklyResetIn: formatDuration(weeklyRemaining),
    weatherLabel: weather.label,
    weatherTempF: weather.tempF,
  };
}

export function getBankInterestTier(balance: number): {
  rate: number;
  nextTierAt: number | null;
  dollarsToNext: number;
  isMaxed: boolean;
} {
  const safeBalance = Math.max(0, Math.floor(balance));
  if (safeBalance >= 240) {
    return { rate: 25, nextTierAt: null, dollarsToNext: 0, isMaxed: true };
  }
  const steps = Math.floor(safeBalance / 30);
  const rate = Math.min(25, 10 + steps * 2);
  const nextTierAt = (steps + 1) * 30;
  const dollarsToNext = Math.max(0, nextTierAt - safeBalance);
  return { rate, nextTierAt, dollarsToNext, isMaxed: false };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function getXpProgress(xp: number, level: number): {
  currentLevelXp: number;
  nextLevelXp: number;
  percent: number;
} {
  const levelBase = (level - 1) * 1000;
  const nextTarget = level * 1000;
  const currentInLevel = Math.max(0, xp - levelBase);
  const percent = Math.min(100, Math.round((currentInLevel / 1000) * 100));
  return {
    currentLevelXp: currentInLevel,
    nextLevelXp: 1000,
    percent,
  };
}

export function formatTimestamp(value: unknown): string {
  if (!value) return 'Just now';
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    const dt = (value as { toDate: () => Date }).toDate();
    return new Intl.DateTimeFormat('en-US', {
      timeZone: IST_TIMEZONE,
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(dt) + ' IST';
  }
  if (typeof value === 'string') {
    const dt = new Date(value);
    if (!Number.isNaN(dt.getTime())) {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: IST_TIMEZONE,
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }).format(dt) + ' IST';
    }
  }
  return 'Just now';
}
