import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const args=[...chromium.args,'--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
const b=await puppeteer.launch({args,executablePath:await chromium.executablePath(),headless:'shell',ignoreDefaultArgs:['--disable-gpu']});
const p=await b.newPage();
await p.setViewport({width:1920,height:995,deviceScaleFactor:1});
await p.goto('http://127.0.0.1:5173/#toefl-ibt-mock',{waitUntil:'networkidle2',timeout:150000});
await new Promise(r=>setTimeout(r,9000));
// scroll so the sphere sits mid-viewport, like the screenshot
await p.evaluate(()=>window.scrollTo(0,0));
await new Promise(r=>setTimeout(r,2500));
await p.screenshot({path:'/tmp/page-toefl.png'});
const info=await p.evaluate(()=>{
  const env=document.querySelector('.cmc-sphere-environment');
  const panel=document.querySelector('.cmc-world-panel, .cmc-world-content');
  const img=document.querySelector('img[src*="card-toefl-ibt"]');
  const r=e=>e?(({x,y,width,height})=>[Math.round(x),Math.round(y),Math.round(width),Math.round(height)])(e.getBoundingClientRect()):null;
  const cs=e=>e?{z:getComputedStyle(e).zIndex,pos:getComputedStyle(e).position,op:getComputedStyle(e).opacity}:null;
  return {route:document.querySelector('.cmc-app').dataset.route,
    env:r(env), envCss:cs(env),
    panel:r(panel), panelCss:cs(panel),
    img:r(img), imgCss:cs(img),
    frame:r(document.querySelector('.cmc-sphere-frame'))};
});
console.log(JSON.stringify(info,null,1));
await b.close();
