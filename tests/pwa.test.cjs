const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const test = require('node:test'), assert = require('node:assert/strict');
const root=path.join(__dirname,'..'), scope='https://morusu16.github.io/teppeki-sprint/';
test('all manifest launch targets and image sizes match deployed files',()=>{
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.webmanifest')));
 for(const k of ['scope','id','start_url'])assert.equal(new URL(manifest[k],scope).href,scope);
 assert.equal(manifest.display,'standalone');
 for(const icon of manifest.icons){const b=fs.readFileSync(path.join(root,icon.src));assert.equal(b.subarray(1,4).toString(),'PNG');assert.equal(b.readUInt32BE(16)+'x'+b.readUInt32BE(20),icon.sizes)}
});
test('fresh install, offline launch and update isolation',async()=>{
 const handlers={}, storage=new Map([['other-app-cache',new Map()],['teppeki-sprint-shell:'+scope+':outdated',new Map()]]);
 const caches={keys:async()=>[...storage.keys()],delete:async k=>storage.delete(k),open:async k=>{
  if(!storage.has(k))storage.set(k,new Map());
  const rows=storage.get(k);return {addAll:async reqs=>{for(const r of reqs){assert.ok(r.url.startsWith(scope));const local=path.join(root,r.url.slice(scope.length));rows.set(r.url,new Response(fs.readFileSync(local)));}},match:async u=>rows.get(u)?.clone()}
 }};
 let calls=0;const self={registration:{scope},clients:{claim(){}},skipWaiting(){},addEventListener:(k,f)=>handlers[k]=f};
 vm.runInNewContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),{self,caches,URL,Request,Response,fetch:()=>{calls++;throw Error('offline')}});
 for(const event of ['install','activate']){let wait;handlers[event]({waitUntil:p=>wait=p});await wait}
 assert.ok(storage.has('other-app-cache'));assert.ok(!storage.has('teppeki-sprint-shell:'+scope+':outdated'));
 function handle(url,mode='cors',method='GET',secret=false){let p;handlers.fetch({request:{url,mode,method,headers:{has:()=>secret}},respondWith:v=>p=v});return p}
 for(const leaf of ['', '?v=1','index.html']){const response=await handle(scope+leaf,'navigate');assert.match(await response.text(),/鉄壁 Sprint/)}
 for(const leaf of ['manifest.webmanifest','app-install.js','icons/apple-touch.png','icons/open-on-phone.png'])assert.equal((await handle(scope+leaf)).status,200);
 for(const [url,mode,method,secret] of [['https://api.openai.com/v1/chat/completions','cors','POST',true],[scope+'arbitrary.json','cors'],[scope+'index.html','cors','GET',true],['https://morusu16.github.io/lingual-pdf-reader/','navigate']])assert.equal(handle(url,mode,method,secret),undefined);
 assert.equal(calls,0);
});
