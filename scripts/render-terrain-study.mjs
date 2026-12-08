import fs from 'node:fs';
import * as THREE from 'three';
import {Terrain} from '../apps/web/src/terrain.ts';
import {fromMeters,surfacePoint} from '../apps/web/src/planetGeometry.ts';
import {render} from './voxel-artifacts.mjs';
const terrain=new Terrain();terrain.grid=JSON.parse(fs.readFileSync('apps/web/public/terrain/seoul-elevation.json','utf8'));
const origin={longitude:126.9882,latitude:37.5512};
fs.mkdirSync('.local/previews',{recursive:true});
for(const multiplier of [1,2,4]){
 terrain.setMultiplier(multiplier);const faces=[];
 for(let z=-1400;z<1400;z+=25)for(let x=-1400;x<1400;x+=25){
  const corners=[[x,z],[x,z+25],[x+25,z+25],[x+25,z]].map(([a,b])=>surfacePoint(a,b,terrain.height(fromMeters(a,b,origin))));
  for(const indices of [[0,1,2],[0,2,3]]){const [a,b,c]=indices.map(i=>corners[i]),normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
   const h=terrain.height(fromMeters(x,z,origin))/multiplier,color=new THREE.Color('#a6bf83').lerp(new THREE.Color('#48765b'),Math.min(1,h/270)).multiplyScalar(.65+.35*Math.max(0,normal.dot(new THREE.Vector3(-.3,1,.5).normalize())));
   faces.push({v:[a.toArray(),b.toArray(),c.toArray(),c.toArray()],n:normal.toArray(),color:'#'+color.getHexString()});
  }
 }
 fs.writeFileSync(`.local/previews/namsan-terrain-${multiplier}x.png`,render(faces,{elevation:25}));
}
