type Coordinate={longitude:number;latitude:number};
type Ring=number[][];
export type Neighborhood={name:string;geometry:{type:string;coordinates:Ring[]|Ring[][]}};
function inside(p:Coordinate,ring:Ring){let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>p.latitude)!==(b[1]>p.latitude)&&p.longitude<(b[0]-a[0])*(p.latitude-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;}
export function neighborhoodAt(p:Coordinate,rows:Neighborhood[]){
 if(!Number.isFinite(p.longitude)||!Number.isFinite(p.latitude))return null;
 for(const row of rows){const polygons=row.geometry.type==='Polygon'?[row.geometry.coordinates as Ring[]]:row.geometry.coordinates as Ring[][];if(polygons.some(rings=>inside(p,rings[0])&&!rings.slice(1).some(hole=>inside(p,hole))))return row.name;}return null;
}
