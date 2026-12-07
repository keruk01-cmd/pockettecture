import {cpSync,mkdirSync} from 'node:fs';
mkdirSync('dist',{recursive:true});
cpSync('apps/web/dist','dist',{recursive:true});
console.log('Static deployment prepared in dist/');
