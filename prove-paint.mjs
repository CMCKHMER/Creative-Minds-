import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const args=[...chromium.args,'--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
const b=await puppeteer.launch({args,executablePath:await chromium.executablePath(),headless:'shell',ignoreDefaultArgs:['--disable-gpu']});
const p=await b.newPage();
await p.setViewport({width:1920,height:995,deviceScaleFactor:1});
await p.goto('http://127.0.0.1:5173/#toefl-ibt-mock',{waitUntil:'networkidle2',timeout:150000});
await new Promise(r=>setTimeout(r,9000));
await p.screenshot({path:'/tmp/proof-before.png'});
// 1. hide ONLY the card image
const hid = await p.evaluate(()=>{
  const img=document.querySelector('img[src*="card-toefl-ibt"]');
  if(!img) return 'no img';
  img.style.outline='4px solid magenta';
  const r=img.getBoundingClientRect();
  return {rect:[Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)],src:img.getAttribute('src'),opacity:getComputedStyle(img).opacity};
});
console.log('card img:', JSON.stringify(hid));
await new Promise(r=>setTimeout(r,700));
await p.screenshot({path:'/tmp/proof-outline.png'});
await p.evaluate(()=>{ const img=document.querySelector('img[src*="card-toefl-ibt"]'); img.style.visibility='hidden'; });
await new Promise(r=>setTimeout(r,700));
await p.screenshot({path:'/tmp/proof-noimg.png'});
console.log('img hidden');
await b.close();
