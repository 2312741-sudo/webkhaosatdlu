const SPACE_DATETIME_RE = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/;

export function parseSurveyDate(value) {
  if (!value) return null;
  const normalized = typeof value === 'string' && SPACE_DATETIME_RE.test(value.trim())
    ? value.trim().replace(' ', 'T')
    : value;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function toDateTimeLocalInput(value) {
  const d = parseSurveyDate(value);
  if (!d) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromDateTimeLocalInput(value) {
  if (!value || !String(value).trim()) return null;
  const d = parseSurveyDate(value);
  return d ? d.toISOString() : null;
}

export function addHoursFromNowOrValue(currentLocalValue, hours) {
  const existing = parseSurveyDate(currentLocalValue);
  const baseMs = existing && existing.getTime() > Date.now() ? existing.getTime() : Date.now();
  return toDateTimeLocalInput(new Date(baseMs + hours * 3600000));
}

export function isDeadlineExpired(endTime) {
  const d = parseSurveyDate(endTime);
  return Boolean(d && d.getTime() <= Date.now());
}

export function formatSurveyDateTime(value) {
  const d = parseSurveyDate(value);
  return d ? d.toLocaleString('vi-VN') : '';
}
