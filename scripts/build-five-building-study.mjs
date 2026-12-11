import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {VoxelModel} from './seoul-study-models.mjs';
import {faces, glb, render} from './voxel-artifacts.mjs';
import {greedyFaces} from './greedy-voxel-mesh.mjs';

const studies = new URL('../apps/web/public/studies/', import.meta.url);
const out = new URL('model-rules/', studies);
fs.mkdirSync(new URL('views/', out), {recursive: true});
fs.mkdirSync(new URL('models/', out), {recursive: true});
const saved = (stem, ext) => fs.readFileSync(new URL('seoul-100/' + stem + ext, studies));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
function metadata(bytes) {
  const doc = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
  const triangles = doc.meshes.flatMap(m => m.primitives).reduce((n, p) => n + doc.accessors[p.indices].count / 3, 0);
  return {english:doc.scenes[0].name, triangles, meshes:doc.meshes.length, bytes:bytes.length};
}
function readModel(stem) {
  const file = saved(stem, '.glb');
  const model = JSON.parse(saved(stem, '.voxels.json'));
  model.english = metadata(file).english;
  const exposed = faces(model);
  assert.ok(glb(model, exposed).equals(file), stem + ' voxel source and GLB differ');
  return {model, mesh:greedyFaces(exposed), file};
}

// Compare every exposed unit square after exporting, including normal, part and
// vertex colour. Equal triangle counts alone would miss a filled gap or a lost post.
function surfaceCoverage(bytes,pitch) {
  const size=bytes.readUInt32LE(12), doc=JSON.parse(bytes.subarray(20,20+size));
  const bin=20+size+8, keys=[];
  function attribute(index) {
    const acc=doc.accessors[index], view=doc.bufferViews[acc.bufferView];
    return new Float32Array(bytes.buffer,bytes.byteOffset+bin+view.byteOffset,acc.count*3);
  }
  for(const mesh of doc.meshes) for(const primitive of mesh.primitives) {
    const {POSITION,NORMAL,COLOR_0}=primitive.attributes;
    const pos=attribute(POSITION), normal=attribute(NORMAL), color=attribute(COLOR_0);
    for(let offset=0;offset<pos.length;offset+=12) {
      const n=[...normal.subarray(offset,offset+3)], axis=n.findIndex(v=>v!==0);
      const [u,v]=[0,1,2].filter(i=>i!==axis);
      const coords=i=>[0,3,6,9].map(j=>Math.round(pos[offset+i+j]/pitch));
      const us=coords(u), vs=coords(v);
      const key=[mesh.name,n,coords(axis)[0],color.subarray(offset,offset+3)].join('|');
      for(let a=Math.min(...us);a<Math.max(...us);a++) for(let b=Math.min(...vs);b<Math.max(...vs);b++) keys.push(key+'|'+a+','+b);
    }
  }
  return sha(keys.sort().join('\n'));
}

function pavilion(m) {
  m.cut(-21, 6, -13, 20, 13, 13);
  const postsX = [-18,-13,-8,-3,2,7,12,17];
  for (const x of postsX) for (const z of [-10,-6,-2,2,6,10])
    m.box(x, 6, z, x+1, 13, z+1, '#ded6c7');
  // The occupied upper storey has a single hipped-and-gabled roof.
  m.cut(-24, 23, -16, 24, 37, 16);
  for (let x = -23; x <= 22; x++) for (let z = -15; z <= 14; z++) {
    const fromEnd = Math.min(x+23, 22-x);
    const fromEave = Math.min(z+15, 14-z);
    const gable = fromEnd < 5 ? Math.min(fromEave, fromEnd) : fromEave;
    const hip = Math.round(gable * .68);
    const cornerLift = Math.max(0, 2 - Math.floor((fromEnd + fromEave) / 3));
    const y = 23 + hip + cornerLift;
    m.box(x, Math.max(23, y-1), z, x, y, z, '#435759');
    if (fromEnd === 5 && fromEave > 5) m.box(x, 26, z, x, y-1, z, '#866044');
  }
}
function monument(m) {
  m.cut(-11, 26, -6, 10, 29, 5);
  // Four corner posts and continuous rails around an open roof terrace.
  for (const z of [-5, 4]) {
    m.box(-10, 28, z, 9, 28, z, '#d4c7ad');
    for (let x = -9; x <= 9; x += 2) m.box(x, 26, z, x, 27, z, '#d4c7ad');
  }
  for (const x of [-10, 9]) {
    m.box(x, 28, -5, x, 28, 4, '#d4c7ad');
    for (let z = -5; z <= 4; z += 2) m.box(x, 26, z, x, 27, z, '#d4c7ad');
  }
  for (const x of [-10, 8]) for (const z of [-5, 3]) m.box(x, 26, z, x+1, 29, z+1, '#c6bca7');
}
function tower(m) {
  m.cut(-4, 95, -4, 4, 108, 4);
  // The base surface is y=3. At this pitch 101 vertical cells represent 555.5 m.
  for (const sign of [-1,1]) for (let y = 95; y <= 103; y++) {
    const thickness = y <= 100 ? 2 : 1;
    const depth = y <= 97 ? 3 : y <= 101 ? 2 : 1;
    for (let i = 0; i < thickness; i++) for (let z = -depth; z <= depth; z++) {
      if (2+i+Math.abs(z) <= 4)
        m.put(sign*(2+i), y, z, Math.abs(z) === Math.min(depth,2-i) ? '#d8e1df' : '#83bfc8');
    }
  }
}
const cases = [
  ['PT-001_SeoulAsset001_v01', pavilion, [28,19], [15,73], c => c.part === 'building' && c.y >= 6 && c.y <= 13],
  ['PT-019_SeoulAsset019_v01', monument, [16,15], [28,32], c => c.part === 'building' && c.y >= 24],
  ['PT-028_LotteWorldTower_v01', tower, [18,10], [14,11], c => c.part === 'building' && c.y >= 92]
];
function corners(meshes) {
  const lo = [Infinity,Infinity,Infinity], hi = [-Infinity,-Infinity,-Infinity];
  for (const mesh of meshes) for (const f of mesh) for (const v of f.v) for (let i=0;i<3;i++) {
    lo[i] = Math.min(lo[i], v[i]); hi[i] = Math.max(hi[i], v[i]);
  }
  return [lo[0],hi[0]].flatMap(x => [lo[1],hi[1]].flatMap(y => [lo[2],hi[2]].map(z => [x,y,z])));
}
function views(id, name, meshes, [azimuth,elevation]) {
  const framePoints = corners(meshes);
  meshes.forEach((mesh,i) => fs.writeFileSync(new URL('views/'+id+'-'+name+'-'+['before','after'][i]+'.png', out),
    render(mesh,{azimuth,elevation,framePoints})));
}

// Return horizontal runs of occupied columns; adjoining cells belong to the same post.
function runs(sequence) {
  return sequence.reduce((n, occupied, i) => n + Number(occupied && !sequence[i-1]), 0);
}
function checks(id, model) {
  const cells = new Set(model.cells.map(c => [c.x,c.y,c.z].join(',')));
  const at = (x,y,z) => cells.has([x,y,z].join(','));
  const xs = Array.from({length:41}, (_,i)=>i-20), zs = Array.from({length:27}, (_,i)=>i-13);
  if (id==='PT-001') {
    const cols = runs(xs.map(x=>zs.some(z=>at(x,9,z))));
    const rows = runs(zs.map(z=>xs.some(x=>at(x,9,z))));
    const occupied=new Set(xs.flatMap(x=>zs.filter(z=>at(x,9,z)).map(z=>x+','+z)));
    let posts=0;
    while(occupied.size) {
      posts++;
      const stack=[occupied.values().next().value];
      while(stack.length) {
        const cell=stack.pop();
        if(!occupied.delete(cell)) continue;
        const [x,z]=cell.split(',').map(Number);
        for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) stack.push([x+dx,z+dz].join(','));
      }
    }
    return {cols,rows,posts};
  }
  if (id==='PT-019') {
    // Count empty runs through the full thickness between the outer corner piers.
    const inner = xs.filter(x=>x>=-8 && x<=7);
    const through = (x,y) => zs.every(z=>!at(x,y,z));
    return {railOpenings:runs(inner.map(x=>through(x,27))), archWidth:xs.filter(x=>x>=-9&&x<=8&&through(x,9)).length};
  }
  const above = model.cells.filter(c=>c.y>=95);
  const attached = new Set(model.cells.filter(c=>c.y===94).map(c=>[c.x,c.y,c.z].join(',')));
  for (const c of above.sort((a,b)=>a.y-b.y)) {
    if (attached.has([c.x,c.y-1,c.z].join(','))) attached.add([c.x,c.y,c.z].join(','));
  }
  const top = Math.max(...above.map(c=>c.y));
  return {height:(top+1-3)*model.pitch, topBlades:runs(xs.map(x=>zs.some(z=>at(x,top,z)))),
    detachedTipCells:above.filter(c=>c.y>=top-3&&!attached.has([c.x,c.y,c.z].join(','))).length};
}
for (const [stem, edit, angle, detailAngle, selected] of cases) {
  const before = readModel(stem), {id,english,pitch} = before.model;
  const m = new VoxelModel(id, id, english, pitch, '');
  for (const c of before.model.cells) m.put(c.x,c.y,c.z,c.color,c.part);
  edit(m);
  const after = m.finish(), exposed = faces(after), mesh = greedyFaces(exposed);
  const raw = glb(after,exposed), final = glb(after,mesh);
  const old = checks(id,before.model), next = checks(id,after);
  if (id==='PT-001') assert.deepEqual([old.posts,next.cols,next.rows,next.posts],[24,8,6,48]);
  if (id==='PT-019') { assert.equal(old.railOpenings,0); assert.ok(next.railOpenings>=5); assert.equal(old.archWidth,next.archWidth); }
  if (id==='PT-028') { assert.equal(next.topBlades,2); assert.equal(next.detachedTipCells,0); assert.equal(next.height,555.5); }
  const path=new URL('models/'+id+'_v02.glb',out);
  fs.writeFileSync(path,final);
  assert.equal(surfaceCoverage(fs.readFileSync(path),pitch),surfaceCoverage(raw,pitch),id+' changed surface during optimisation');
  views(id,'whole',[before.mesh,mesh],angle);
  const sections = [before.model,after].map(model=>greedyFaces(faces({...model,cells:model.cells.filter(selected)})));
  views(id,'detail',sections,detailAngle);
  console.log(JSON.stringify({id,old,next,original:metadata(before.file),originalSha:sha(before.file),raw:metadata(raw),final:metadata(final)}));
}

// DDP revisions used different pitches and site origins. Register their building
// centres horizontally and express both in metres above the local ground plane.
const ddp = ['PT-007_SeoulAsset007_v03','PT-007_DDP_v04'].map(stem=>{
  const {model,mesh,file} = readModel(stem), building = mesh.filter(f=>f.part==='building');
  const bounds = corners([building]), low=bounds[0], high=bounds.at(-1);
  const origin=[(low[0]+high[0])/2,0,(low[2]+high[2])/2];
  const world=mesh.map(f=>({...f,v:f.v.map(p=>p.map((v,i)=>(v-origin[i])*model.pitch))}));
  const height=(south)=>{
    const cells=model.cells.filter(c=>c.part==='building' && (south ? c.z>=high[2]-(high[2]-low[2])*.25 : c.z<low[2]+(high[2]-low[2])*.25));
    return cells.reduce((h,c)=>Math.max(h,c.y+1-3),0)*model.pitch;
  };
  console.log(stem,sha(file),{north:height(false),south:height(true)});
  return world;
});
views('PT-007','whole',ddp,[30,25]);
views('PT-007','detail',ddp.map(mesh=>mesh.filter(f=>f.part==='building')),[90,5]);

const eccPage=fs.readFileSync(new URL('../docs/modeling/records/PT-017_v03/comparison.html',import.meta.url),'utf8');
const eccImages=[...eccPage.matchAll(/src="data:image\/png;base64,([^"]+)"/g)];
assert.equal(eccImages.length,8);
for(const [i,file] of ['whole-before','whole-after','detail-before','detail-after'].entries())
  fs.writeFileSync(new URL('views/PT-017-'+file+'.png',out),Buffer.from(eccImages[i][1],'base64'));
