import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {AnimationClip, AnimationMixer} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {makeEggs, positionEggs} from './mapEggs.ts';

const library = new URL('../public/studies/model-rules/', import.meta.url);
const catalog = JSON.parse(readFileSync(new URL('catalog.json', library)));
const eggs = makeEggs();

for (const entry of catalog.filter(item => item.category === 'animal')) {
  test(entry.id + ' starts with the comparison mesh and plays its published movement at every site', async () => {
    const version = entry.versions.at(-1);
    const bytes = readFileSync(new URL(version.url, library));
    const {scene, animations} = await new GLTFLoader().parseAsync(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
    const reference = scene.getObjectByName('Animal');
    const movement = animations.find(c => c.name === (entry.id === 'EG-dolphin' ? 'Swim' : 'Walk'));
    const mixer = new AnimationMixer(scene);
    mixer.clipAction(new AnimationClip(movement.name, movement.duration,
      movement.tracks.filter(track => !track.name.startsWith('Travel.')))).play();
    const sites = eggs.children.filter(a => entry.id === 'EG-' + a.userData.kind);
    assert.ok(sites.length > 0);
    for (const site of sites) {
      assert.equal(site.userData.modelRevision, version.key);
      const animal = site.getObjectByName('Animal');
      assert.deepEqual(animal.children.map(m => m.name), reference.children.map(m => m.name));
      for (const mesh of animal.children) {
        const original = reference.getObjectByName(mesh.name);
        for (const name of ['position', 'color']) {
          const a = mesh.geometry.getAttribute(name), b = original.geometry.getAttribute(name);
          assert.equal(a.itemSize, b.itemSize);
          assert.equal(a.normalized, b.normalized);
          assert.deepEqual(a.array, b.array);
        }
        assert.deepEqual(Array.from(mesh.geometry.index.array), Array.from(original.geometry.index.array));
        for (const key of ['type', 'roughness', 'metalness', 'vertexColors', 'flatShading', 'side']) {
          assert.equal(mesh.material[key], original.material[key], mesh.name + ' ' + key);
        }
        assert.ok(mesh.material.color.equals(original.material.color));
      }
      for (const seconds of [0, .37, 1.24, 2.7, 6.5, 8]) {
        positionEggs(eggs, site.userData.coordinate, 40000, () => 0, seconds);
        mixer.setTime(seconds + site.userData.coordinate.longitude);
        for (const part of [animal, ...animal.children]) {
          const counterpart = reference.getObjectByName(part.name);
          part.updateMatrix(); counterpart.updateMatrix();
          assert.ok(part.matrix.elements.every((n, i) => Math.abs(n - counterpart.matrix.elements[i]) < 1e-5),
            part.name + ' at ' + seconds);
        }
      }
    }
  });
}
