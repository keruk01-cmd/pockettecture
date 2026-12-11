import * as T from 'three';

const period=2,travelTime=8;
const times=(duration,fps)=>Array.from({length:duration*fps+1},(_,i)=>i/fps);
function rotation(track,times,angles){
 const q=new T.Quaternion(),e=new T.Euler();
 return new T.QuaternionKeyframeTrack(track+'.quaternion',times,times.flatMap(t=>q.setFromEuler(e.set(...angles(t))).toArray()));
}
function position(track,times,coords){
 return new T.VectorKeyframeTrack(track+'.position',times,times.flatMap(coords));
}
function wing(side,kind,beat){
 return kind==='crane'?[side*(.12+.04*beat),-side*1.09,0]:[side*.065*beat,0,0];
}
function lowestLegY(leg,angle){
 const a=leg.geometry.attributes.position,cos=Math.cos(angle),sin=Math.sin(angle);
 let y=Infinity;
 for(let i=0;i<a.count;i++)y=Math.min(y,a.getX(i)*sin+a.getY(i)*cos);
 return y;
}
export function animalClips(figure,kind){
 const route=new T.Group();route.name='Travel';
 figure.name='Animal';route.add(figure);
 const idle=[],moving=[],rest=times(period,4),walk=times(travelTime,6);
 const beat=t=>Math.sin(2*Math.PI*t/period);
 const body=figure.getObjectByName('body');
 const breath=kind==='elephant'?.015:.024;
 idle.push(new T.VectorKeyframeTrack('body.scale',rest,rest.flatMap(t=>[1,1+breath*beat(t),1])));
 const radius=kind==='dolphin'?3.6:kind==='rabbit'?2.4:kind==='duck'?1.55:2.8;
 const turn=t=>2*Math.PI*t/travelTime;
 moving.push(position('Travel',times(travelTime,4),t=>[radius*Math.sin(turn(t)),0,-radius*Math.cos(turn(t))]));
 moving.push(rotation('Travel',times(travelTime,4),t=>[0,-turn(t),0]));
 if(kind==='dolphin'){
  idle.push(position('Animal',rest,t=>[0,.13*beat(t),0]));
  moving.push(position('Animal',walk,t=>[0,.30*beat(t),0]),rotation('Animal',walk,t=>[0,0,.12*beat(t)]));
 }else if(kind==='rabbit'){
  moving.push(position('Animal',walk,t=>[0,.45*Math.max(0,beat(t)),0]));
 }else{
  moving.push(new T.VectorKeyframeTrack('body.scale',walk,walk.flatMap(t=>[1,1+.015*Math.sin(Math.PI*2*t),1])));
 }
 figure.children.forEach((joint,i)=>{
  const role=joint.name;
  if(joint===body)return;
  joint.name=role+'_'+i;
  const name=joint.name;
  if(role==='leg'){
   const phase=kind==='rabbit'?(joint.position.x<0?0:Math.PI):joint.userData.phase;
   const amplitude=kind==='elephant'?.23:kind==='crane'?.32:kind==='duck'?.40:kind==='rabbit'?.56:.44;
   const swing=t=>amplitude*Math.sin(t*Math.PI+phase),p=joint.position;
   const ground=lowestLegY(joint,0)+p.y;
   moving.push(rotation(name,walk,t=>[0,0,swing(t)]));
   moving.push(position(name,walk,t=>[p.x,ground-lowestLegY(joint,swing(t))+.22*Math.max(0,Math.cos(t*Math.PI+phase)),p.z]));
  }else if(role==='wing'){
   idle.push(rotation(name,rest,t=>wing(joint.userData.side,kind,.22*beat(t))));
   moving.push(rotation(name,walk,t=>wing(joint.userData.side,kind,beat(t))));
  }else if(role==='trunk'){
   idle.push(rotation(name,rest,t=>[0,0,.055*beat(t)]));
   moving.push(rotation(name,walk,t=>[0,0,.22*beat(t)]));
  }else if(role==='tail'){
   const angle=(t,amp)=>kind==='dolphin'?[0,0,amp*beat(t)]:[0,amp*beat(t),.32*amp*Math.cos(t*Math.PI)];
   idle.push(rotation(name,rest,t=>angle(t,.11)));
   moving.push(rotation(name,walk,t=>angle(t,kind==='dolphin'?.49:.31)));
  }
 });
 return {route,clips:[new T.AnimationClip('Idle',period,idle),new T.AnimationClip(kind==='dolphin'?'Swim':'Walk',travelTime,moving)]};
}
