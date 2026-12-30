import assert from 'node:assert/strict';
import test from 'node:test';
import { getSchoolTimezoneOffsetMinutes } from './school-timezone';

test('defaults missing and blank values to WIB', () => {
  assert.equal(getSchoolTimezoneOffsetMinutes(), 420);
  assert.equal(getSchoolTimezoneOffsetMinutes(null), 420);
  assert.equal(getSchoolTimezoneOffsetMinutes(''), 420);
  assert.equal(getSchoolTimezoneOffsetMinutes('   '), 420);
});

test('accepts valid integer offsets, including UTC and negative offsets', () => {
  assert.equal(getSchoolTimezoneOffsetMinutes('420'), 420);
  assert.equal(getSchoolTimezoneOffsetMinutes(0), 0);
  assert.equal(getSchoolTimezoneOffsetMinutes('-300'), -300);
  assert.equal(getSchoolTimezoneOffsetMinutes('840'), 840);
  assert.equal(getSchoolTimezoneOffsetMinutes('-720'), -720);
});

test('falls back to WIB for malformed, fractional, or unsupported offsets', () => {
  for (const value of ['NaN', 'Infinity', 'abc', '420.5', '841', '-721']) {
    assert.equal(getSchoolTimezoneOffsetMinutes(value), 420, `value: ${value}`);
  }
});
