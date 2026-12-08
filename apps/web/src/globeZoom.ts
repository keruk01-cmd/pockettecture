export const MIN_DISTANCE=140,MAX_DISTANCE=4800,MIN_ALTITUDE=90,MAX_ALTITUDE=2900;
export function zoomTargets(distance:number,altitude:number,ratio:number){return {distance:Math.max(MIN_DISTANCE,Math.min(MAX_DISTANCE,distance*ratio)),altitude:Math.max(MIN_ALTITUDE,Math.min(MAX_ALTITUDE,altitude*ratio))};}
export function tileZoom(distance:number){return Math.max(12,Math.min(14,14-Math.log2(Math.max(1,distance/640))));}
export function overviewAmount(distance:number){const t=Math.max(0,Math.min(1,(distance-1000)/2200));return t*t*(3-2*t);}

// Two times the geographic span; at street level the local sphere approaches a plane.
export const MAP_SPAN=2;
export function curvatureRadius(altitude:number){const t=Math.max(0,Math.min(1,(altitude-90)/900)),u=t*t*(3-2*t);return 2000+38000*(1-u)**3;}
