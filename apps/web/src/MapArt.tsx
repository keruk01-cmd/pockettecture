import type {SkyMode} from './weather';

// Small isometric pieces use the same three lit faces as the city blocks.
function Cube({x,y,tint}:{x:number;y:number;tint:string[]}){
 return <g transform={`translate(${x} ${y})`}>
  <path fill={tint[0]} d="M0 4 8 0 16 4 8 8Z"/>
  <path fill={tint[1]} d="M0 4 8 8 8 17 0 13Z"/>
  <path fill={tint[2]} d="M8 8 16 4 16 13 8 17Z"/>
 </g>;
}
const red=['#ffb774','#f4784f','#b44f39'],teal=['#8be1cd','#4fb8a1','#206d70'],blue=['#a6dcf5','#649ccc','#395d8b'];
export function MapArt(){
 return <svg className="map-art" viewBox="0 0 36 36" aria-hidden="true">
  <Cube x={10} y={10} tint={blue}/><Cube x={2} y={14} tint={teal}/><Cube x={18} y={14} tint={blue}/>
  <Cube x={10} y={18} tint={red}/><Cube x={10} y={1} tint={red}/>
 </svg>;
}

export function SkyIcon({kind}:{kind:SkyMode|'cloud'}){
 return <svg viewBox="0 0 32 32" aria-hidden="true" className="sky-icon" shapeRendering="crispEdges">
  {kind==='night'?<>
   <path fill="#ffc958" d="M15 3h5v3h-3v8h3v3h4v2h6v4h-3v3h-4v2H11v-2H7v-4H4V10h3V7h3V5h5Z"/>
   <path fill="#fffbce" d="M24 3h2v3h3v2h-3v3h-2V8h-3V6h3Z"/>
  </>:kind==='snow'||kind==='rain'||kind==='cloud'?<>
   <path fill="#6896c9" d="M2 13h4V9h5V5h10v4h4v4h5v8H2Z"/>
   <path fill="#fffefa" d="M2 13h4V9h5V5h9v5h4v4h4v4H2Z"/>
   {kind==='snow'?<path fill="#fff" d="M6 23h4v4H6zm8 3h4v4h-4zm8-3h4v4h-4Z"/>:kind==='rain'&&<path stroke="#27679b" strokeWidth="3" d="M9 23v5m7-4v6m7-7v5"/>}
  </>:<>
   <path stroke={kind==='sunset'?'#db5632':'#f69928'} strokeWidth="2.5" d="M16 1v5m0 20v5M1 16h5m20 0h5M5 5l4 4m14 14 4 4M5 27l4-4M23 9l4-4"/>
   <path fill={kind==='sunset'?'#ff7551':'#ffbf30'} d="M11 8h10v3h3v10h-3v3H11v-3H8V11h3Z"/>
   <path fill="#ffeb88" d="M11 11h8v3h-5v4h-3Z"/>
   {kind==='sunset'&&<path fill="#87506c" d="M0 19h32v4H0zm5 6h22v3H5Z"/>}
  </>}
 </svg>;
}
