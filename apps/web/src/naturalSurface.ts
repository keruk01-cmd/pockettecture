import {cityLayer} from './cityTile.ts';
import {PIXELATE_PRESETS} from './pixelateStyle.ts';
import {elevationTint} from './elevationPalette.ts';
import type {Map as TileMap} from 'maplibre-gl';
import {elevationAt,type TerrainGrid} from './terrain.ts';

import {lines,type LineFeature} from './cityRoutes.ts';
import {inSeoul} from '../../../packages/contracts/seoul.ts';
import {seoulBoundary} from '../../../packages/contracts/seoul-boundary.ts';

const SIZE=1024;
function canvas(){const c=document.createElement('canvas');c.width=c.height=SIZE;return c;}
// A cached texture overlay: no extra scene meshes or per-frame terrain sampling.
export class NaturalSurface {
 bridgeLights:[number,number][]=[];
 readonly image=canvas();readonly mask=canvas();private multiplier=0;private key='';private grid:TerrainGrid|null=null;wave={x:0,y:0,scale:1};
 paint(map:TileMap,grid:TerrainGrid|null,key:string,multiplier=2){
  if(!map.isStyleLoaded())return this.image;
  if(key===this.key&&grid===this.grid&&multiplier===this.multiplier)return this.image;this.key=key;this.grid=grid;this.multiplier=multiplier;
  const ctx=this.image.getContext('2d')!,mask=this.mask.getContext('2d')!;
  ctx.clearRect(0,0,SIZE,SIZE);mask.clearRect(0,0,SIZE,SIZE);
  const water=cityLayer(map,'water');
  const polygon=(target:CanvasRenderingContext2D,features:LineFeature[],copyTo?:CanvasRenderingContext2D)=>{for(const f of features){const polygons=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.type==='MultiPolygon'?f.geometry.coordinates:[];
   for(const rings of polygons){const path=new Path2D();for(const ring of rings){ring.forEach((c:number[],i:number)=>{const p=map.project([c[0],c[1]]);if(i)path.lineTo(p.x,p.y);else path.moveTo(p.x,p.y);});path.closePath();}target.fill(path,'evenodd');copyTo?.fill(path,'evenodd');}
  }};
  const metersToPixels=(longitude:number,latitude:number,meters:number)=>{const p=map.project([longitude,latitude]),q=map.project([longitude+meters/(111320*Math.cos(latitude*Math.PI/180)),latitude]);return Math.abs(q.x-p.x);};
  // Stroke the transport centerlines above the relief. The water polygon clips the
  // entire stroke at the shoreline, including tile seams and island holes.
  const roads=cityLayer(map,'transportation');
  const widths:Record<string,number>={motorway:22,trunk:20,primary:17,secondary:13,tertiary:10,minor:7,service:5};
  const meters=metersToPixels(map.getCenter().lng,map.getCenter().lat,1);
  const roadsByWidth=new Map<number,Path2D>();
  for(const f of roads){
   const p=f.properties,metres=widths[String(p.class)];
   if(!metres||p.brunnel==='tunnel'||p.route==='ferry'||p.subclass==='ferry')continue;
   let path=roadsByWidth.get(metres);
   if(!path){path=new Path2D();roadsByWidth.set(metres,path);}
   for(const line of lines([f]))line.forEach((c,i)=>{const pt=map.project([c.longitude,c.latitude]);if(i)path.lineTo(pt.x,pt.y);else path.moveTo(pt.x,pt.y);});
  }
  const drawRoads=(target:CanvasRenderingContext2D,coverage:boolean)=>{
   target.lineCap='round';target.lineJoin='round';
   for(const [metres,path] of [...roadsByWidth].sort((a,b)=>a[0]-b[0])){
    target.strokeStyle=coverage?'#f00':metres>=13?PIXELATE_PRESETS.daylight.building:'#e6dfcc';
    target.lineWidth=Math.max(metres>=10?1.25:.8,metres*meters);target.stroke(path);
   }
  };
  // Continuous slope-based granite exposure, without elevation lines.
  if(grid){const step=8,n=SIZE/step+1,heights=new Float32Array(n*n),allowed=new Uint8Array(n*n);
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){const p=map.unproject([x*step,y*step]),c={longitude:p.lng,latitude:p.lat};heights[y*n+x]=elevationAt(grid,c);allowed[y*n+x]=inSeoul(c)?1:0;}
   const center=map.getCenter(),cellMeters=step/Math.max(.001,metersToPixels(center.lng,center.lat,1));
   const rockCanvas=document.createElement('canvas');rockCanvas.width=rockCanvas.height=n;const rockContext=rockCanvas.getContext('2d')!,pixels=rockContext.createImageData(n,n);
   const green=[0,0,0];
   for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){const i=y*n+x,h=heights[i],slope=Math.hypot(heights[i+1]-heights[i-1],heights[i+n]-heights[i-n])*multiplier/(cellMeters*2);if(!allowed[i])continue;
    const t=Math.max(0,Math.min(1,(slope-.55)/.55)),rock=t*t*(3-2*t),p=map.unproject([x*step,y*step]);
    const grain=Math.sin(p.lng*28000+p.lat*14000)*Math.sin(p.lat*23000-p.lng*9000),shade=grain*9;
    const relief=1+Math.max(-.14,Math.min(.14,(heights[i-1]-heights[i+1]+heights[i-n]-heights[i+n])/(4*cellMeters)*.42));
    elevationTint(h,green);const granite=[184+shade,183+shade,171+shade];
    for(let c=0;c<3;c++)pixels.data[i*4+c]=green[c]*relief*(1-rock*.63)+granite[c]*rock*.63;
    pixels.data[i*4+3]=(.8+rock*.15)*255;
   }rockContext.putImageData(pixels,0,0);ctx.imageSmoothingEnabled=true;ctx.drawImage(rockCanvas,0,0,SIZE+step,SIZE+step);ctx.save();ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#000';mask.fillStyle='#009000';polygon(ctx,cityLayer(map,'building'),mask);ctx.restore();
  }
  drawRoads(ctx,false);ctx.save();ctx.globalCompositeOperation='destination-out';polygon(ctx,water);ctx.restore();
  drawRoads(mask,true);
  // Green stores light sources. Red distinguishes streets and blue the water.
  // Reuse the vector paths so lights follow turns, leaving the tunnels dark.
  mask.save();
  for(const [width,path] of roadsByWidth){
   if(width<7)continue;
   mask.strokeStyle='#ffff00';
   mask.setLineDash([.1,Math.max(4,meters*(width>10?33:47))]);
   mask.lineWidth=Math.max(1.1,meters*(width>10?5:3));
   mask.stroke(path);
  }
  mask.restore();
  mask.fillStyle='#00f';polygon(mask,water);
  // Bridge lamps are sampled along the viewing direction by the water shader.
  mask.save();mask.globalCompositeOperation='lighter';mask.fillStyle='#00ff00';
  const r=Math.max(1.2,meters*4.7);
  for(const coord of this.bridgeLights){
   const p=map.project(coord);
   mask.fillRect(p.x-r,p.y-r,2*r,2*r);
  }
  mask.restore();
  const anchor=map.project([126.98,37.53]);this.wave={x:anchor.x,y:anchor.y,scale:metersToPixels(126.98,37.53,75)};mask.save();mask.globalCompositeOperation='destination-in';polygon(mask,[{geometry:seoulBoundary}]);mask.restore();
  // Preserve the main map's administrative boundary fog as well as its water holes.
  ctx.save();ctx.globalCompositeOperation='destination-in';ctx.fillStyle='#000';polygon(ctx,[{geometry:seoulBoundary}]);ctx.restore();
  return this.image;
 }
}
