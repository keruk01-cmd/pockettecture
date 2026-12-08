// Merge coplanar voxel faces only when color and semantic part are identical.
// This preserves occupied volume, openings, silhouette and all material boundaries.
export function greedyFaces(faces){
 const groups=new Map();
 for(const f of faces){const axis=f.n.findIndex(n=>n!==0),axes=[0,1,2].filter(n=>n!==axis),plane=f.v[0][axis],u=Math.min(...f.v.map(p=>p[axes[0]])),v=Math.min(...f.v.map(p=>p[axes[1]])),key=[axis,f.n[axis],plane,f.part,f.color].join('|');let g=groups.get(key);if(!g){g={axis,axes,template:f,cells:new Set()};groups.set(key,g);}g.cells.add(u+','+v);}
 const result=[];
 for(const g of groups.values()){const {cells,axes,template}=g,items=[...cells].map(k=>k.split(',').map(Number)).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
  for(const [u,v] of items){if(!cells.has(u+','+v))continue;let width=1,height=1;while(cells.has((u+width)+','+v))width++;outer:while(true){for(let i=0;i<width;i++)if(!cells.has((u+i)+','+(v+height)))break outer;height++;}
   for(let j=0;j<height;j++)for(let i=0;i<width;i++)cells.delete((u+i)+','+(v+j));
   const minU=Math.min(...template.v.map(p=>p[axes[0]])),minV=Math.min(...template.v.map(p=>p[axes[1]]));result.push({...template,v:template.v.map(p=>{const out=[...p];out[axes[0]]=u+(p[axes[0]]-minU)*width;out[axes[1]]=v+(p[axes[1]]-minV)*height;return out;})});
  }
 }
 return result;
}
