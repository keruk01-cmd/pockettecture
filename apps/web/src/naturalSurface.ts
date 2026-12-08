import type {Map as TileMap} from 'maplibre-gl';
import {elevationAt,type TerrainGrid} from './terrain.ts';

import {lines,roadClearance,type LineFeature} from './cityRoutes.ts';
import {inSeoul} from '../../../packages/contracts/seoul.ts';
import {seoulBoundary} from '../../../packages/contracts/seoul-boundary.ts';

const SIZE=1024;
function canvas(){const c=document.createElement('canvas');c.width=c.height=SIZE;return c;}
// A cached texture overlay: no extra scene meshes or per-frame terrain sampling.
export class NaturalSurface {
 readonly image=canvas();readonly mask=canvas();private multiplier=0;private key='';private grid:TerrainGrid|null=null;wave={x:0,y:0,scale:1};
 paint(map:TileMap,grid:TerrainGrid|null,key:string,multiplier=2){
  if(key===this.key&&grid===this.grid&&multiplier===this.multiplier)return this.image;this.key=key;this.grid=grid;this.multiplier=multiplier;
  const ctx=this.image.getContext('2d')!,mask=this.mask.getContext('2d')!;
  ctx.clearRect(0,0,SIZE,SIZE);mask.clearRect(0,0,SIZE,SIZE);
  if(!map.isStyleLoaded())return this.image;
  const water=map.querySourceFeatures('city',{sourceLayer:'water'}),roads=map.querySourceFeatures('city',{sourceLayer:'transportation'});
  const polygon=(target:CanvasRenderingContext2D,features:LineFeature[])=>{for(const f of features){const polygons=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.type==='MultiPolygon'?f.geometry.coordinates:[];
   for(const rings of polygons){target.beginPath();for(const ring of rings){ring.forEach((c:number[],i:number)=>{const p=map.project([c[0],c[1]]);if(i)target.lineTo(p.x,p.y);else target.moveTo(p.x,p.y);});target.closePath();}target.fill('evenodd');}
  }};
  const metersToPixels=(longitude:number,latitude:number,meters:number)=>{const p=map.project([longitude,latitude]),q=map.project([longitude+meters/(111320*Math.cos(latitude*Math.PI/180)),latitude]);return Math.abs(q.x-p.x);};
  const eraseRoads=(target:CanvasRenderingContext2D)=>{target.save();target.globalCompositeOperation='destination-out';target.strokeStyle='#000';target.lineCap='round';target.lineJoin='round';for(const road of roads){if(road.properties?.brunnel==='tunnel')continue;for(const line of lines([road])){if(!line.length)continue;target.lineWidth=Math.max(3,metersToPixels(line[0].longitude,line[0].latitude,roadClearance(road)*2));target.beginPath();line.forEach((c,i)=>{const p=map.project([c.longitude,c.latitude]);if(i)target.lineTo(p.x,p.y);else target.moveTo(p.x,p.y);});target.stroke();}}target.restore();};
  // Continuous slope-based granite exposure, without elevation lines.
  if(grid){const step=8,n=SIZE/step+1,heights=new Float32Array(n*n),allowed=new Uint8Array(n*n);
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){const p=map.unproject([x*step,y*step]),c={longitude:p.lng,latitude:p.lat};heights[y*n+x]=elevationAt(grid,c);allowed[y*n+x]=inSeoul(c)?1:0;}
   const center=map.getCenter(),cellMeters=step/Math.max(.001,metersToPixels(center.lng,center.lat,1));
   const rockCanvas=document.createElement('canvas');rockCanvas.width=rockCanvas.height=n;const rockContext=rockCanvas.getContext('2d')!,pixels=rockContext.createImageData(n,n);
   for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){const i=y*n+x,h=heights[i],slope=Math.hypot(heights[i+1]-heights[i-1],heights[i+n]-heights[i-n])*multiplier/(cellMeters*2);if(!allowed[i])continue;
    const t=Math.max(0,Math.min(1,(slope-.55)/.55)),rock=t*t*(3-2*t),p=map.unproject([x*step,y*step]);
    const grain=Math.sin(p.lng*28000+p.lat*14000)*Math.sin(p.lat*23000-p.lng*9000),shade=grain*9;
    const altitude=Math.max(0,Math.min(1,(h-25)/300)),green=[217+(84-217)*altitude,223+(155-223)*altitude,194+(119-194)*altitude],granite=[184+shade,183+shade,171+shade];
    for(let c=0;c<3;c++)pixels.data[i*4+c]=green[c]*(1-rock)+granite[c]*rock;
    pixels.data[i*4+3]=(.8+rock*.15)*255;
   }rockContext.putImageData(pixels,0,0);ctx.imageSmoothingEnabled=true;ctx.drawImage(rockCanvas,0,0,SIZE+step,SIZE+step);eraseRoads(ctx);ctx.save();ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#000';polygon(ctx,water);polygon(ctx,map.querySourceFeatures('city',{sourceLayer:'building'}));ctx.restore();
  }
  mask.fillStyle='#fff';polygon(mask,water);eraseRoads(mask);
  const anchor=map.project([126.98,37.53]);this.wave={x:anchor.x,y:anchor.y,scale:metersToPixels(126.98,37.53,300)};mask.save();mask.globalCompositeOperation='destination-in';polygon(mask,[{geometry:seoulBoundary}]);mask.restore();
  // Preserve the main map's administrative boundary fog as well as its water holes.
  ctx.save();ctx.globalCompositeOperation='destination-in';ctx.fillStyle='#000';polygon(ctx,[{geometry:seoulBoundary}]);ctx.restore();
  return this.image;
 }
}
