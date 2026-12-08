export type TerrainGrid={width:number;height:number;bounds:number[];values:number[]};
type Coordinate={longitude:number;latitude:number};
export function elevationAt(grid:TerrainGrid|null,p:Coordinate){
 if(!grid)return 0;const [west,south,east,north]=grid.bounds;if(p.longitude<west||p.longitude>east||p.latitude<south||p.latitude>north)return 0;
 const x=(p.longitude-west)/(east-west)*(grid.width-1),y=(p.latitude-south)/(north-south)*(grid.height-1),ix=Math.min(grid.width-2,Math.floor(x)),iy=Math.min(grid.height-2,Math.floor(y)),fx=x-ix,fy=y-iy;
 const at=(dx:number,dy:number)=>grid.values[(iy+dy)*grid.width+ix+dx];return (at(0,0)*(1-fx)+at(1,0)*fx)*(1-fy)+(at(0,1)*(1-fx)+at(1,1)*fx)*fy;
}
export class Terrain{
 grid:TerrainGrid|null=null;multiplier=1;
 height=(p:Coordinate)=>elevationAt(this.grid,p)*this.multiplier;
 setMultiplier(value:number){this.multiplier=Math.min(4,Math.max(1,value));}
}
