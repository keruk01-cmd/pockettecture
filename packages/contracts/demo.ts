import {sanitizeVoxels,validCoordinate,type Voxel} from './spatial.ts';
export type BuildingKind = 'shop' | 'tower' | 'house';
export type Piece = { modelUrl?:string; id: string; name: string; en: string; area: string; kind: BuildingKind; color: string; description: string; hint: string; x: number; z: number; custom?: boolean; blocks?:Voxel[]; longitude?:number; latitude?:number; publishedId?:string; creator?:string; mine?:boolean; blockCount?:number };
export type Placement = { id: string; pieceId: string; rotation: number; length: number };
export type DemoState = { version: 1; collected: string[]; custom: Piece[]; placements: Placement[]; community?:Piece[] };
import {seoulLandmarks} from './seoul-landmarks.ts';
export const seeds: Piece[] = [
 ...seoulLandmarks,
 {id:'awning',name:'초록 차양의 작은 가게',en:'THE GREEN AWNING',area:'을지로 골목',kind:'shop',color:'#4b9672',description:'오래된 골목을 걷다가 만난 초록 차양. 비 오는 날 잠깐 쉬어 갈 수 있는, 도시의 작은 지붕입니다.',hint:'작은 창문 위, 길을 향해 펼쳐진 초록 지붕을 찾아보세요.',x:-6,z:3},
 {id:'brick',name:'모퉁이의 붉은 벽돌집',en:'THE BRICK CORNER',area:'을지로 골목',kind:'house',color:'#c5795b',description:'모퉁이를 돌면 보이는 붉은 벽돌. 가지런히 쌓인 시간 위로 작은 창문이 햇빛을 받아냅니다.',hint:'골목 끝, 낮은 담장 옆의 붉은 벽돌을 찾아보세요.',x:4,z:-5},
 {id:'tower',name:'하늘을 담은 계단 건물',en:'STEPS TO THE SKY',area:'청계천 산책길',kind:'tower',color:'#8095bc',description:'한 층씩 뒤로 물러나는 건물의 어깨. 작은 계단 같은 옥상들 사이로 서울의 하늘이 보입니다.',hint:'물길 건너, 옥상이 계단처럼 이어지는 건물을 찾아보세요.',x:6,z:6}
];
export const emptyState = (): DemoState => ({version:1,collected:[],custom:[],placements:[]});
export function restoreState(raw: string | null): DemoState {
 try { const s=JSON.parse(raw || 'null'); if(s?.version!==1 || !Array.isArray(s.custom) || !Array.isArray(s.collected) || !Array.isArray(s.placements)) return emptyState();
 const custom: Piece[]=s.custom.filter((p:Piece)=>p && typeof p.id==='string' && p.id.startsWith('local-') && typeof p.name==='string' && p.name.length<=40 && typeof p.description==='string' && ['shop','tower','house'].includes(p.kind) && /^#[0-9a-f]{6}$/i.test(p.color) && Number.isFinite(p.x) && Number.isFinite(p.z)).slice(0,30);
 for(const p of custom){if(p.blocks)p.blocks=sanitizeVoxels(p.blocks);if(!validCoordinate({longitude:p.longitude!,latitude:p.latitude!})){delete p.longitude;delete p.latitude;}}
 const community:Piece[]=(Array.isArray(s.community)?s.community:[]).filter((p:Piece)=>p&&typeof p.id==='string'&&p.id.startsWith('public-')&&typeof p.name==='string'&&p.name.length<=40&&/^#[0-9a-f]{6}$/i.test(p.color)&&validCoordinate({longitude:p.longitude!,latitude:p.latitude!})).slice(0,100).map((p:Piece)=>({...p,blocks:sanitizeVoxels(p.blocks)}));
 const ids=new Set([...seeds,...custom,...community].map(p=>p.id)); const collected=[...new Set<string>(s.collected.filter((id:unknown)=>typeof id==='string' && ids.has(id)))];
 const placements: Placement[]=s.placements.filter((p:Placement)=>p && typeof p.id==='string' && collected.includes(p.pieceId) && Number.isFinite(p.rotation) && p.rotation>=-180 && p.rotation<=180 && Number.isFinite(p.length) && p.length>=1 && p.length<=4).slice(0,12);
 return {version:1,custom,collected,placements,...(community.length?{community}:{})}; } catch {return emptyState();}
}
export function collect(state:DemoState,id:string):DemoState { if(state.collected.includes(id)||![...seeds,...state.custom,...(state.community||[])].some(p=>p.id===id))return state; return {...state,collected:[...state.collected,id]}; }
