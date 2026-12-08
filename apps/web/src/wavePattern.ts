import * as THREE from 'three';
// Seamless staggered rows of concentric semicircles. R = wash, B = line; no foam channel.
export function wavePatternTexture(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=768;
 const ctx=canvas.getContext('2d')!,spacing=192,rowHeight=96;
 ctx.fillStyle='rgb(180,0,0)';ctx.fillRect(0,0,768,768);
 for(let row=-1;row<=9;row++)for(let col=-1;col<=5;col++){
  const x=col*spacing+(row%2)*spacing/2,y=row*rowHeight;
  ctx.beginPath();ctx.arc(x,y,96,Math.PI,Math.PI*2);ctx.closePath();ctx.fillStyle='rgb(180,0,0)';ctx.fill();
  for(const radius of [94,76,58,40,22]){ctx.beginPath();ctx.arc(x,y,radius,Math.PI,Math.PI*2);ctx.strokeStyle='rgb(180,0,255)';ctx.lineWidth=4;ctx.stroke();}
 }
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.NoColorSpace;texture.anisotropy=2;return texture;
}
