import fs from 'node:fs';
import * as THREE from 'three';
import {vehicleGeometry} from '../apps/web/src/cityLifeModels.ts';
import {render} from './voxel-artifacts.mjs';
const geometry=vehicleGeometry('bus'),position=geometry.getAttribute('position'),normal=geometry.getAttribute('normal'),colors=geometry.getAttribute('color'),mask=geometry.getAttribute('bodyMask'),faces=[];
for(let i=0;i<position.count;i+=4){const color=new THREE.Color().fromBufferAttribute(colors,i);if(mask.getX(i))color.multiply(new THREE.Color('#297dcc'));faces.push({n:[normal.getX(i),normal.getY(i),normal.getZ(i)],v:[0,1,3,2].map(k=>[position.getX(i+k),position.getY(i+k),position.getZ(i+k)]),color:'#'+color.getHexString()});}
fs.mkdirSync('.local/previews',{recursive:true});fs.writeFileSync('.local/previews/bus-v2.png',render(faces,{elevation:20}));geometry.dispose();
