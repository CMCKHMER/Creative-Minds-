// Optional browser audit. Install playwright-core and @sparticuz/chromium outside the repository; see docs/living-brain-verification.md.
const { chromium } = require('playwright-core'); const chrome = require('@sparticuz/chromium');
const base = process.env.CMC_AUDIT_BASE || 'http://127.0.0.1:5173';
const check=(ok,message)=>{if(!ok)throw Error(message)};
(async()=>{
 const browser=await chromium.launch({executablePath:await chrome.executablePath(),args:chrome.args.filter(a=>a!=='--single-process'&&a!=='--in-process-gpu').concat(['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']),headless:true});
 for(const [width,height,reducedMotion] of [[1280,800,'no-preference'],[390,844,'reduce']]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});await page.waitForTimeout(2000);
  const frame=await (await page.locator('iframe[src*="hologram-navigation"]').elementHandle()).contentFrame(); await frame.waitForFunction(()=>!!window.CMCCoreDialogue,{timeout:30000});
  await page.evaluate(()=>{window.auditRequests=[];window.addEventListener('message',e=>{if(e.data?.type==='cmc-core-decision-request')window.auditRequests.push(e.data)})});
  const send=async (route,title)=>page.evaluate(({route,title})=>document.querySelector('iframe[src*="hologram-navigation"]').contentWindow.postMessage({type:'cmc-core-destination',route,title},location.origin),{route,title});
  await send('games','Learning games');await frame.locator('#core-dialogue-recommendation').waitFor({state:'visible',timeout:20000});
  await page.evaluate(()=>window.CMCUniverseInteractions.publish({type:'lesson_completed',target:'game:affix-architect',source:'lesson'}));
  await frame.waitForFunction(()=>document.querySelector('#core-dialogue-recommendation')?.textContent?.includes('recently completed'),{timeout:15000});
  await frame.locator('#core-dialogue-tip').click();check((await frame.locator('#core-dialogue-suggestion').innerText()).includes('Affix Architect'),'missing evidence');
  await send('brain-lounge','Games Planet');await frame.waitForFunction(()=>document.querySelector('#galaxy-route-name')?.textContent==='Games Planet');
  await send('toefl-junior-assessments','TOEFL World');await frame.waitForFunction(()=>document.querySelector('#galaxy-route-name')?.textContent==='TOEFL World');
  await page.waitForTimeout(1200);
  const req=await page.evaluate(()=>window.auditRequests);check(req.length >= 3 && req.length <= 8, 'unexpected repeated decision requests: '+req.length); const old=req.find(x=>x.route==='games');check(old,'no old request');
  await page.evaluate((old)=>document.querySelector('iframe[src*="hologram-navigation"]').contentWindow.postMessage({type:'cmc-core-decision',route:old.route,requestId:old.requestId,reason:'preferred-practice',confidence:'HIGH',recommended:true,why:'STALE'},location.origin),old);
  await page.waitForTimeout(400);check((await page.evaluate(()=>window.auditRequests.length)) <= 8,'decision refresh loop');check((await frame.locator('#galaxy-route-name').innerText())==='TOEFL World','wrong route');check(!(await frame.locator('#core-dialogue-suggestion').textContent()).includes('STALE'),'stale response displayed');
  await send('lms-workspace','Teacher Studio');await frame.waitForFunction(()=>document.querySelector('#galaxy-route-name')?.textContent==='Teacher Studio');check((await frame.locator('#galaxy-launch-label').innerText())==='View access','locked destination exposed');
  await frame.locator('#core-dialogue-close').focus();await page.keyboard.press('Enter');check(await frame.locator('#galaxy-route-controls').isHidden(),'keyboard close failed');
  check(!errors.length,'page errors '+errors);console.log(width,'PASS: evidence, rapid selection, stale response, access, keyboard', 'bridge requests',req.length);
  await page.close();
 }
 const page=await browser.newPage({viewport:{width:1280,height:800}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/cmc-core-dialogue.js',r=>r.abort());
 await page.goto(`${base}/hologram-navigation.html`,{waitUntil:'domcontentloaded'});await page.locator('#galaxy-toggle').click({timeout:30000});
 await page.locator('.galaxy-rings [data-ring="mid"]').click();
 const signal=page.locator('.cmc-galaxy-signal[data-signal="fracture"]'); await signal.waitFor({state:'visible',timeout:30000});
 for (const stage of ['DETECTED','ANALYZING','PARTIALLY_DECODED','COORDINATES_FOUND']) { check((await signal.getAttribute('data-state'))===stage,'unexpected signal stage'); await signal.click(); }
 check(await page.evaluate(()=>JSON.parse(localStorage.getItem('cmc-galaxy-survey-v1')).signals.includes('gep-isec')),'signal not charted');
 await page.reload({waitUntil:'domcontentloaded'}); await page.locator('#galaxy-toggle').click({timeout:30000});await page.locator('.galaxy-rings [data-ring="mid"]').click();
 await page.locator('.cmc-galaxy-link[data-world="gep-isec"]').waitFor({state:'visible',timeout:30000});
 await page.locator('.galaxy-rings [data-ring="outer"]').click();
 const link=page.locator('.cmc-galaxy-link[data-world="brain-lounge"]');await link.waitFor({state:'visible',timeout:30000});await link.focus();await page.keyboard.press('Enter');
 check((await page.locator('#galaxy-launch-label').innerText())==='Enter Games Planet','fallback open label');await page.locator('#galaxy-launch').click();await page.waitForURL('**/#brain-lounge',{timeout:20000});check(!errors.length,'fallback page errors '+errors);console.log('PASS: voice file unavailable, keyboard route navigation');await page.close();
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
