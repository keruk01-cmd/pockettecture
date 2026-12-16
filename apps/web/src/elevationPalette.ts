import {Color} from 'three';
// Colours in sRGB at true elevation, independent of the terrain exaggeration control.
const stops=[
 [0,204,222,148],[45,149,204,126],[110,87,178,114],[220,45,144,110],
 [360,30,114,100],[540,26,86,82],[780,20,60,66]
];
export function elevationTint(height:number,out:number[]){
 let i=1;while(i<stops.length-1&&height>stops[i][0])i++;
 const low=stops[i-1],high=stops[i],t=Math.max(0,Math.min(1,(height-low[0])/(high[0]-low[0])));
 for(let c=0;c<3;c++)out[c]=low[c+1]+(high[c+1]-low[c+1])*t;
 return out;
}
export function terrainColor(height:number,rgb:number[],out:Color){
 elevationTint(height,rgb);
 return out.setRGB(rgb[0]/255,rgb[1]/255,rgb[2]/255,'srgb');
}
