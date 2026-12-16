import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {inspectSupports} from './inspect-seoul-supports.mjs';

// Heights are the top faces of cubes in each reconstruction's own design grid.
// Follow several parallel walking lines and require at least three empty cells above each tread.
export const approachProfiles={
  'PT-073_v03':function(column){
    for(let x=-4;x<=4;x++)for(let z=31;z>=10;z--){
      const floor=z>30?3:z>20?4+Math.floor((30-z)/2):8;
      walk(column,x,z,floor);
    }
  },
  'PT-060_v03':function(column){
    for(let x=-2;x<=2;x++)for(let z=27;z>=6;z--){
      const floor=z>26?3:z>18?4+Math.floor((26-z)/2):7;
      walk(column,x,z,floor);
    }
  },
  'PT-108_v03':function(column){
    for(let x=-3;x<=3;x++)for(let z=17;z>=9;z--)walk(column,x,z,z===17?3:4);
    assert.ok(solid(column,0,8,5),'back of recessed entrance');
    assert.ok(solid(column,0,14,10),'entrance soffit');
  },
  'PT-085_v03':function(column){
    for(let x=23;x<=27;x++)for(let z=30;z>=13;z--){
      const floor=1+Math.max(2,Math.min(10,3+Math.floor((29-z)/2)));
      walk(column,x,z,floor);
    }
    for(let z=12;z<=14;z++)for(let x=17;x<=27;x++)walk(column,x,z,11);
  }
};
function solid(column,x,z,y){
  const edges=column(x,z);
  for(let i=0;i<edges.length;i+=2)if(edges[i]<=y&&y<edges[i+1])return true;
  return false;
}
function walk(column,x,z,floor){
  assert.ok(solid(column,x,z,floor-1),'missing floor '+[x,floor,z]);
  for(let y=floor;y<floor+3;y++)assert.ok(!solid(column,x,z,y),'blocked approach '+[x,y,z]);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)for(const [name,check] of Object.entries(approachProfiles)){
  await inspectSupports('apps/web/public/studies/model-rules/models/'+name+'.glb',check);
  console.log(name+' · 접근면과 문턱 연결 확인');
}

