import {sanitizeVoxels,validVoxel,checkLocation,distanceMeters,validCoordinate} from '../packages/contracts/spatial.ts';
import {inSeoul} from '../packages/contracts/seoul.ts';
const encoder=new TextEncoder();
async function hash(value){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(value)))].map(b=>b.toString(16).padStart(2,'0')).join('');}
function json(value,status=200,headers={}){return Response.json(value,{status,headers:{'cache-control':'no-store',...headers}});}
function piece(row,owner,full=false){return {id:row.id,publishedId:row.id,name:row.name,creator:row.creator,longitude:row.longitude,latitude:row.latitude,color:row.color,blockCount:row.block_count,kind:'shop',en:'COMMUNITY MODEL',area:'공개 모형',description:`${row.creator} 님이 만든 모형`,hint:'공개 지도 위치',x:0,z:0,custom:false,mine:row.owner_hash===owner,...(full?{blocks:JSON.parse(row.model_json)}:{})};}
async function body(request){const reader=request.body?.getReader();if(!reader)return {};let size=0,parts=[];while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>300000){await reader.cancel();throw new Error('BODY_TOO_LARGE');}parts.push(value);}const bytes=new Uint8Array(size);let offset=0;for(const p of parts){bytes.set(p,offset);offset+=p.length;}return JSON.parse(new TextDecoder().decode(bytes));}
export async function handleApi(request,env){
 const url=new URL(request.url);if(!url.pathname.startsWith('/api/'))return null;if(!env.DB)return json({error:'STORAGE_UNAVAILABLE'},503);
 if(!['GET','POST','DELETE'].includes(request.method))return json({error:'METHOD_NOT_ALLOWED'},405);
 if(request.method!=='GET'&&request.headers.get('origin')!==url.origin)return json({error:'ORIGIN_REJECTED'},403);
 let token=request.headers.get('cookie')?.match(/(?:^|;\s*)pocket_session=([a-f0-9]{64})(?:;|$)/)?.[1];let cookie;
 if(!token){token=[...crypto.getRandomValues(new Uint8Array(32))].map(b=>b.toString(16).padStart(2,'0')).join('');cookie=`pocket_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000${url.protocol==='https:'?'; Secure':''}`;}
 const owner=await hash(token),DB=env.DB,now=Date.now();let response;
 try{
 const id=url.pathname.split('/')[3];
 if(url.pathname==='/api/pieces'&&request.method==='GET'){
 const longitude=Number(url.searchParams.get('lon')),latitude=Number(url.searchParams.get('lat')),radius=Math.max(40,Math.min(5000,Number(url.searchParams.get('radius'))||1000));if(!validCoordinate({longitude,latitude}))return json({error:'INVALID_LOCATION'},400);
 const rows=await DB.prepare('SELECT id,owner_hash,name,creator,longitude,latitude,color,block_count FROM public_pieces WHERE active=1 AND longitude BETWEEN ? AND ? AND latitude BETWEEN ? AND ? LIMIT 150').bind(longitude-radius/80000,longitude+radius/80000,latitude-radius/110000,latitude+radius/110000).all();response=json({pieces:rows.results.filter(r=>distanceMeters({longitude,latitude},r)<=radius).sort((a,b)=>distanceMeters({longitude,latitude},a)-distanceMeters({longitude,latitude},b)).slice(0,80).map(r=>piece(r,owner))});
 }else if(url.pathname==='/api/pieces'&&request.method==='POST'){
 const b=await body(request),blocks=sanitizeVoxels(b.blocks);if(typeof b.name!=='string'||!b.name.trim()||b.name.length>40||typeof b.creator!=='string'||!b.creator.trim()||b.creator.length>24||!validCoordinate(b)||!inSeoul(b)||!Array.isArray(b.blocks)||!blocks.length||b.blocks.length>4096||!b.blocks.every(validVoxel))return json({error:'INVALID_MODEL'},400);
 const fingerprint=await hash(JSON.stringify({name:b.name.trim(),longitude:b.longitude,latitude:b.latitude,blocks}));const existing=await DB.prepare('SELECT * FROM public_pieces WHERE owner_hash=? AND fingerprint=?').bind(owner,fingerprint).first();
 if(existing){await DB.prepare('UPDATE public_pieces SET active=1 WHERE id=? AND owner_hash=?').bind(existing.id,owner).run();response=json({piece:piece(existing,owner,true)});}else{const id=`public-${crypto.randomUUID()}`;const result=await DB.prepare('INSERT INTO public_pieces (id,owner_hash,fingerprint,name,creator,longitude,latitude,color,block_count,model_json,created_at) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM public_pieces WHERE owner_hash=?)<30 AND (SELECT COUNT(*) FROM public_pieces WHERE owner_hash=? AND created_at>?)<6').bind(id,owner,fingerprint,b.name.trim(),b.creator.trim(),b.longitude,b.latitude,blocks[0].color,blocks.length,JSON.stringify(blocks),now,owner,owner,now-60000).run();if(!result.meta.changes)return json({error:'PUBLISH_LIMIT'},429);const row=await DB.prepare('SELECT * FROM public_pieces WHERE id=?').bind(id).first();response=json({piece:piece(row,owner,true)},201);}
 }else if(url.pathname==='/api/collections'&&request.method==='GET'){
 const rows=await DB.prepare('SELECT p.* FROM collections c JOIN public_pieces p ON p.id=c.piece_id WHERE c.owner_hash=? AND p.active=1 ORDER BY c.collected_at LIMIT 100').bind(owner).all();response=json({pieces:rows.results.map(r=>piece(r,owner,true))});
 }else if(id&&url.pathname===`/api/pieces/${id}`&&request.method==='GET'){
 const row=await DB.prepare('SELECT * FROM public_pieces WHERE id=? AND active=1').bind(id).first();response=row?json({piece:piece(row,owner,true)}):json({error:'NOT_FOUND'},404);
 }else if(id&&url.pathname===`/api/pieces/${id}`&&request.method==='DELETE'){
 const result=await DB.prepare('UPDATE public_pieces SET active=0 WHERE id=? AND owner_hash=? AND active=1').bind(id,owner).run();response=result.meta.changes?json({ok:true}):json({error:'NOT_FOUND'},404);
 }else if(id&&url.pathname===`/api/pieces/${id}/challenge`&&request.method==='POST'){
 const row=await DB.prepare('SELECT id FROM public_pieces WHERE id=? AND active=1').bind(id).first();if(!row)return json({error:'NOT_FOUND'},404);
 await DB.prepare('DELETE FROM collection_challenges WHERE expires_at<?').bind(now-86400000).run();const challenge=crypto.randomUUID();const inserted=await DB.prepare('INSERT INTO collection_challenges (id,owner_hash,piece_id,expires_at,created_at) SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM collection_challenges WHERE owner_hash=? AND created_at>?)<15').bind(challenge,owner,id,now+60000,now,owner,now-60000).run();response=inserted.meta.changes?json({challenge_id:challenge,expires_at:now+60000}):json({error:'RATE_LIMITED'},429);
 }else if(url.pathname==='/api/claim'&&request.method==='POST'){
 const b=await body(request);if(typeof b.challenge_id!=='string'||typeof b.request_id!=='string'||! /^[a-zA-Z0-9-]{8,80}$/.test(b.request_id))return json({error:'INVALID_REQUEST'},400);
 const c=await DB.prepare('SELECT * FROM collection_challenges WHERE id=? AND owner_hash=?').bind(b.challenge_id,owner).first();if(!c||c.expires_at<now)return json({error:'EXPIRED_CHALLENGE'},409);if(c.used_at&&c.request_id!==b.request_id)return json({error:'USED_CHALLENGE'},409);
 const row=await DB.prepare('SELECT * FROM public_pieces WHERE id=? AND active=1').bind(c.piece_id).first();if(!row)return json({error:'NOT_FOUND'},404);const result=checkLocation(b.position,row,now);if(result!=='OK')return json({error:result},422);
 await DB.batch([DB.prepare('INSERT INTO collections (owner_hash,piece_id,collected_at) SELECT ?,?,? WHERE EXISTS (SELECT 1 FROM collection_challenges c JOIN public_pieces p ON p.id=c.piece_id WHERE c.id=? AND c.owner_hash=? AND c.expires_at>=? AND c.used_at IS NULL AND p.active=1) ON CONFLICT(owner_hash,piece_id) DO NOTHING').bind(owner,c.piece_id,now,c.id,owner,now),DB.prepare('UPDATE collection_challenges SET used_at=?,request_id=? WHERE id=? AND owner_hash=? AND used_at IS NULL AND EXISTS (SELECT 1 FROM collections WHERE owner_hash=? AND piece_id=?)').bind(now,b.request_id,c.id,owner,owner,c.piece_id)]);
 const saved=await DB.prepare('SELECT collected_at FROM collections WHERE owner_hash=? AND piece_id=?').bind(owner,c.piece_id).first();response=saved?json({piece:piece(row,owner,true),collected_at:saved.collected_at}):json({error:'CLAIM_CONFLICT'},409);
 }else response=json({error:'NOT_FOUND'},404);
 }catch(e){response=json({error:e.message==='BODY_TOO_LARGE'?'BODY_TOO_LARGE':e instanceof SyntaxError?'INVALID_JSON':'REQUEST_FAILED'},e.message==='BODY_TOO_LARGE'?413:e instanceof SyntaxError?400:500);}
 if(cookie)response.headers.set('set-cookie',cookie);return response;
}
