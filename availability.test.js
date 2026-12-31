import test from 'node:test';
import assert from 'node:assert/strict';
import { __test } from '../src/worker.js';

const { validDate, validTime, buildAvailableSlots, lagosNowParts } = __test;

test('date validation rejects impossible calendar dates', () => {
  assert.equal(validDate('2028-02-29'), true);
  assert.equal(validDate('2027-02-29'), false);
  assert.equal(validDate('2027-13-01'), false);
  assert.equal(validDate('01-02-2027'), false);
});

test('time validation uses 24-hour HH:MM values', () => {
  assert.equal(validTime('00:00'), true);
  assert.equal(validTime('23:59'), true);
  assert.equal(validTime('24:00'), false);
  assert.equal(validTime('9:30'), false);
});

test('slot generator fits complete appointments inside clinic hours', () => {
  assert.deepEqual(buildAvailableSlots({
    windows: [{ start_time: '09:10', end_time: '10:30' }],
    appointments: [], duration: 30
  }), ['09:15', '09:30', '09:45', '10:00']);
});

test('slot generator excludes any time that overlaps an existing confirmed appointment', () => {
  assert.deepEqual(buildAvailableSlots({
    windows: [{ start_time: '09:00', end_time: '11:00' }],
    appointments: [{ start_time: '09:40', end_time: '10:10' }], duration: 30
  }), ['09:00', '10:15', '10:30']);
});

test('slot boundaries allow back-to-back appointments but not partial overlap', () => {
  assert.deepEqual(buildAvailableSlots({
    windows: [{ start_time: '09:00', end_time: '10:00' }],
    appointments: [{ start_time: '09:30', end_time: '10:00' }], duration: 30
  }), ['09:00']);
});

test('minimum notice removes earlier same-day starts', () => {
  assert.deepEqual(buildAvailableSlots({
    windows: [{ start_time: '09:00', end_time: '12:00' }],
    appointments: [], duration: 30, minimumStart: 615
  }), ['10:15', '10:30', '10:45', '11:00', '11:15', '11:30']);
});

test('duplicate windows do not produce duplicate slot labels', () => {
  assert.deepEqual(buildAvailableSlots({
    windows: [{ start_time: '09:00', end_time: '10:00' }, { start_time: '09:00', end_time: '10:00' }],
    appointments: [], duration: 30
  }), ['09:00', '09:15', '09:30']);
});

test('Lagos clock conversion returns calendar date and minute-of-day', () => {
  assert.deepEqual(lagosNowParts(new Date('2026-12-30T08:30:00.000Z')), { date: '2026-12-30', minutes: 570 });
});
