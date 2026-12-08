import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig(({mode})=>{
 const base=mode==='corearc'?'/pockettecture/':'/';
 return {
  base,
  plugins:[react(),{
   name:'scoped-corearc-paths',enforce:'pre',
   transform(code,id){
    if(base==='/'||id.includes('node_modules')||! /\.[cm]?[jt]sx?$/.test(id))return;
    return code.replace(/(["'`])\/(studies|terrain|geography|branding|dev|api)(?=[/"'`?])/g,`$1${base}$2`).replace(/(["'`])\/(?=["'`?])/g,`$1${base}`);
   }
  }],
  server:{proxy:{'/api':{target:'http://127.0.0.1:8788',changeOrigin:false}}},
  build:{rollupOptions:{output:{manualChunks:{three:['three','three/addons/controls/OrbitControls.js'],maplibre:['maplibre-gl']}}}}
 };
});
