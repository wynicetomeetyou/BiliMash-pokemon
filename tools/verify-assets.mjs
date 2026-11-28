import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { BALLS, SPECIES } from '../src/rules.js';

const extension = new URL('../extension/', import.meta.url);
const read = file => readFile(new URL(file, extension));
const manifest = JSON.parse(await read('manifest.json'));
assert.equal(manifest.name, 'BiliMash · 棱镜生物志');
assert.equal(manifest.version, '1.0.0');
assert.equal(SPECIES.length, 12);

async function verifyPng(file) {
  const bytes = await read(file);
  assert.equal(bytes.readUInt32BE(0), 0x89504e47, file);
  assert.equal(bytes.subarray(12, 16).toString(), 'IHDR', file);
  assert.ok(bytes.readUInt32BE(16) > 0 && bytes.readUInt32BE(20) > 0, file);
}

async function verifyWav(file) {
  const bytes = await read(file);
  assert.equal(bytes.subarray(0, 4).toString(), 'RIFF', file);
  assert.equal(bytes.subarray(8, 12).toString(), 'WAVE', file);
  assert.ok(bytes.length > 4000, file);
}

for (const specimen of SPECIES) {
  const model = await read(`assets/models/${specimen.model}.glb`);
  assert.equal(model.subarray(0, 4).toString(), 'glTF', specimen.name);
  assert.equal(model.readUInt32LE(4), 2);
  assert.equal(model.readUInt32LE(8), model.length);
  const data = JSON.parse(model.subarray(20, 20 + model.readUInt32LE(12)).toString());
  assert.equal(data.asset.generator, 'BiliMash Prism Geometry');
  assert.ok(data.meshes.length >= 5, specimen.name);
  assert.deepEqual(data.animations.map(clip => clip.name), ['idle', 'attack', 'happy', 'run']);
  await verifyPng(`assets/portraits/${specimen.id}.png`);
  await verifyWav(`assets/audio/voice-${specimen.id}.wav`);
}

for (const item of Object.values(BALLS)) await verifyPng(`assets/sprites/${item.image}.png`);
for (const file of Object.values(manifest.icons)) await verifyPng(file);
for (const folder of ['fx-ready', 'journey', 'sprites', 'ui']) {
  for (const entry of await readdir(new URL(`assets/${folder}/`, extension))) {
    if (entry.endsWith('.png')) await verifyPng(`assets/${folder}/${entry}`);
  }
}
for (const file of ['field', 'encounter']) await verifyWav(`assets/audio/${file}.wav`);
console.log('Verified 12 original animated models, 12 portraits, voice cues, soundtracks and packaged artwork.');
