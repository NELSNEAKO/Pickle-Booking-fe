// All display is in Philippine time, regardless of the device's timezone.
const TZ = 'Asia/Manila';
const OFFSET_MS = 8 * 60 * 60 * 1000;

export function manilaToday() {
  return new Date(Date.now() + OFFSET_MS).toISOString().slice(0, 10);
}

export function addDays(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

export function dateFromStr(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 4)); // noon in Manila
}

export function peso(centavos) {
  const value = (centavos ?? 0) / 100;
  return `₱${value.toLocaleString('en-PH', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function hourLabel(hour) {
  const h = hour % 24;
  const suffix = h < 12 ? 'AM' : 'PM';
  const twelve = h % 12 === 0 ? 12 : h % 12;
  return `${twelve} ${suffix}`;
}

export function hourRangeLabel(startHour, hours) {
  return `${hourLabel(startHour)} – ${hourLabel(startHour + hours)}`;
}

const dayFmt = new Intl.DateTimeFormat('en-PH', { timeZone: TZ, weekday: 'short' });
const monthDayFmt = new Intl.DateTimeFormat('en-PH', { timeZone: TZ, month: 'short', day: 'numeric' });
const longDateFmt = new Intl.DateTimeFormat('en-PH', {
  timeZone: TZ,
  weekday: 'long',
  month: 'long',
  day: 'numeric',
});
const timeFmt = new Intl.DateTimeFormat('en-PH', { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: true });
const dateTimeFmt = new Intl.DateTimeFormat('en-PH', {
  timeZone: TZ,
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

export const weekdayShort = (dateStr) => dayFmt.format(dateFromStr(dateStr));
const monthFmt = new Intl.DateTimeFormat('en-PH', { timeZone: TZ, month: 'short' });
export const monthShort = (dateStr) => monthFmt.format(dateFromStr(dateStr));
export const monthDay = (dateStr) => monthDayFmt.format(dateFromStr(dateStr));
export const longDate = (value) => longDateFmt.format(typeof value === 'string' && value.length === 10 ? dateFromStr(value) : new Date(value));
export const timeOnly = (value) => timeFmt.format(new Date(value)).replace(':00', '');
export const dateTime = (value) => dateTimeFmt.format(new Date(value));

export function bookingTimeRange(booking) {
  return `${timeOnly(booking.startAt)} – ${timeOnly(booking.endAt)}`;
}

export function manilaHourOf(value) {
  return new Date(new Date(value).getTime() + OFFSET_MS).getUTCHours();
}

export function manilaDateOf(value) {
  return new Date(new Date(value).getTime() + OFFSET_MS).toISOString().slice(0, 10);
}

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const STATUS_LABELS = {
  AWAITING_PAYMENT: 'Waiting for payment',
  PENDING_APPROVAL: 'Waiting for approval',
  CONFIRMED: 'Confirmed',
  REJECTED: 'Not approved',
  EXPIRED: 'Expired',
  CANCELLED: 'Cancelled',
  COMPLETED: 'Completed',
  NO_SHOW: 'No-show',
};

export function formatPhone(phone) {
  if (!phone) return '';
  const local = `0${phone.slice(3)}`;
  return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
}
