import fs from 'node:fs';
import * as THREE from 'three';
import {cloudGeometry} from '../apps/web/src/skyArt.ts';
import {render} from './voxel-artifacts.mjs';
const g=cloudGeometry(),p=g.getAttribute('position'),n=g.getAttribute('normal'),c=g.getAttribute('color'),faces=[];
for(let i=0;i<p.count;i+=3){const points=[0,1,2,2].map(k=>[p.getX(i+k),p.getY(i+k),p.getZ(i+k)]);faces.push({v:points,n:[n.getX(i),n.getY(i),n.getZ(i)],color:'#'+new THREE.Color().fromBufferAttribute(c,i).getHexString()});}
fs.mkdirSync('.local/previews',{recursive:true});fs.writeFileSync('.local/previews/cloud-v2.png',render(faces,{elevation:24}));g.dispose();
