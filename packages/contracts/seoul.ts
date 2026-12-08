import {seoulBoundary} from './seoul-boundary.ts';
export function inSeoul(p:{longitude:number;latitude:number}){const ring=seoulBoundary.coordinates[0];let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>p.latitude)!==(b[1]>p.latitude)&&p.longitude<(b[0]-a[0])*(p.latitude-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
export const seoulMask={type:'Feature' as const,properties:{},geometry:{type:'Polygon' as const,coordinates:[[[-180,-85],[180,-85],[180,85],[-180,85],[-180,-85]],seoulBoundary.coordinates[0]]}};
