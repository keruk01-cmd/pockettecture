import catalog from './catalogModelVersions.json' with {type:'json'};
const revisions:Record<string,string>=catalog;

export function buildingRevisionUrl(source: string) {
  const match = /^(.*\/studies\/)(?:seoul-100|seoul-five)\/(PT-\d+)_([^/]+)\.glb$/.exec(source);
  if (!match) return;
  const [, directory, id] = match;
  const revision = revisions[id];
  if (revision) return directory + 'model-rules/models/' + id + '_' + revision + '.glb';
}

export function buildingPreviewUrl(source:string){
  const match=/^(.*\/studies\/)(?:seoul-five|seoul-100)\/(PT-\d+)_[^/]+?_v\d+(-rear|-top)?\.png$/.exec(source);
  if(!match||!revisions[match[2]])return source;
  return match[1]+'model-rules/previews/'+match[2]+'_'+revisions[match[2]]+(match[3]??'')+'.png';
}
