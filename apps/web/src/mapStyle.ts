import type {StyleSpecification} from 'maplibre-gl';
import {seoulMask} from '../../../packages/contracts/seoul.ts';
import {seoulBoundary} from '../../../packages/contracts/seoul-boundary.ts';
export const pixelStyle:StyleSpecification={version:8,name:'POCKETTECTURE Abstract Seoul',sources:{city:{type:'vector',url:'https://tiles.openfreemap.org/planet',attribution:'<a href="https://openfreemap.org/">OpenFreeMap</a> © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://www.geoboundaries.org/">geoBoundaries</a>'},'abstract-city':{type:'geojson',data:{type:'FeatureCollection',features:[]}},'outside-seoul':{type:'geojson',data:seoulMask},'seoul-edge':{type:'geojson',data:{type:'Feature',properties:{},geometry:seoulBoundary as GeoJSON.Polygon}}},light:{anchor:'viewport',color:'#ffffff',intensity:.3,position:[1.5,220,35]},layers:[
 {id:'ground',type:'background',paint:{'background-color':'#c2d19c'}},
 {id:'parks',type:'fill',source:'city','source-layer':'park',paint:{'fill-color':'#8fba80','fill-opacity':.6}},
 {id:'water',type:'fill',source:'city','source-layer':'water',paint:{'fill-color':'#70b4be'}},
 {id:'streams',type:'line',source:'city','source-layer':'waterway',paint:{'line-color':'#70b4be','line-width':['interpolate',['linear'],['zoom'],10,1,17,7]}},
 {id:'roads',type:'line',source:'city','source-layer':'transportation',filter:['in',['get','class'],['literal',['motorway','trunk','primary','secondary','tertiary','minor']]],layout:{'line-cap':'square','line-join':'bevel'},paint:{'line-color':'#f2e8c9','line-opacity':.9,'line-width':['interpolate',['exponential',1.4],['zoom'],10,1,16,5,19,15]}},
 {id:'cycle-paths',type:'line',source:'city','source-layer':'transportation',filter:['any',['==',['get','class'],'cycleway'],['==',['get','subclass'],'cycleway']],paint:{'line-color':'#b1cf8a','line-width':2}},
 {id:'building-data',type:'fill',source:'city','source-layer':'building',minzoom:14,paint:{'fill-opacity':0}},
 {id:'abstract-blocks',type:'fill-extrusion',source:'abstract-city',minzoom:14,paint:{'fill-extrusion-color':['get','color'],'fill-extrusion-height':['get','height'],'fill-extrusion-opacity':.25,'fill-extrusion-vertical-gradient':false}},
 {id:'outside-fog',type:'fill',source:'outside-seoul',paint:{'fill-color':'#b5c8b2','fill-opacity':1}},
 {id:'soft-border',type:'line',source:'seoul-edge',paint:{'line-color':'#b5c8b2','line-width':20,'line-blur':12,'line-opacity':.9}}
]};
