import {validCoordinate,type Position} from './spatial.ts';
import {inSeoul} from './seoul.ts';
export const EXPLORE_RADIUS=180,EXPLORE_CELL=25;
const east=111320*Math.cos(37.566*Math.PI/180),north=110574;
export function cellCenter(key:string){const [x,y]=key.split(':').map(Number);return {longitude:126.991+x*EXPLORE_CELL/east,latitude:37.566+y*EXPLORE_CELL/north};}
export function explorationCell(p:Position,now=Date.now()):string|null {
 if(!validCoordinate(p)||!Number.isFinite(p.accuracy)||p.accuracy<0||p.accuracy>150||!Number.isFinite(p.timestamp)||now-p.timestamp>60000||p.timestamp>now+5000||!inSeoul(p))return null;
 return `${Math.round((p.longitude-126.991)*east/EXPLORE_CELL)}:${Math.round((p.latitude-37.566)*north/EXPLORE_CELL)}`;
}
export function restoreExploration(raw:string|null):Set<string>{
 try{const data=JSON.parse(raw||'null');if(data?.version!==1||!Array.isArray(data.cells))return new Set();
 return new Set(data.cells.filter((s:unknown)=>typeof s==='string'&&/^-?\d{1,5}:-?\d{1,5}$/.test(s)&&inSeoul(cellCenter(s))).slice(0,100000));
 }catch{return new Set();}
}
