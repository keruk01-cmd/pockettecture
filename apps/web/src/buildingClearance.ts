import {localMeters,type Coordinate} from './planetGeometry.ts';
export type ReservedFootprint=Coordinate&{halfX:number;halfZ:number};
export function backgroundOverlaps(coordinate:Coordinate,reserved:ReservedFootprint[],halfSize=5,padding=6){
 return reserved.some(r=>{const d=localMeters(coordinate,r);return Math.abs(d.x)<r.halfX+halfSize+padding&&Math.abs(d.z)<r.halfZ+halfSize+padding;});
}
