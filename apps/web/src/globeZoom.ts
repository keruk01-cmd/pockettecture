export const MIN_DISTANCE=140,MAX_DISTANCE=4800,MIN_ALTITUDE=90,MAX_ALTITUDE=2900;
export function zoomTargets(distance:number,altitude:number,ratio:number,elevation=0){
 const next=Math.max(MIN_DISTANCE,Math.min(MAX_DISTANCE,distance*ratio));
 if(next===distance)return {distance,altitude};
 // Zoom about the terrain under the subject. Release the ground offset
 // gradually when leaving the neighbourhood for the globe.
 const offset=(d:number)=>elevation*Math.max(0,Math.min(1,(1500-d)/1000));
 const height=offset(next)+(altitude-offset(distance))*next/distance;
 const orbitFloor=MAX_ALTITUDE*overviewAmount(next)*next/MAX_DISTANCE;
 // The character and sky views can start below the standard 90 m floor.
 // Keep their shallow angle through a pinch, including after zooming back out.
 const floor=(altitude-offset(distance))/distance<.39?40:MIN_ALTITUDE;
 return {distance:next,altitude:Math.max(orbitFloor,floor,Math.min(MAX_ALTITUDE,height))};
}
export function streetFov(distance:number,aspect:number){
 const t=Math.min(1,Math.max(0,(distance-MIN_DISTANCE)/180));
 // Leave room for a rotated display base on tall phones, make better use
 // of vertical space on landscape screens.
 const close=2*Math.atan(Math.max(.31,Math.min(.62,.25/aspect)))*180/Math.PI;
 return close+(48-close)*t*t*(3-2*t);
}
export function tileZoom(distance:number){return Math.max(12,Math.min(14,14-Math.log2(Math.max(1,distance/640))));}
export function overviewAmount(distance:number){const t=Math.max(0,Math.min(1,(distance-1000)/2200));return t*t*(3-2*t);}

// Two times the geographic span; at street level the local sphere approaches a plane.
export const MAP_SPAN=2;
export function curvatureRadius(altitude:number){const t=Math.max(0,Math.min(1,(altitude-90)/900)),u=t*t*(3-2*t);return 2000+38000*(1-u)**3;}
