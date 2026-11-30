import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const args=[...chromium.args,'--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
const b=await puppeteer.launch({args,executablePath:await chromium.executablePath(),headless:'shell',ignoreDefaultArgs:['--disable-gpu']});
const p=await b.newPage();
await p.setViewport({width:1920,height:995,deviceScaleFactor:1});
for (const r of ['toefl-ibt-mock','lms-workspace','daily-assessment','kid-grades']) {
  await p.goto(`http://127.0.0.1:5173/#${r}`,{waitUntil:'networkidle2',timeout:150000});
  await new Promise(x=>setTimeout(x,6500));
  const bad=await p.evaluate(()=>[...document.querySelectorAll('main img')].filter(i=>{
    const c=i.className||''; return String(c).includes('absolute')&&String(c).includes('inset-0');
  }).length);
  await p.screenshot({path:`/tmp/after-${r}.png`});
  console.log(r,'full-bleed imgs left:',bad);
}
await b.close();
