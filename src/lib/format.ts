const numberFormat = new Intl.NumberFormat('en-US');

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return numberFormat.format(Math.round(value));
}

export function formatDecimal(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return '0';
  return value.toFixed(digits);
}

export function formatPercent(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return '0%';
  return `${value.toFixed(digits)}%`;
}

export function formatSigned(value: number): string {
  if (value > 0) return `+${formatNumber(value)}`;
  return formatNumber(value);
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) return `${hours} ชม. ${minutes} น.`;
  if (minutes > 0) return `${minutes} น. ${seconds} วินาที`;
  return `${seconds} วินาที`;
}

export function pickTopMistakes(mistakes: Record<string, number>, limit = 5): Array<{ char: string; count: number }> {
  return Object.entries(mistakes)
    .filter(([, count]) => Number.isFinite(count) && count > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([char, count]) => ({ char, count: Math.round(count) }));
}

export function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.min(max, Math.max(min, Math.round(numeric)));
}

export function levelInfo(exp: number): { level: number; into: number; need: number; progress: number } {
  const safe = Number.isFinite(exp) ? Math.max(0, Math.round(exp)) : 0;
  const level = Math.min(99, 1 + Math.floor(safe / 260));
  const need = 260;
  const into = level >= 99 ? need : safe % need;
  return { level, into, need, progress: level >= 99 ? 1 : into / need };
}
