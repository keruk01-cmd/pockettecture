import fs from 'node:fs';
import {cloudNoise} from '../apps/web/src/cloudLayers.ts';
import {png} from './voxel-artifacts.mjs';

const map=cloudNoise(),{data,width:size}=map.image,width=580,height=230,rgb=Buffer.alloc(width*height*3);
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
function noise(x,y,z){
 const axis=v=>{const f=(v-Math.floor(v))*size-.5,i=Math.floor(f);return [(i+size)%size,(i+1)%size,f-i];};
 const [a,b,u]=axis(x),[c,d,v]=axis(y),[e,f,w]=axis(z);
 const mix=(a,b,t)=>a*(1-t)+b*t;
 const row=(y,z)=>mix(data[a+size*(y+size*z)],data[b+size*(y+size*z)],u)/255;
 return mix(mix(row(c,e),row(d,e),v),mix(row(c,f),row(d,f),v),w);
}
for(let j=0;j<height;j++)for(let i=0;i<width;i++){
 const x=(i+.5)/width-.5,y=.5-(j+.5)/height,light=[0,0,0],sky=[.19,.40,.56];let trans=1;
 for(let k=0;k<32;k++){
  const z=(k+.5)/32-.5,u=x*1.08+.61,v=y*.73+.31,w=z*1.03+.07;
  const n=noise(u,v,w)*.77+noise(u*2.36+.17,v*2.36+.17,w*2.36+.17)*.23;
  const shell=1-(x*1.95)**2-(y*2.02)**2-(z*2)**2;
  const density=smooth((shell+(n-.53)*2.8+.14)/.76)*smooth((.5-Math.max(Math.abs(x),Math.abs(y),Math.abs(z)))/.15);
  const shadow=smooth((1-4*((x-.11)**2+(y+.16)**2+(z+.06)**2)+(noise(u-.11,v+.16,w+.06)-.53)*2.8+.1)/.9);
  const absorbed=1-Math.exp(-density*3.8/32),lit=clamp(.92-.60*shadow+.39*y-.21*x+.8*(.55-n));
  for(const [c,shade] of [.34,.45,.60].entries())light[c]+=trans*absorbed*(shade+([1.21,1.16,1.07][c]-shade)*lit);
  trans*=1-absorbed;
 }
 for(let c=0;c<3;c++)rgb[(j*width+i)*3+c]=255*clamp((light[c]+sky[c]*trans)**(1/2.2));
}
fs.mkdirSync('.local/previews',{recursive:true});
fs.writeFileSync('.local/previews/cloud-volume.png',png(width,height,rgb));map.dispose();
