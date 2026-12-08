import fs from 'node:fs';
const queries=['아모레퍼시픽','아라리오뮤지엄','낙원상가','반포대교','꿈마루'];
const results=await Promise.all(queries.map(async q=>({q,...await(await fetch('https://photon.komoot.io/api/?q='+encodeURIComponent(q)+'&lat=37.566&lon=126.978&limit=4')).json()})));
fs.writeFileSync('.local/model-references/priority-locations.json',JSON.stringify(results,null,2));for(const r of results)console.log(r.q,r.features.map(f=>({name:f.properties.name,coordinates:f.geometry.coordinates,id:f.properties.osm_id,type:f.properties.osm_type})));
