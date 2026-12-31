import test from 'node:test';
import assert from 'node:assert/strict';
import { STAFF_PERMISSIONS, normalisePermissions, hasPermission, canPerformStaffChange, secondsUntilLagosMidnight } from '../src/access.js';

test('permission normalisation drops unknown entries and duplicates', () => {
  assert.deepEqual(normalisePermissions(['appointments.read', 'appointments.read', 'root']), ['appointments.read']);
});
test('staff permission is explicit and does not grant adjacent actions', () => {
  assert.equal(hasPermission(['appointments.read'], 'appointments.read'), true);
  assert.equal(hasPermission(['appointments.read'], 'appointments.cancel'), false);
  assert.equal(hasPermission(['*'], 'settings.manage'), false);
  assert.equal(hasPermission(['settings.manage'], 'unknown.permission'), false);
});
test('staff changes require both permission and a valid daily code', () => {
  const grants = ['appointments.cancel'];
  assert.equal(canPerformStaffChange({ grants, dailyCodeValid: true, permission: 'appointments.cancel' }), true);
  assert.equal(canPerformStaffChange({ grants, dailyCodeValid: false, permission: 'appointments.cancel' }), false);
  assert.equal(canPerformStaffChange({ grants, dailyCodeValid: true, permission: 'appointments.reschedule' }), false);
});
test('Lagos daily code expiry is always within the next local day', () => {
  const now = new Date('2026-12-30T12:00:00.000Z');
  const seconds = secondsUntilLagosMidnight(now);
  assert.equal(seconds, 11 * 60 * 60);
  assert.ok(seconds > 0 && seconds <= 24 * 60 * 60);
});
test('permission catalogue is explicit and non-empty', () => {
  assert.ok(STAFF_PERMISSIONS.length >= 15);
  assert.equal(new Set(STAFF_PERMISSIONS).size, STAFF_PERMISSIONS.length);
});
