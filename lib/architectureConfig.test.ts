import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMERA_PRESETS,
  LIGHTING_PRESETS,
  MARBLE_FINISHES,
  SANCTUARY_DIMS,
  buildColumnPlacements,
  computeExplodeOffsets,
  computeIslandRimRadius,
  computeIslandUndersideTaper,
  getCameraPreset,
  type CameraPresetId,
} from './architectureConfig';

test('buildColumnPlacements produces symmetrical, non-overlapping architectural columns', () => {
  const columns = buildColumnPlacements();

  assert.equal(columns.length, 26);

  for (const col of columns) {
    const mirror = columns.find(
      (other) =>
        Math.abs(other.x + col.x) < 1e-6 &&
        Math.abs(other.z - col.z) < 1e-6 &&
        Math.abs(other.height - col.height) < 1e-6,
    );
    assert.ok(mirror, `Column ${col.id} at (${col.x}, ${col.z}) lacks a symmetrical twin`);
  }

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

  assert.deepEqual(computeExplodeOffsets(3.5), computeExplodeOffsets(1));
  assert.deepEqual(computeExplodeOffsets(-2), rest);
  assert.deepEqual(computeExplodeOffsets(Number.NaN), rest);
});

test('floating island rim radius and tapered cliff underside stay bounded and continuous', () => {
  const samples = 64;
  for (let i = 0; i < samples; i++) {
    const theta = (i / samples) * Math.PI * 2;
    const r = computeIslandRimRadius(theta);
    // Must always comfortably enclose the marble courtyard plaza
    assert.ok(r > SANCTUARY_DIMS.plazaRadius, `Rim radius ${r} at ${theta} should exceed plazaRadius`);
    assert.ok(r < SANCTUARY_DIMS.islandRadius + 12, `Rim radius ${r} should remain compact`);

    const topTaper = computeIslandUndersideTaper(0, theta);
    const midTaper = computeIslandUndersideTaper(0.5, theta);
    const tipTaper = computeIslandUndersideTaper(1, theta);
    assert.ok(topTaper > midTaper, 'Island must taper narrower from rim to mid-cliff');
    assert.ok(midTaper > tipTaper, 'Island must taper narrower from mid-cliff to bottom tip');
    assert.ok(tipTaper > 0 && tipTaper < 0.2, 'Island bottom tip should converge cleanly');
  }
});

test('camera presets include Torii Court and frame the sanctuary & colossal black hole cleanly', () => {
  assert.equal(CAMERA_PRESETS.length, 5);
  assert.equal(getCameraPreset('torii').id, 'torii');
  assert.equal(getCameraPreset('portico').id, 'portico');
  assert.equal(getCameraPreset('unknown' as CameraPresetId).id, 'establishing');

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

  // Colossal black hole sits massively behind the sanctuary (-Z)
  assert.ok(SANCTUARY_DIMS.blackHolePosition.z <= -100);
  assert.ok(SANCTUARY_DIMS.blackHoleEventHorizonRadius >= 28);
  assert.ok(SANCTUARY_DIMS.mainToriiZ > 24);
});

test('lighting and marble presets have valid hex colors, cosmic purple rim, and restrained bloom', () => {
  const hexPattern = /^#[0-9a-fA-F]{6}$/;

  for (const light of Object.values(LIGHTING_PRESETS)) {
    assert.match(light.skyTopHex, hexPattern);
    assert.match(light.skyHorizonHex, hexPattern);
    assert.match(light.fogHex, hexPattern);
    assert.match(light.sunColorHex, hexPattern);
    assert.match(light.cosmicPurpleRimHex, hexPattern);
    assert.ok(light.fogFar > light.fogNear);
    assert.ok(light.sunIntensity > 0 && light.sunIntensity <= 4);
    assert.ok(light.blackHoleIntensity > 0.5 && light.blackHoleIntensity <= 2);
    assert.ok(light.exposure >= 0.8 && light.exposure <= 1.2);
    assert.ok(light.bloomThreshold >= 1.05 && light.bloomThreshold <= 1.6);
    assert.ok(light.bloomStrength >= 0.12 && light.bloomStrength <= 0.4);
  }

  for (const finish of Object.values(MARBLE_FINISHES)) {
    assert.match(finish.baseHex, hexPattern);
    assert.match(finish.goldFiligreeHex, hexPattern);
    assert.match(finish.veinPrimaryHex, hexPattern);
    assert.ok(finish.roughnessBase >= 0.15 && finish.roughnessBase <= 0.65);
  }
});
