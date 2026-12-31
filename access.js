export const STAFF_PERMISSIONS = Object.freeze([
  'appointments.read', 'appointments.create', 'appointments.reschedule', 'appointments.cancel',
  'appointments.complete', 'appointments.mark_no_show', 'patients.contact.read',
  'availability.read', 'availability.manage', 'feedback.read', 'feedback.approve',
  'reports.read', 'reports.export', 'staff.read', 'staff.manage', 'settings.read', 'settings.manage'
]);

const permissionSet = new Set(STAFF_PERMISSIONS);
export function normalisePermissions(values) {
  if (!Array.isArray(values)) return [];
  return [...new Set(values.filter(value => typeof value === 'string' && permissionSet.has(value)))].sort();
}
export function hasPermission(grants, required) {
  if (typeof required !== 'string' || !permissionSet.has(required)) return false;
  return normalisePermissions(grants).includes(required);
}
export function canPerformStaffChange({ grants, dailyCodeValid, permission }) {
  return dailyCodeValid === true && hasPermission(grants, permission);
}

// Midnight boundary is calculated in clinic-local time, not the server's timezone.
export function secondsUntilLagosMidnight(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(now);
  const get = type => parts.find(part => part.type === type)?.value;
  const [year, month, day] = [Number(get('year')), Number(get('month')), Number(get('day'))];
  const nextMidnightUtc = Date.UTC(year, month - 1, day + 1) - 60 * 60 * 1000;
  return Math.max(1, Math.floor((nextMidnightUtc - now.getTime()) / 1000));
}
