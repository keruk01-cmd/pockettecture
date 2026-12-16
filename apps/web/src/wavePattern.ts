import * as THREE from 'three';
// Traditional concentric crests in blue. Red and green carry two scales of seamless ripple noise.
export function wavePatternTexture(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=768;
 const ctx=canvas.getContext('2d')!,spacing=192,rowHeight=96;
 ctx.fillStyle='rgb(180,0,0)';ctx.fillRect(0,0,768,768);
 for(let row=-1;row<=9;row++)for(let col=-1;col<=5;col++){
  const x=col*spacing+(row%2)*spacing/2,y=row*rowHeight;
  ctx.beginPath();ctx.arc(x,y,96,Math.PI,Math.PI*2);ctx.closePath();ctx.fillStyle='rgb(180,0,0)';ctx.fill();
  for(const radius of [94,76,58,40,22]){ctx.beginPath();ctx.arc(x,y,radius,Math.PI,Math.PI*2);ctx.strokeStyle='rgb(180,0,255)';ctx.lineWidth=4;ctx.stroke();}
 }
 const pixels=ctx.getImageData(0,0,768,768);
 // Filter two periodic random grids once. The shader only samples the tile.
 let seed=1459;
 for(const [channel,cols,rows] of [[0,16,64],[1,32,128]]){
  const grid=Float32Array.from({length:cols*rows},()=>{
   seed=(Math.imul(1664525,seed)+1013904223)>>>0;
   return seed/4294967296;
  });
  const mix=(a:number,b:number,t:number)=>a+(b-a)*t*t*(3-2*t);
  for(let j=0;j<768;j++){
   const y=j*rows/768,low=Math.floor(y)*cols,high=(low+cols)%grid.length;
   for(let i=0;i<768;i++){
    const x=i*cols/768,left=Math.floor(x),right=(left+1)%cols;
    pixels.data[4*(j*768+i)+channel]=255*mix(
     mix(grid[low+left],grid[low+right],x-left),mix(grid[high+left],grid[high+right],x-left),y%1);
   }
  }
 }
 ctx.putImageData(pixels,0,0);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.NoColorSpace;texture.anisotropy=2;return texture;
}

// The masks and ripple field stay anchored in Seoul's map coordinates.
export const surfaceLight=`
 float night=1.-smoothstep(.035,.68,daylight);
 float source=surfaceMask.g*surfaceMask.a;
 float nearWater=smoothstep(.12,.78,water);
 float rippleScale=length(fwidth(waveUV));
 if(night>.001){
  // Soft spill plus bright centres at the points painted on the street network.
  float pool=texture2D(waterMask,vMapUv,2.0).g;
  float onRoad=smoothstep(.15,.67,road);
  vec3 amber=vec3(1.,.46,.11);
  // Irregular pools of light resolve into dots in the middle distance.
  // Ground beneath the camera stays dark, even on large building footprints.
  vec2 blockUV=waveUV*8.5;
  vec3 rnd=fract(floor(blockUV).xyx*vec3(.1031,.1030,.0973));
  rnd+=dot(rnd,rnd.yxz+33.33);
  vec3 seed=fract((rnd.xxy+rnd.yzz)*rnd.zyx);
  vec2 point=abs(fract(blockUV)-.5+(seed.xy-.5)*.43);
  float dist=length(point);
  float pixelWidth=clamp(rippleScale*5.,.01,.23);
  float lamp=(1.-smoothstep(.08,.13+pixelWidth,dist))*step(.51,seed.z);
  float halo=pow(max(0.,1.-dist*2.),2.)*seed.z;
  float district=smoothstep(170.,590.,vViewPosition.z);
  float block=source*(1.-onRoad)*district*(.016+halo*.34+lamp*2.35);
  vec3 lampColor=mix(vec3(1.,.35,.072),vec3(.48,.78,1.),step(.9,seed.z));
  outgoingLight*=1.-.61*night;
  outgoingLight+=night*(1.-nearWater)*(lampColor*block+amber*(pool*(.015+.08*district)+onRoad*(.066+1.36*source*source)));
 }
 if(nearWater>0.){
  float t=waterTime;
  // Short, stepped brush strokes drift through longer bands of blue.
  vec2 flow=floor(waveUV*vec2(61.,106.))/vec2(61.,106.);
  vec2 ripples=texture2D(waveInk,flow*.57+vec2(.011,-.006)*t).rg;
  vec2 swell=texture2D(waveInk,waveUV*.036+vec2(-.002,.0009)*t).gr;
  float crest=texture2D(waveInk,-waveUV*.58+vec2(.016*swell.x,.005*t)).b;
  float fine=1.-smoothstep(.007,.038,rippleScale);
  float edge=1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.);
  float flicker=mix(ripples.x,ripples.y,.61);
  float bright=smoothstep(.78,.925,flicker)*fine;
  float broken=smoothstep(.48,.89,swell.y);
  float haze=pow(edge,3.)*(1.-orbit);
  vec3 sky=mix(waterSky,waterHaze,haze);
  vec3 deep=mix(vec3(.004,.013,.056),vec3(.003,.093,.254),daylight);
  vec3 shallow=mix(vec3(.009,.071,.155),vec3(.01,.42,.5),daylight);
  vec3 river=mix(deep,shallow,swell.x*.55+flicker*.22);
  float dusk=daylight*(1.-daylight)*4.;
  vec3 reflected=sky*mix(vec3(.42,.77,.99),vec3(1.),dusk);
  river=mix(river,reflected,.04+.49*haze+.20*overcast+.30*dusk);
  river+=mix(vec3(.016,.037,.075),vec3(.072,.19,.24),daylight)*crest*fine*broken;
  river+=vec3(.81,.96,1.)*(.13+.84*daylight)*bright*(.26+.74*broken)*(1.-.74*overcast);
  river+=vec3(.19,.37,.51)*(.045+.12*daylight)*fine*step(.656,flicker);
  if(night>.001&&orbit<.5){
   // Gather nearby lamp positions on the far side of the ripple, along the view.
   vec2 along=riverView*waveTransform.z/1024.;
   vec2 refUV=vMapUv+vec2(along.y,-along.x)*(.09*(ripples.y-.5));
   float reflection=0.;
   for(int k=0;k<6;k++){
    float d=(float(k)+flicker)*.17;
    vec4 farMask=texture2D(waterMask,refUV+along*d,1.32);
    reflection+=farMask.g*farMask.a*(1.-d)*(.045+.955*farMask.b);
   }
   river+=night*vec3(1.,.48,.117)*reflection*(.09+fine*(.09+bright+1.33*step(.58,flicker)));
  }
  outgoingLight=mix(outgoingLight,river,nearWater);
 }
`;
