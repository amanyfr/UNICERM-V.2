export const HOUR = 3600e3;
export const DAY = 24 * HOUR;
export const addHours = (d, h) => new Date(new Date(d).getTime() + h * HOUR);
export const addDays = (d, n) => new Date(new Date(d).getTime() + n * DAY);
export const daysBetween = (a, b) => Math.floor((new Date(b) - new Date(a)) / DAY);
// Tanggal hari ini menurut WIB (UTC+7), dipakai untuk kuota tahunan.
export const wibYear = (d = new Date()) => new Date(new Date(d).getTime() + 7 * HOUR).getUTCFullYear();
