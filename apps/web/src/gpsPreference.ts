const key='pockettecture.gps.enabled';

// A preference is never a substitute for the browser's current permission.
export function rememberGPS(enabled:boolean){
 try{localStorage.setItem(key,enabled?'on':'off');}catch{/* Private browsing. */}
}

export async function canResumeGPS(){
 try{
  if(!window.isSecureContext||!navigator.geolocation||localStorage.getItem(key)==='off')return false;
  const status=await navigator.permissions.query({name:'geolocation'});
  return status.state==='granted';
 }catch{return false;}
}
