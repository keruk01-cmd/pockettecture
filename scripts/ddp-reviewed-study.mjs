import {VoxelModel} from './seoul-study-models.mjs';

// Coordinates picked from the 2000 px published Site_Plan image. Its 80 m scale
// bar spans approximately 250 px. The site drawing is a reference, not a survey.
export const reference={pixelsPerMeter:3.125,pitch:1.25,origin:[810,900],source:'https://www.archdaily.com/489604/dongdaemun-design-plaza-zaha-hadid-architects'};
export const outline=[[855,468],[878,480],[897,519],[914,581],[927,665],[934,758],[935,850],[929,932],[913,979],[884,1014],[843,1043],[787,1075],[732,1100],[691,1121],[671,1135],[689,1141],[744,1131],[815,1123],[892,1117],[963,1111],[1015,1107],[1043,1116],[1063,1137],[1068,1155],[1055,1178],[1024,1200],[980,1229],[927,1258],[865,1288],[799,1312],[737,1327],[686,1329],[634,1318],[584,1296],[543,1263],[512,1226],[491,1185],[485,1148],[493,1111],[509,1077],[531,1048],[558,1018],[594,986],[633,957],[675,936],[714,923],[741,909],[749,901],[735,888],[719,870],[709,847],[710,825],[723,773],[739,711],[759,644],[779,582],[800,530],[824,490]];
export const roofs=[
 [[854,490],[874,504],[891,551],[905,620],[914,701],[918,784],[915,851],[907,887],[891,908],[868,907],[831,895],[795,880],[761,865],[738,847],[734,828],[744,786],[761,728],[781,664],[801,601],[820,548],[839,506]],
 [[751,946],[795,936],[835,941],[864,954],[871,971],[855,998],[827,1026],[790,1048],[746,1070],[700,1090],[661,1106],[633,1112],[617,1103],[616,1086],[630,1054],[656,1017],[692,982],[723,960]],
 [[1022,1118],[1045,1130],[1055,1148],[1045,1168],[1024,1180],[999,1188],[970,1181],[942,1173],[912,1171],[880,1179],[841,1191],[799,1206],[757,1218],[723,1220],[694,1208],[665,1192],[639,1176],[640,1165],[660,1151],[699,1141],[751,1133],[813,1127],[880,1122],[952,1117]]
];
const C={metal:'#b8c2c7',light:'#c3cbd0',shade:'#acb8bf',glass:'#50676b',paving:'#b9b9ae',grass:'#798574',edge:'#d0d1c5'};
export function inside(x,z,poly){let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;}
function distance(x,z,poly){let d=Infinity;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));d=Math.min(d,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t));}return d;}
const smooth=(a,b,t)=>{t=Math.max(0,Math.min(1,(t-a)/(b-a)));return t*t*(3-2*t);};
export function profile(px,pz){
 const d=distance(px,pz,outline)/reference.pixelsPerMeter;
 // Section B and east/west elevations: low north tail, higher south exhibition hall.
 const south=smooth(850,1110,pz),lip=4+south*10,depth=Math.sqrt(1-Math.exp(-d/7.5));
 let top=lip+(7+south*5)*depth,bottom=lip-(3+south*10)*depth;
 // Sunken approach beneath the broad southern cantilever, not a rectangular cut.
 const passage=Math.exp(-(((px-578)/112)**2)-((pz-1160)/83)**2);
 bottom=Math.max(bottom,2+passage*11);
 return {top,bottom:Math.max(.5,bottom),d,passage};
}
const toCell=(px,pz)=>[(px-reference.origin[0])/(reference.pixelsPerMeter*reference.pitch),(pz-reference.origin[1])/(reference.pixelsPerMeter*reference.pitch)];
function putPlan(m,px,y,pz,c,part='site'){const [x,z]=toCell(px,pz);m.put(Math.round(x),Math.round(y),Math.round(z),c,part);}
function planLine(m,a,b,y,color,width=1,part='site'){
 const steps=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));for(let i=0;i<=steps;i++){const [x,z]=toCell(a[0]+(b[0]-a[0])*i/steps,a[1]+(b[1]-a[1])*i/steps);for(let dx=0;dx<width;dx++)for(let dz=0;dz<width;dz++)m.put(Math.round(x)+dx,Math.round(y),Math.round(z)+dz,color,part);}
}
export function makeDDP(){
 const m=new VoxelModel('PT-007','DDP · 비례와 단면 재검토','DDP silhouette study',reference.pitch,'낮은 북측 몸체·높은 남측 전시 매스·세 지붕 영역·볼록한 외피와 말린 하부');
 // Site follows the road / park boundary rather than a generic rectangular plinth.
 const site=[[840,367],[1001,435],[1224,558],[1360,706],[1382,897],[1340,1090],[1200,1220],[995,1350],[774,1420],[567,1360],[408,1232],[405,1155],[489,1020],[582,844],[670,662],[754,483]];
 const parks=[[[941,445],[1000,477],[1059,510],[1086,603],[1140,654],[1135,777],[1106,805],[1046,756],[1002,657],[969,567]],[[967,707],[1017,809],[1033,850],[1009,884],[969,920],[957,903]],[[1190,831],[1172,894],[1219,923],[1175,935],[1128,902],[1072,919],[1010,933],[1050,894]],[[1020,965],[1084,956],[1131,981],[1156,1069],[1197,1133],[1241,1167],[1220,1183],[1170,1162],[1138,1108],[1095,1090],[1003,1099],[950,1098],[962,1020]]];
 for(let x=-108;x<=148;x++)for(let z=-137;z<=135;z++){
  const px=reference.origin[0]+x*reference.pitch*reference.pixelsPerMeter,pz=reference.origin[1]+z*reference.pitch*reference.pixelsPerMeter;
  if(!inside(px,pz,site))continue;
  m.put(x,0,z,'#aaa995','site');m.put(x,1,z,'#aaa995','site');m.put(x,2,z,C.paving,'site');
  const park=parks.findIndex(p=>inside(px,pz,p));if(park>=0){const h=3+Math.round(Math.min(4,distance(px,pz,parks[park])/28));for(let y=3;y<=h;y++)m.put(x,y,z,y===h?C.grass:'#a5ac95','site');}
  if(!inside(px,pz,outline))continue;
  const p=profile(px,pz),top=3+Math.round(p.top/reference.pitch),bottom=3+Math.round(p.bottom/reference.pitch),roof=roofs.findIndex(poly=>inside(px,pz,poly));
  // Fill the envelope; visible faces are generated from occupancy afterwards.
  for(let y=bottom;y<=top;y++){
   const subtle=((Math.floor((px+y*2)/19)+Math.floor(pz/23))%13+13)%13;
   const tone=subtle===0?C.light:subtle===1?C.shade:C.metal;
   m.put(x,y,z,y===top&&roof>=0?(roof===1?'#8a9180':C.grass):tone);
  }
  // Set-back dark glazing exists only under the folded skin, leaving the outer lip free.
  if(p.d>8&&p.d<10&&bottom>4&&p.passage<.15)for(let y=3;y<bottom;y++)m.put(x,y,z,C.glass);
 }
 // Access ramp rises into the south-side fold, with edges following its axis.
 for(let t=0;t<=1;t+=.012){const y=2+Math.round(t*5);planLine(m,[489+90*t,1270-145*t],[510+90*t,1278-145*t],y,C.paving,1);putPlan(m,485+90*t,y+1,1267-145*t,C.edge);putPlan(m,515+90*t,y+1,1282-145*t,C.edge);}
 // Gently curving roof paths: three separate roof areas, no punched-through holes.
 for(const [a,b] of [[[760,841],[900,657]],[[650,1092],[801,950]],[[685,1194],[960,1145]]]){
  const steps=200;for(let i=0;i<=steps;i++){const t=i/steps,px=a[0]+(b[0]-a[0])*t,pz=a[1]+(b[1]-a[1])*t;if(!roofs.some(poly=>inside(px,pz,poly)))continue;putPlan(m,px,3+Math.round(profile(px,pz).top/reference.pitch),pz,'#a5ac9d','building');}
 }
 return {...m.finish(),revision:4,sources:[reference.source],reviewStatus:'DDP 단독 형태 검토 · 축척 추정 및 복셀 단순화 · 실측 아님'};
}
