export const MIN_DISTANCE=140,MAX_DISTANCE=2400,MIN_ALTITUDE=90,MAX_ALTITUDE=1450;
export function zoomTargets(distance:number,altitude:number,ratio:number){return {distance:Math.max(MIN_DISTANCE,Math.min(MAX_DISTANCE,distance*ratio)),altitude:Math.max(MIN_ALTITUDE,Math.min(MAX_ALTITUDE,altitude*ratio))};}
export function tileZoom(distance:number){return Math.max(13,Math.min(15,15-Math.log2(Math.max(1,distance/320))));}
export function overviewAmount(distance:number){const t=Math.max(0,Math.min(1,(distance-500)/1100));return t*t*(3-2*t);}
