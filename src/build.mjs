// node build.mjs TOOLS_DIR  -> ../site (hosted) and ../site-private/index.html (one file, no service worker)
import {createRequire} from 'module';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';import crypto from 'crypto';
const T=path.resolve(process.argv[2]),here=path.dirname(fileURLToPath(import.meta.url)),R=createRequire(T+'/package.json');
const r=await R('esbuild').build({entryPoints:[here+'/app.js'],bundle:true,minify:true,format:'iife',write:false,charset:'ascii',nodePaths:[T+'/node_modules'],loader:{'.pdf':'binary'},target:'es2022',define:{'import.meta.url':'"https://x.invalid/"'},logLevel:'error'});
const js=r.outputFiles[0].text.replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--');
const font=fs.readFileSync(T+'/node_modules/@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2').toString('base64');
const H=fs.readFileSync(here+'/index.html','utf8'),F=p=>fs.readFileSync(T+'/node_modules/@fontsource/'+p).toString('base64'),fill=h=>h.replace('__ANTON__',()=>F('anton/files/anton-latin-400-normal.woff2')).replace('__HAND__',()=>F('caveat/files/caveat-latin-700-normal.woff2')).replace('__FONT__',()=>font).replace('__APP__',()=>js);
const U='https://between-the-lines-7hv1.onrender.com/';
const head=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src 'self' data: blob:; font-src data: blob:; connect-src 'self'; frame-src 'self' about:; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'">
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png">
<meta property="og:title" content="Your AI can read what you can’t see"><meta property="og:description" content="Open a file and see the words hidden from you that an AI can still read."><meta property="og:image" content="${U}share.png"><meta property="og:url" content="${U}"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image"><link rel="canonical" href="${U}">`;
const S=here+'/../site',P=here+'/../site-private';fs.mkdirSync(S,{recursive:true});fs.mkdirSync(P,{recursive:true});
const pub=fill(H.replace('<!--HOSTED-->',()=>head));fs.writeFileSync(S+'/index.html',pub);fs.writeFileSync(P+'/index.html',fill(H.replace('<!--HOSTED-->','')));
const v=crypto.createHash('sha1').update(pub).digest('hex').slice(0,10);
fs.writeFileSync(S+'/sw.js',`const C='btl-${v}',F=['./','manifest.webmanifest','icon-192.png','icon-512.png'];
addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
e.respondWith(e.request.mode==='navigate'?fetch(e.request).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(C).then(x=>x.put('./',c)))}return r}).catch(()=>caches.match('./')):caches.match(e.request).then(r=>r||fetch(e.request)))});`);
fs.writeFileSync(S+'/manifest.webmanifest',JSON.stringify({name:'Between the Lines',short_name:'Between Lines',start_url:'./',display:'standalone',background_color:'#0c0719',theme_color:'#0c0719',icons:[192,512].map(s=>({src:`icon-${s}.png`,sizes:`${s}x${s}`,type:'image/png',purpose:'any'}))}));
console.log('built',v,(pub.length/1e6).toFixed(2)+' MB');
