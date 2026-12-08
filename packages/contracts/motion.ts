export const smoothstep=(t:number)=>{const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x);};
export const damp=(current:number,target:number,dt:number,rate=16)=>current+(target-current)*(1-Math.exp(-rate*Math.min(dt,.05)));
export function shortestAngle(from:number,to:number){return from+Math.atan2(Math.sin(to-from),Math.cos(to-from));}
