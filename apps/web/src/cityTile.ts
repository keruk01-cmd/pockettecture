import type {Map as TileMap} from 'maplibre-gl';

type Features=ReturnType<TileMap["querySourceFeatures"]>;
type Layers={lng:number;lat:number;zoom:number;layers:Map<string,Features>};
const views=new WeakMap<TileMap,Layers>();

// A single committed view supplies the same source polygons to terrain, trees,
// vehicles and background buildings. Release them on the next view or tile load.
export function invalidateCityTile(map:TileMap){views.delete(map);}
export function cityLayer(map:TileMap,name:string){
 const {lng,lat}=map.getCenter(),zoom=map.getZoom();
 let view=views.get(map);
 if(!view||lng!==view.lng||lat!==view.lat||zoom!==view.zoom){
  view={lng,lat,zoom,layers:new Map()};views.set(map,view);
 }
 const existing=view.layers.get(name);if(existing)return existing;
 const features=map.querySourceFeatures('city',{sourceLayer:name});view.layers.set(name,features);
 return features;
}
