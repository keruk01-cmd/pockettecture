import fs from 'node:fs';import path from 'node:path';import {gzipSync,gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
const source=path.resolve('apps/web/dist'),repo=path.resolve('.local/corearc-deploy'),target=path.join(repo,'pockettecture');
const archiveBase='https://github.com/keruk01-cmd/pockettecture/releases/download/web-20261208/';
const allowed=new Map();for(const folder of ['seoul-100','seoul-five','ddp-review','mobile']){const base='studies/'+folder;const m=JSON.parse(fs.readFileSync(path.join(source,base,'manifest.json')));const set=new Set(m.flatMap(r=>r.filename?[r.filename+'.glb',r.filename+'.voxels.json',r.filename+'.png',...(r.views||[])]:[r.modelUrl.split('/').pop()]));allowed.set(base,set);}
const comparison=JSON.parse(fs.readFileSync(path.join(source,'studies/model-rules/catalog.json')));
for(const entry of comparison)for(const version of entry.versions){
 if(version.url.startsWith('../seoul-100/'))allowed.get('studies/seoul-100').add(path.posix.basename(version.url));
}
const evidence=[];let bytes=0;
function walk(dir){for(const f of fs.readdirSync(dir)){const file=path.join(dir,f),rel=path.relative(source,file).replaceAll('\\','/');if(fs.statSync(file).isDirectory()){if(!['studies/seoul-reviewed'].includes(rel))walk(file);continue;}
 if(rel.endsWith('.zip'))continue;
 const parent=path.posix.dirname(rel),set=allowed.get(parent);if(set&&/\.(glb|png|voxels\.json)$/.test(f)&&!set.has(f))continue;
 let raw=fs.readFileSync(file);if(/\.(html|json|mjs)$/.test(f)){let text=raw.toString('utf8').replace(/(["'`])\/(studies|terrain|geography|branding|dev)(?=[/"'`?])/g,'$1/pockettecture/$2');text=text.replace(/(["'`])\/\?study=/g,'$1/pockettecture/?study=');text=text.replace(/(?:\.\.\/seoul-100\/)?POCKETTECTURE_Seoul_239_v05\.zip/g,archiveBase+'POCKETTECTURE_Seoul_239_v05.zip').replace(/POCKETTECTURE_Seoul_Five_v03\.zip/g,archiveBase+'POCKETTECTURE_Seoul_Five_v03.zip');raw=Buffer.from(text);}
 const compressed=/\.(glb|json)$/.test(f),out=path.join(target,rel+(compressed?'.gz':''));let body=raw;if(compressed){const cached=fs.existsSync(out)?fs.readFileSync(out):null;body=cached&&gunzipSync(cached).equals(raw)?cached:gzipSync(raw,{level:9});}fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,body);if(compressed&&!gunzipSync(body).equals(raw))throw Error(rel);bytes+=body.length;evidence.push({path:'/pockettecture/'+rel,bytes:raw.length,sha256:createHash('sha256').update(raw).digest('hex')});
}}
walk(source);
fs.mkdirSync(path.join(target,'dev'),{recursive:true});for(const page of ['buildings','pixelate'])fs.copyFileSync(path.join(target,'index.html'),path.join(target,'dev',page+'.html'));

const configFile=path.join(repo,'vercel.json'),config=JSON.parse(fs.readFileSync(configFile));config.headers=config.headers.filter(r=>!r.source.startsWith('/pockettecture'));config.rewrites=config.rewrites.filter(r=>!r.source.startsWith('/pockettecture'));const routes=[{source:'/pockettecture',destination:'/pockettecture/index.html'},{source:'/pockettecture/',destination:'/pockettecture/index.html'},{source:'/pockettecture/api/:path*',destination:'/api/pockettecture-unavailable'}];
for(const ext of ['glb','json']){const source='/pockettecture/:asset(.*\\.'+ext+')';routes.push({source,destination:'/pockettecture/:asset.gz'});config.headers.push({source,headers:[{key:'Content-Encoding',value:'gzip'},{key:'Content-Type',value:ext==='json'?'application/json; charset=utf-8':'model/gltf-binary'}]});}
for(const name of ['POCKETTECTURE_Seoul_239_v05.zip','POCKETTECTURE_Seoul_Five_v03.zip'])routes.push({source:'/pockettecture/studies/'+(name.includes('Five')?'seoul-five':'seoul-100')+'/'+name,destination:archiveBase+name});
config.rewrites=[...routes,...config.rewrites];for(const fn of Object.values(config.functions||{})){if(fn.excludeFiles?.startsWith('{')&&!fn.excludeFiles.includes('pockettecture/**'))fn.excludeFiles=fn.excludeFiles.replace('{','{pockettecture/**,');}config.headers.push({source:'/pockettecture/:path*',headers:[{key:'X-Pockettecture-Release',value:'20261212-seongsu-terraces'},{key:'Cache-Control',value:'public, max-age=0, must-revalidate'}]});fs.writeFileSync(configFile,JSON.stringify(config,null,2)+'\n');
fs.writeFileSync(path.join(repo,'api/pockettecture-unavailable.js'),"export default function handler(req,res){res.status(503).json({error:'SERVER_UNAVAILABLE'});}\n");
fs.writeFileSync('.local/corearc-deployment-assets.json',JSON.stringify(evidence,null,2));console.log({files:evidence.length,MB:bytes/1e6});
