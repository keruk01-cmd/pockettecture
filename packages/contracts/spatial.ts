export type Position = {longitude:number;latitude:number;accuracy:number;timestamp:number};
export type Voxel = {x:number;y:number;z:number;color:string};
export const GRID=16,MAX_BLOCKS=4096;
export function editVoxel(blocks:Voxel[],point:{x:number;y:number;z:number},tool:'add'|'remove'|'paint',color:string):Voxel[]{
 if(!validVoxel({...point,color}))return blocks;
 const at=blocks.findIndex(b=>b.x===point.x&&b.y===point.y&&b.z===point.z);
 if(tool==='add'){if(at!==-1||blocks.length>=MAX_BLOCKS)return blocks;return [...blocks,{...point,color}];}
 if(at===-1)return blocks;return tool==='remove'?blocks.filter((_,i)=>i!==at):blocks.map((b,i)=>i===at?{...b,color}:b);
}
export function validVoxel(b:Voxel){return !!b&&[b.x,b.y,b.z].every(v=>Number.isInteger(v)&&v>=0&&v<GRID)&&/^#[0-9a-f]{6}$/i.test(b.color);}
export function sanitizeVoxels(data:unknown):Voxel[]{if(!Array.isArray(data))return [];const seen=new Map<string,Voxel>();for(const b of data.slice(0,MAX_BLOCKS)){if(validVoxel(b))seen.set(`${b.x},${b.y},${b.z}`,{x:b.x,y:b.y,z:b.z,color:b.color});}return [...seen.values()];}
export function editColumn(blocks:Voxel[],x:number,z:number,tool:'add'|'remove'|'paint',color:string):Voxel[]{
 if(!Number.isInteger(x)||!Number.isInteger(z)||x<0||z<0||x>=GRID||z>=GRID||!/^#[0-9a-f]{6}$/i.test(color))return blocks;
 const top=blocks.filter(b=>b.x===x&&b.z===z).sort((a,b)=>b.y-a.y)[0];
 if(tool==='add'){const y=top?top.y+1:0;if(y>=GRID||blocks.length>=MAX_BLOCKS)return blocks;return [...blocks,{x,y,z,color}];}
 if(!top)return blocks;return tool==='remove'?blocks.filter(b=>b!==top):blocks.map(b=>b===top?{...b,color}:b);
}
export function distanceMeters(a:{longitude:number;latitude:number},b:{longitude:number;latitude:number}){const rad=Math.PI/180,dlat=(b.latitude-a.latitude)*rad,dlon=(b.longitude-a.longitude)*rad;const h=Math.sin(dlat/2)**2+Math.cos(a.latitude*rad)*Math.cos(b.latitude*rad)*Math.sin(dlon/2)**2;return 6371008.8*2*Math.atan2(Math.sqrt(Math.min(1,h)),Math.sqrt(Math.max(0,1-h)));}
export function validCoordinate(p:{longitude:number;latitude:number}){return Number.isFinite(p.longitude)&&Number.isFinite(p.latitude)&&Math.abs(p.longitude)<=180&&Math.abs(p.latitude)<=90;}
export function checkLocation(p:Position|null,target:{longitude:number;latitude:number},now=Date.now()){
 if(!p)return 'NO_LOCATION';if(!validCoordinate(p)||!validCoordinate(target)||!Number.isFinite(p.accuracy)||p.accuracy<0||!Number.isFinite(p.timestamp))return 'INVALID_LOCATION';
 if(now-p.timestamp>15000||p.timestamp>now+5000)return 'STALE_LOCATION';if(p.accuracy>25)return 'LOW_ACCURACY';return distanceMeters(p,target)<=40?'OK':'OUTSIDE_RADIUS';
}
export function photoRelief(pixels:Uint8ClampedArray,width:number,height:number,depth:number):Voxel[]{
 const out:Voxel[]=[];const d=Math.min(4,Math.max(1,Math.round(depth)));for(let y=0;y<Math.min(GRID,height);y++)for(let x=0;x<Math.min(GRID,width);x++){const i=(y*width+x)*4;if(pixels[i+3]<80)continue;const rgb=[pixels[i],pixels[i+1],pixels[i+2]].map(c=>Math.min(255,Math.round(c/51)*51));const color='#'+rgb.map(c=>c.toString(16).padStart(2,'0')).join('');const thickness=1+Math.floor((1-(rgb[0]+rgb[1]+rgb[2])/765)*(d-1));for(let z=0;z<thickness;z++)out.push({x,y:Math.min(GRID,height)-1-y,z,color});}return out;
}
