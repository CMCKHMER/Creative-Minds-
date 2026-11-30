import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const args=[...chromium.args,'--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
const b=await puppeteer.launch({args,executablePath:await chromium.executablePath(),headless:'shell',ignoreDefaultArgs:['--disable-gpu']});
const p=await b.newPage();
await p.setViewport({width:1920,height:995,deviceScaleFactor:1});
await p.goto('http://127.0.0.1:5173/#toefl-ibt-mock',{waitUntil:'networkidle2',timeout:150000});
await new Promise(r=>setTimeout(r,9000));
const steps = {
  baseline: () => {},
  hidePanel: () => { const e=document.querySelector('.cmc-world-panel'); if(e) e.style.visibility='hidden'; },
  hideCardImg: () => { const e=document.querySelector('img[src*="card-toefl-ibt"]'); if(e) e.style.visibility='hidden'; },
  hideFog: () => { document.querySelectorAll('.cmc-world-panel [aria-hidden="true"]').forEach(e=>{ if((e.className||'').toString().includes('blur')) e.style.visibility='hidden'; }); },
  hideGrid: () => { document.querySelectorAll('.cmc-world-panel [aria-hidden="true"]').forEach(e=>{ if((e.className||'').toString().includes('bg-[linear-gradient')) e.style.visibility='hidden'; }); },
  hideEverythingButIframe: () => { document.querySelectorAll('body *').forEach(e=>{ if(!e.closest('.cmc-sphere-environment') && e.tagName!=='SCRIPT') e.style.visibility='hidden'; }); },
};
for (const [name,fn] of Object.entries(steps)) {
  await p.evaluate(()=>{ /* reset */ document.querySelectorAll('[style*="visibility"]').forEach(e=>e.style.visibility=''); });
  await p.evaluate(fn);
  await new Promise(r=>setTimeout(r,800));
  await p.screenshot({path:`/tmp/bi-${name}.png`});
  console.log('shot', name);
}
await b.close();
