import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMERA_PRESETS,
  LIGHTING_PRESETS,
  MARBLE_FINISHES,
  buildColumnPlacements,
  computeExplodeOffsets,
  getCameraPreset,
  type CameraPresetId,
} from './architectureConfig';

test('buildColumnPlacements produces symmetrical, non-overlapping architectural columns', () => {
  const columns = buildColumnPlacements();

  // 8 portico + 14 wing (7 west + 7 east) + 4 rear = 26 columns
  assert.equal(columns.length, 26);

  // Verify left-right axial symmetry across X=0
  for (const col of columns) {
    const mirror = columns.find(
      (other) =>
        Math.abs(other.x + col.x) < 1e-6 &&
        Math.abs(other.z - col.z) < 1e-6 &&
        Math.abs(other.height - col.height) < 1e-6,
    );
    assert.ok(mirror, `Column ${col.id} at (${col.x}, ${col.z}) lacks a symmetrical twin`);
  }

  // Verify no two columns overlap or intersect physically
  for (let i = 0; i < columns.length; i++) {
    for (let j = i + 1; j < columns.length; j++) {
      const a = columns[i];
      const b = columns[j];
      const dist = Math.hypot(a.x - b.x, a.z - b.z);
      const minClearance = (a.radius + b.radius) * 1.8;
      assert.ok(
        dist >= minClearance,
        `Columns ${a.id} and ${b.id} are too close (${dist.toFixed(2)}m < ${minClearance.toFixed(2)}m)`,
      );
    }
  }
});

test('computeExplodeOffsets returns zero at 0 and strictly ascending tiers at >0', () => {
  const rest = computeExplodeOffsets(0);
  assert.equal(rest.plinth, 0);
  assert.equal(rest.colonnade, 0);
  assert.equal(rest.entablature, 0);
  assert.equal(rest.drum, 0);
  assert.equal(rest.dome, 0);
  assert.equal(rest.lantern, 0);

  const mid = computeExplodeOffsets(0.5);
  assert.ok(mid.colonnade > 0);
  assert.ok(mid.entablature > mid.colonnade);
  assert.ok(mid.drum > mid.entablature);
  assert.ok(mid.dome > mid.drum);
  assert.ok(mid.lantern > mid.dome);

  // Clamping out-of-range and NaN inputs safely
  const clampedHigh = computeExplodeOffsets(3.5);
  const full = computeExplodeOffsets(1);
  assert.deepEqual(clampedHigh, full);
  assert.deepEqual(computeExplodeOffsets(-2), rest);
  assert.deepEqual(computeExplodeOffsets(Number.NaN), rest);
});

test('camera presets are well-framed above ground with non-zero viewing distance', () => {
  assert.equal(CAMERA_PRESETS.length, 5);
  for (const preset of CAMERA_PRESETS) {
    assert.ok(preset.position.y > 1.5, `${preset.id} camera should be above plaza ground`);
    assert.ok(preset.fov >= 30 && preset.fov <= 55, `${preset.id} FOV should be architectural`);
    const dist = Math.hypot(
      preset.position.x - preset.target.x,
      preset.position.y - preset.target.y,
      preset.position.z - preset.target.z,
    );
    assert.ok(dist > 8, `${preset.id} camera distance too close (${dist.toFixed(2)}m)`);
  }

  assert.equal(getCameraPreset('portico').id, 'portico');
  assert.equal(getCameraPreset('unknown' as CameraPresetId).id, 'establishing');
});

test('lighting and marble presets have valid hex colors and calibrated intensities', () => {
  const hexPattern = /^#[0-9a-fA-F]{6}$/;

  for (const light of Object.values(LIGHTING_PRESETS)) {
    assert.match(light.skyTopHex, hexPattern);
    assert.match(light.skyHorizonHex, hexPattern);
    assert.match(light.fogHex, hexPattern);
    assert.match(light.sunColorHex, hexPattern);
    assert.ok(light.fogFar > light.fogNear);
    assert.ok(light.sunIntensity > 0 && light.sunIntensity <= 4);
    assert.ok(light.exposure >= 0.8 && light.exposure <= 1.4);
  }

  for (const finish of Object.values(MARBLE_FINISHES)) {
    assert.match(finish.baseHex, hexPattern);
    assert.match(finish.veinPrimaryHex, hexPattern);
    assert.match(finish.veinSecondaryHex, hexPattern);
    assert.ok(finish.roughnessBase >= 0.15 && finish.roughnessBase <= 0.65);
  }
});
