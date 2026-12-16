import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {chromium} from 'playwright';
const root=path.resolve(import.meta.dirname,'..'),phase=process.env.VISUAL_PHASE||'after',out=path.resolve(process.env.TEST_OUTPUT||'test-results/visual-system',phase);await fs.mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{try{const file=path.resolve(root,'.'+(new URL(req.url,'http://local').pathname.replace(/\/$/,'/index.html')));if(!file.startsWith(root+'/'))throw Error();res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.jpg':'image/jpeg','.woff2':'font/woff2'})[path.extname(file)]||'application/octet-stream');res.end(await fs.readFile(file))}catch{res.writeHead(404);res.end()}});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({channel:'chrome'}),report={phase,viewports:[],errors:[]};
try{for(const [width,height] of [[1440,900],[768,1024],[390,844],[360,800]]){
 const context=await browser.newContext({viewport:{width,height}}),page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));await page.goto(`http://127.0.0.1:${server.address().port}/`,{waitUntil:'networkidle'});await page.waitForTimeout(1800);
 if(phase==='after'){const hero=page.locator('.hero-phone img');await hero.evaluate(e=>e.decode());assert.equal(await hero.getAttribute('src'),'assets/screens/S01-continuous-room.webp');assert.equal(await hero.evaluate(e=>e.naturalWidth),852)}
 // Approved hero image replacement uses a new URL for cache invalidation; normalize only that asset in the original layout baseline.
 const fingerprint=await page.evaluate(()=>({text:document.body.innerText.replace(/\s+/g,' ').trim(),links:[...document.querySelectorAll('a')].map(e=>e.getAttribute('href')),images:[...document.images].filter(e=>!e.closest('.story-device')).map(e=>e.getAttribute('src')==='assets/screens/S01-mock-books-08ff3da1.png'?'assets/screens/S01.jpg':e.getAttribute('src')),sections:[...document.querySelectorAll('main>section')].map(e=>({id:e.id,height:e.getBoundingClientRect().height})),phoneWidth:document.querySelector('.hero-phone').getBoundingClientRect().width}));
 await page.screenshot({path:path.join(out,`${width}-hero.png`)});const samples=[];
 for(let i=0;i<=10;i++){
  const progress=i/10;await page.locator('#journey').evaluate((e,p)=>scrollTo({top:e.offsetTop+(e.offsetHeight-innerHeight)*p,behavior:'instant'}),progress);await page.waitForTimeout(i%5===0?950:140);
  const sample=await page.evaluate(()=>{const q=document.querySelector('#journey'),panel=q.querySelector('.is-active'),phone=q.querySelector('.phone'),visible=e=>{const r=e.getBoundingClientRect();return Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,78))>30};return {progress:Number(q.style.getPropertyValue('--story-progress')),scene:q.dataset.scene,panelVisible:!!panel&&visible(panel),phoneVisible:visible(phone),indicator:!!q.querySelector('.story-ruler'),overflow:document.documentElement.scrollWidth>innerWidth,indicatorPosition:(()=>{const ruler=q.querySelector('.story-ruler');if(!ruler)return null;if(getComputedStyle(ruler).display!=='none'){const r=ruler.getBoundingClientRect(),p=q.querySelector('.ruler-pointer').getBoundingClientRect();return (p.y+p.height/2-r.y)/r.height}const line=q.querySelector('.story-progress');return parseFloat(getComputedStyle(line,'::after').left)/line.getBoundingClientRect().width})(),activeMarkerOpacity:q.querySelector('.story-ruler')?getComputedStyle(q.querySelector(`.ruler-stop[data-index="${q.dataset.scene}"]`)).opacity:null}});
  assert.ok(sample.panelVisible&&sample.phoneVisible,'No blank sticky viewport');assert.equal(sample.overflow,false);assert.ok(Math.abs(sample.progress-progress)<.003);if(phase==='after'){assert.equal(sample.indicator,true);assert.ok(Math.abs(sample.indicatorPosition-progress)<.01,'Indicator must continuously follow existing progress');assert.equal(sample.activeMarkerOpacity,'1')};samples.push(sample);
  await page.screenshot({path:path.join(out,`${width}-story-${i}.png`)});
 }
 await page.locator('#films').scrollIntoViewIfNeeded();await page.waitForTimeout(300);await page.screenshot({path:path.join(out,`${width}-cards.png`)});
 if(phase==='after'){
  const ratio=await page.locator('.hero .btn.primary').evaluate(e=>{const c=getComputedStyle(e),lum=color=>{const rgb=color.match(/[0-9.]+/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722},a=lum(c.color),b=lum(c.backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)});assert.ok(ratio>=4.5,'Primary CTA contrast');
  if(width>760)assert.ok(await page.locator('.physics-body svg').evaluateAll(es=>new Set(es.map(e=>e.innerHTML)).size)>=24,'24 independently rendered motif variants');
  await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.locator('.story-ruler').isVisible(),false);for(const p of await page.locator('[data-story-panel]').all())assert.equal(await p.evaluate(e=>getComputedStyle(e).display!=='none'),true);
  // The checked-in 2026 baseline predates the family wall. These fingerprints
  // were measured on unmodified 279488ec. Reverse only the planned entry edits.
  const original={
    1440:'f125bde44a798cea89ac811ec70b0526795b672cb7c23bcdb64be358ba243982',
    768:'61724c5dac481858ba67296fca2b678e0c4616aea17baddc3c74b442a790be82',
    390:'2079e7d353f774a92cd7382009779d5ebdcc9a367dee59159c09e496e9d43a80',
    360:'44a2f6d6bb987b17d829adef39bc1f991d74f02511814f6595926a80abdb2398'
  };
  const normalized=structuredClone(fingerprint);
  normalized.text=normalized.text.replaceAll('和家人录一页','立即体验网页版').replace('录一页无需登录 · 只留在此浏览器','体验测试阶段 · 完整功能需要体验账号');
  const destination='https://134.175.114.73/';
  const indices=normalized.links.map((href,i)=>href?.startsWith(destination)?i:-1).filter(i=>i>=0);
  assert.deepEqual(indices.map(i=>normalized.links[i].slice(destination.length)),['#leave','#leave','#auth','#home','#home','#home','#home','#home','#leave']);
  indices.forEach((index,i)=>{normalized.links[index]=destination+([2,3].includes(i)?'#auth':'')});
  const before=await fs.readFile(path.join(out,'..','before','results.json'),'utf8').catch(()=>null);
  if(before) assert.deepEqual(normalized,JSON.parse(before).viewports.find(v=>v.width===width).fingerprint);
  assert.equal(createHash('sha256').update(JSON.stringify(normalized)).digest('hex'),original[width],'Other copy, links, images and section geometry must stay unchanged');

 }
 report.viewports.push({width,height,fingerprint,samples});await context.close();
}if(phase==='after'){const c=await browser.newContext({javaScriptEnabled:false}),p=await c.newPage();await p.goto(`http://127.0.0.1:${server.address().port}/`);assert.equal(await p.locator('.story-ruler').isVisible(),false);await c.close()}assert.deepEqual(report.errors,[]);report.status='PASS'}catch(e){report.status='FAIL';report.failure=e.stack;throw e}finally{await fs.writeFile(path.join(out,'results.json'),JSON.stringify(report,null,2));await browser.close();await new Promise(r=>server.close(r))}console.log(phase,report.status);
