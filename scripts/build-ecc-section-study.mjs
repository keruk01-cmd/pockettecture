import {extendEccLandings} from './ecc-landings.mjs';
// Rebuild the ECC guide experiment from the same geometry as the v02 map asset.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {Raycaster, Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {VoxelModel} from './seoul-study-models.mjs';
import {civicStudies} from './civic-landmarks.mjs';
import {faces, glb, render} from './voxel-artifacts.mjs';
import {greedyFaces} from './greedy-voxel-mesh.mjs';

const baselineFile = new URL('../apps/web/public/studies/seoul-100/PT-017_Civic_v02.glb', import.meta.url);
const output = new URL('../docs/modeling/records/PT-017_v03/', import.meta.url);
const [, build, pitch, description] = civicStudies.find(([id]) => id === 17);
const study = new VoxelModel('PT-017', '이화여대 ECC', 'SeoulAsset017', pitch, description);
build(study);
const original = study.finish();
const originalFaces = greedyFaces(faces(original));
const baseline = fs.readFileSync(baselineFile);
assert.equal(createHash('sha256').update(baseline).digest('hex'),
  'afb39f617ae6bf9d853b9b1897e458954e8bed966bcd1984b259c0411e3767ae');
assert.ok(glb(original, originalFaces).equals(baseline), 'v02 geometry must match the archived comparison input');

// Extend the two approach surfaces across the five-cell site margin.
// Follow the roof shoulders at the seam and widen the paved landing outwards.
extendEccLandings(study, original.cells, true);
const revised = study.finish();
const exposed = faces(revised);
const merged = greedyFaces(exposed);
const rawFile = glb(revised, exposed);
const finalFile = glb(revised, merged);

// Read back the exported triangles. Measure the first surface hit from above
// at every cell centre across the full eleven-cell pedestrian strip.
async function inspect(buffer) {
  const data = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
  const {scene} = await new GLTFLoader().parseAsync(data, '');
  scene.updateMatrixWorld(true);
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
  const lanes = [];
  for (let x = -5; x <= 5; x++) {
    const heights = [];
    for (let z = 49; z >= -49; z--) {
      ray.ray.origin.set((x + 0.5) * pitch, 100, (z + 0.5) * pitch);
      const [hit] = ray.intersectObject(scene);
      assert.ok(hit, 'missing floor at ' + [x, z]);
      heights.push(Math.round(hit.point.y / pitch));
    }
    lanes.push(heights);
  }
  let triangles = 0, meshes = 0;
  scene.traverse(object => {
    if (object.isMesh) {
      triangles += object.geometry.index.count / 3;
      meshes++;
    }
  });
  return {lanes, triangles, meshes, bytes: buffer.length};
}
const before = await inspect(baseline);
const after = await inspect(finalFile);
const raw = await inspect(rawFile);
assert.deepEqual(after.lanes, raw.lanes, 'optimisation changed the walking surface');
for (const [i, lane] of after.lanes.entries()) {
  const old = before.lanes[i];
  assert.deepEqual([old[5] - old[4], old[93] - old[94]], [9, 10]);
  assert.deepEqual(lane.slice(5, 94), old.slice(5, 94));
  assert.equal(lane[5], lane[4]);
  assert.equal(lane[93], lane[94]);
  assert.ok(lane.every((y, j) => j === 0 || Math.abs(y - lane[j - 1]) <= 1));
}

const framePoints = [];
for (const x of [-24, 25]) for (const y of [0, 14]) for (const z of [-49, 50]) framePoints.push([x, y, z]);
const views = [
  ['남쪽 경사로', 22, 28], ['북쪽 대계단', 202, 28],
  ['두 동 사이의 보행축', 0, 82], ['진입로에서 본 계곡', 5, 12]
];
function imagePair([name, azimuth, elevation]) {
  const images = [originalFaces, merged].map((mesh, i) => {
    const bytes = render(mesh, {azimuth, elevation, framePoints});
    return '<figure><figcaption>' + ['기존 v02', '개정 v03'][i] + '</figcaption><img alt="' +
      name + ' ' + ['기존', '개정'][i] + '" src="data:image/png;base64,' + bytes.toString('base64') + '"></figure>';
  });
  return '<section><h2>' + name + '</h2><div class="pair">' + images.join('') + '</div></section>';
}
function sectionFigure() {
  const lines = [before, after].map(({lanes}, index) => {
    const heights = lanes[5];
    let path = 'M 12 ' + (110 - heights[0] * 7);
    for (const [i, height] of heights.entries()) path += ' V ' + (110 - height * 7) + ' H ' + (12 + (i + 1) * 5);
    return '<path d="' + path + '" fill="none" stroke="' + ['#ac4a31', '#19665a'][index] +
      '" stroke-width="3" ' + (index === 0 ? '' : 'stroke-dasharray="5 3"') + '/>';
  });
  return '<svg viewBox="0 0 520 132" role="img" aria-label="중앙 보행선 단면. 기존 양 끝에 낙차가 있고 개정안에서는 마당이 같은 높이로 이어진다.">' +
    '<path d="M37 12V106 M482 12V106" stroke="#bbb" stroke-dasharray="2 3"/>' + lines.join('') +
    '<g font-size="11" fill="#333"><text x="12" y="125">남쪽 진입 마당</text><text x="260" y="125" text-anchor="middle">계곡 바닥</text><text x="507" y="125" text-anchor="end">북쪽 계단참</text></g></svg>';
}
const html = `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>이화여대 ECC · 보행 단면 비교</title><style>
*{box-sizing:border-box}body{max-width:940px;margin:auto;padding:28px 4vw 56px;font:16px/1.6 system-ui,sans-serif;color:#25332e;background:#fafbf8}
h1{font-size:clamp(23px,4vw,36px);margin:.2em 0}h2{font-size:19px;margin:20px 0 6px}p{margin:6px 0}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:10px}figure{margin:0}figcaption{font-weight:600}img,svg{display:block;width:100%}
svg{background:white}.old{color:#ac4a31}.new{color:#19665a}a{color:#19665a}
</style><main><h1>이화여대 ECC의 보행 단면</h1>
<p>남쪽 경사로와 북쪽 대계단이 바깥 마당에 닿는 두 지점을 비교했다.</p>
<h2>중앙 보행선</h2><p><b class="old">실선 · 기존 v02</b>　<b class="new">점선 · 개정 v03</b></p>` +
  sectionFigure() + '<p>세로 점선은 마당 접점이다. 남쪽 단차는 9칸에서 0칸으로, 북쪽은 10칸에서 0칸으로 줄었다. 높이는 모델 격자 단위이고 단면의 세로축은 1.4배 확대했다.</p>' +
  views.map(imagePair).join('') + '<p><a href="PT-017_Civic_v03.glb" download>개정 모델 GLB 다운로드</a></p></main></html>';
fs.mkdirSync(output, {recursive: true});
fs.writeFileSync(new URL('PT-017_Civic_v03.glb', output), finalFile);
fs.writeFileSync(new URL('comparison.html', output), html);
for (const [stage, {triangles, meshes, bytes}] of Object.entries({before, raw, after}))
  console.log(stage, {triangles, meshes, bytes});
