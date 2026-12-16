export class EdgeMotion{
 x=0;z=0;private vx=0;private vz=0;private pullX=0;private pullZ=0;
 drag(dx:number,dz:number,limit:number){
  // Even a flick released between two frames carries outward velocity.
  const impulse=this.pullX===0&&this.pullZ===0?Math.min(1,limit/(Math.hypot(dx,dz)||1)):0;
  this.vx+=dx*impulse*2.2;this.vz+=dz*impulse*2.2;
  const speed=Math.hypot(this.vx,this.vz),cap=limit*3;
  if(speed>cap){this.vx*=cap/speed;this.vz*=cap/speed;}
  this.pullX+=dx;this.pullZ+=dz;
  const length=Math.hypot(this.pullX,this.pullZ),max=limit*3;
  if(length>max){this.pullX*=max/length;this.pullZ*=max/length;}
 }
 release(){this.pullX=this.pullZ=0;}
 update(dt:number,limit:number){
  const stretch=Math.hypot(this.pullX,this.pullZ);
  const gain=stretch?limit*(1-Math.exp(-stretch/(limit*1.7)))/stretch:0;
  // Substeps preserve a smooth, lightly underdamped return on slower devices.
  const count=Math.ceil(dt*120),step=dt/(count||1);
  for(let i=0;i<count;i++){
   this.vx+=((this.pullX*gain-this.x)*115-this.vx*15)*step;
   this.vz+=((this.pullZ*gain-this.z)*115-this.vz*15)*step;
   this.x+=this.vx*step;this.z+=this.vz*step;
  }
 }
}
