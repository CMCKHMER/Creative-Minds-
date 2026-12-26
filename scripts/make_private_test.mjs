#!/usr/bin/env node
// make_private_test.mjs — generate a PRIVATE (answer-free, teacher-scored)
// variant of a bi-weekly test page.
//
//   node scripts/make_private_test.mjs diagnostic
//
// Inputs : public/biweek-planner/tests/<slug>.html   (practice page)
//          The practice pages are SEALED (scripts/seal_tests.mjs): their
//          answers are encrypted, so this tool needs the answer-seal private
//          key file to read them:
//            CMC_SEAL_KEY=/path/to/answer-seal.private.json \
//              node scripts/make_private_test.mjs diagnostic
// Outputs:
//   1. public/biweek-planner/tests/private/<slug>.html
//      - teacher-gate REMOVED (students must reach this page)
//      - legacy flows use an answer-free CMC_PRIVATE_TEST payload; the three
//        Firestore Week 5 flows instead emit a metadata-only shell
//      - the practice engine is replaced by the private submission runtime
//      - noindex meta, retitled
//   2. ../private-test-keys/<testId>.key.json and, for Firestore Week 5,
//      <testId>.questions.json (sibling of the repo checkout; override with
//      CMC_KEYS_DIR). The answer key and Firestore question payload are never
//      written inside the public repo.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); // repo root
const TESTS_DIR = path.join(ROOT, 'public/biweek-planner/tests');
const PRIVATE_DIR = path.join(TESTS_DIR, 'private');
// The key must never land inside this (public) repo — default to a sibling
// directory of the checkout, overridable for CI or custom setups.
const KEYS_DIR = process.env.CMC_KEYS_DIR || path.resolve(ROOT, '..', 'private-test-keys');

const slug = process.argv[2];
// These three drills use Firestore-delivered, answer-free payloads. Their
// generated HTML must be a metadata-only shell; the question/key JSON files
// stay outside the public repository. Older private-page flows are unchanged.
const FIRESTORE_PRIVATE_SLUGS = new Set([
  'week5-phrasal-verbs',
  '11a-w5-reduced-clauses',
  '11c-w5-adjective-clauses',
]);
const metadataOnly = FIRESTORE_PRIVATE_SLUGS.has(slug);
if (!slug) {
  console.error('Usage: node make_private_test.mjs <slug>   (e.g. diagnostic)');
  process.exit(1);
}
const srcPath = path.join(TESTS_DIR, slug + '.html');
const html = fs.readFileSync(srcPath, 'utf8');
// Rhetorical-bank hooks live in the shared engine (replaced wholesale), so
// only the per-page DATA block decides support.
if (/window\.RHETORICAL|RHETORICAL_[AB]\s*=/.test(dataBlockGuess(html))) {
  console.error(`${slug}: rhetorical-bank pages are not supported yet — convert manually`);
  process.exit(1);
}
function dataBlockGuess(text) {
  const m = text.match(/<script>([\s\S]*?)<\/script>/g) || [];
  for (const block of m) if (block.includes('window.TEST_CONFIG')) return block;
  return text;
}

// ── 1. Locate the two script blocks ─────────────────────────────────
const scriptRe = /<script>([\s\S]*?)<\/script>/g;
let dataBlock = null; // defines window.TEST_CONFIG / window.TEST_BANKS
let engineBlock = null; // starts with the CMC-TEMPLATE-V2 comment
for (const m of html.matchAll(scriptRe)) {
  const body = m[1];
  if (body.includes('CMC-TEMPLATE-V2')) engineBlock = m;
  else if (body.includes('window.TEST_CONFIG')) dataBlock = m;
}
if (!dataBlock || !engineBlock) {
  console.error(`${slug}: could not locate TEST_CONFIG block or template engine block`);
  process.exit(1);
}

// ── 2. Evaluate the data block in a sandbox to read config + banks ──
const sandbox = { window: {}, console };
vm.createContext(sandbox);
try {
  vm.runInContext(dataBlock[1], sandbox, { filename: `${slug}-data.js` });
} catch (err) {
  console.error(`${slug}: data block failed to evaluate: ${err.message}`);
  process.exit(1);
}
const config = sandbox.window.TEST_CONFIG;
const banks = sandbox.window.TEST_BANKS;
if (!config || !banks) {
  console.error(`${slug}: TEST_CONFIG / TEST_BANKS missing after evaluation`);
  process.exit(1);
}

// ── 2b. Sealed page: the answers in the page are placeholders. Open the
//        seal with the private key and put the real answers back (in memory
//        only) so the key file written below is correct. ─────────────────
if (sandbox.window.CMC_SEAL) {
  const keyFile = process.env.CMC_SEAL_KEY;
  if (!keyFile) {
    console.error(`${slug}: this page is sealed (its answers are encrypted).`);
    console.error('  Set CMC_SEAL_KEY to the answer-seal private key file and run again:');
    console.error(`    CMC_SEAL_KEY=/path/to/answer-seal.private.json node scripts/make_private_test.mjs ${slug}`);
    process.exit(1);
  }
  let opened;
  try {
    opened = JSON.parse(execFileSync(process.execPath,
      [path.join(ROOT, 'scripts/seal_tests.mjs'), '--open', slug, keyFile], { encoding: 'utf8' }));
  } catch (err) {
    console.error(`${slug}: could not open the seal with ${keyFile}: ${String(err.stderr || err.message).trim()}`);
    process.exit(1);
  }
  for (const [tid, answers] of Object.entries(opened.banks || {})) {
    if (!banks[tid] || banks[tid].length !== answers.length) {
      console.error(`${slug}: sealed key does not match bank ${tid}`);
      process.exit(1);
    }
    answers.forEach((answer, i) => { banks[tid][i][2] = answer; });
  }
}

// ── 3. Build the answer-free question payload + the key ─────────────
const testId = 'biweek-' + slug;
const groups = (config.groups || []).map((g) => ({ id: g.id, title: g.title, focus: g.focus || '', dirs: g.dirs || '', ...(g.passage ? { passage: g.passage } : {}) }));
const groupIds = new Set(groups.map((g) => g.id));
// The practice template only renders banks whose key matches a config.groups
// id (`if(!target)return`) — silently skipping the rest. Mirror that exactly
// so question numbering and content match the practice page 1:1.
const skippedBanks = Object.keys(banks).filter((tid) => !groupIds.has(tid));
if (skippedBanks.length) {
  console.log(`  note: skipping ${skippedBanks.length} bank(s) with no matching group (same as practice template): ${skippedBanks.join(', ')}`);
}
const questions = [];
const keyQuestions = [];
let qnum = 0;
for (const [gid, rows] of Object.entries(banks)) {
  if (!groupIds.has(gid)) continue; // same skip rule as the practice template
  for (const row of rows) {
    qnum += 1;
    const answer = row[2];
    const written = row[3] === 'text';
    questions.push({ gid, qnum, prompt: row[0], choices: row[1], ...(written ? { type: 'text' } : {}) });
    keyQuestions.push({
      gid,
      qnum,
      answer: written ? String(answer) : (Array.isArray(answer) ? answer.map(String).sort().join('|') : String(answer)),
      ...(written ? { type: 'text' } : {}),
    });
  }
}

const payload = {
  testId,
  meta: {
    title: config.title,
    kicker: config.kicker,
    icon: config.icon,
    color: config.color,
    instructions: config.instructions,
    transcript: config.transcript || '',
    audio: config.audio ? (/^(?:[a-z][a-z0-9+.-]*:|\/|#|\.\.\/)/i.test(config.audio) ? config.audio : '../' + config.audio.replace(/^\.\//, '')) : '',
    fields: config.fields || [],
  },
  groups,
  questions,
};

const key = {
  testId,
  title: config.title,
  source: `biweek-planner/tests/${slug}.html`,
  groups: groups.map((g) => ({ id: g.id, title: g.title })),
  questions: keyQuestions,
  generatedAt: new Date().toISOString(),
};

// ── 4. The private engine (no template literals, no answers) ────────
const ENGINE = `<script>
/* CMC-PRIVATE-TEST-V1 — student runtime for teacher-assigned bi-weekly tests.
 * Answers are collected and submitted raw to Firestore (test_submissions);
 * nothing is graded, revealed, or displayed here. Scores exist only on the
 * teacher's dashboard. One attempt per student is enforced by the database
 * (submission doc id = assignmentId__studentUid, create-only). */
(function(){
'use strict';
var T=window.CMC_PRIVATE_TEST;
var $=function(s){return document.querySelector(s)};
var ls=function(k){try{return localStorage.getItem(k)}catch(e){return null}};
var FB_API_KEY=window.CMC_FB_API_KEY||'AIzaSyDNUq0ru99XKh08D887Xk63h36MPOlXWwc';
var PROJECT='creative-minds-cambodia';
var BASE='https://firestore.googleapis.com/v1/projects/'+PROJECT+'/databases/(default)/documents';
var token=ls('cmc-student-token'),uid=ls('cmc-student-uid'),sname=ls('cmc-student-name'),classId=ls('cmc-student-classId');
var tokenExp=Number(ls('cmc-student-token-expires')||'0');
var assignmentId=(new URLSearchParams(location.search).get('assignment')||'').replace(/[^A-Za-z0-9_-]/g,'');
var startedAt=null,integrity={fsExits:0,blurs:0},fsActive=false,submitted=false;

function refresh(cb){
  var rt=ls('cmc-student-refresh-token');
  if(!rt){cb(null);return}
  fetch('https://securetoken.googleapis.com/v1/token?key='+FB_API_KEY,{
    method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
    body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(rt)
  }).then(function(r){return r.ok?r.json():null}).then(function(d){
    if(!d||!d.id_token){cb(null);return}
    try{localStorage.setItem('cmc-student-token',d.id_token);
      localStorage.setItem('cmc-student-token-expires',String(Date.now()+(Number(d.expires_in)||3600)*1000-60000));
      if(d.refresh_token)localStorage.setItem('cmc-student-refresh-token',d.refresh_token);}catch(e){}
    cb(d.id_token);
  }).catch(function(){cb(null)});
}
function ensureToken(cb){ if(tokenExp&&tokenExp<=Date.now()){refresh(function(t){if(t)token=t;cb(token)})} else cb(token); }
function rest(path,opts,cb){
  ensureToken(function(tok){
    if(!tok){cb({status:0,error:'Not signed in'});return}
    fetch(BASE+path,Object.assign({},opts,{headers:Object.assign({'Content-Type':'application/json'},opts&&opts.noAuth?{}:{Authorization:'Bearer '+tok})}))
      .then(function(r){ r.json().then(function(b){cb({status:r.status,body:b,ok:r.ok})},function(){cb({status:r.status,ok:r.ok,body:{}})}) })
      .catch(function(){cb({status:0,error:'Network unreachable'})});
  });
}
function fsFields(v){ if(!v) return {}; if(v.fields) return v.fields; return v; }
function dec(f){ if(!f)return ''; if('stringValue' in f)return f.stringValue; if('integerValue' in f)return Number(f.integerValue); if('timestampValue' in f)return f.timestampValue; if('booleanValue' in f)return f.booleanValue; return ''; }
function field(f){ return fsFields(f) }

function gate(htmlMsg){ $('#test-header').innerHTML='<div class="glass rounded-lg p-5 text-center" style="border-left:3px solid #f87171">'+htmlMsg+'</div>'; $('#qmap').style.display='none'; }
function info(htmlMsg){ $('#test-header').innerHTML='<div class="glass rounded-lg p-5 text-center" style="border-left:3px solid #38bdf8">'+htmlMsg+'</div>'; }
function authed(){ return !!(token&&uid&&sname); }

// ── Header render (same look as the practice pages) ────────────────
function renderHeader(){
  var c=T.meta;
  $('#test-header').innerHTML=
    '<div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass text-xs font-semibold mb-4" style="color:'+c.color+'"><i class="fas '+c.icon+' text-xs"></i> '+c.kicker+'</div>'+
    '<h1 class="font-display text-3xl sm:text-4xl font-extrabold text-white mb-3">'+c.title+'</h1>'+
    '<div class="glass rounded-lg p-3 mb-4 text-xs font-semibold" style="border-left:3px solid #a78bfa;color:#c4b5fd"><i class="fas fa-lock text-xs"></i> Private test &mdash; your answers go straight to your teacher. No score or correct answers are shown here.</div>'+
    '<p class="text-sm text-slate-400 max-w-2xl leading-relaxed mb-4">'+c.instructions+'</p>'+
    (c.audio?'<div class="glass rounded-lg p-4 mb-4"><h4 class="text-xs font-bold text-cyan-300 mb-2">Audio Passage</h4><audio controls style="width:100%"><source src="'+c.audio+'" type="audio/mpeg">Your browser does not support audio.</audio></div>':'')+
    (c.transcript?'<div class="glass rounded-lg p-4 mb-4 border-l-2" style="border-left-color:#5eead4"><h4 class="text-xs font-bold text-teal-300 mb-1">Transcript</h4><p class="text-xs text-slate-300 whitespace-pre-line leading-relaxed">'+c.transcript+'</p></div>':'');
}

// ── Questions ───────────────────────────────────────────────────────
function responseValue(card){
  var written=card.querySelector('textarea.written-response');
  if(written)return written.value.trim()?written.value:'';
  return Array.prototype.slice.call(card.querySelectorAll('input:checked')).map(function(i){return i.value}).sort().join('|');
}
var cards=[];
function renderQuestions(){
  var form=$('#test-form');
  var fieldsHtml='<div class="grid gap-2 rounded-lg glass p-3 sm:grid-cols-2">'+
    '<div><label class="text-xs text-slate-400 mb-1 block font-semibold">Student Name</label><input id="t-name" value="'+(sname||'')+'" readonly class="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white text-sm opacity-80"></div>'+
    '<div><label class="text-xs text-slate-400 mb-1 block font-semibold">Class</label><input id="t-class" value="'+(assignment.className||assignment.classId)+'" readonly class="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white text-sm opacity-80"></div>'+
    '</div>';
  var timerHtml='<div class="sticky-timer-bar"><span class="text-xs font-semibold" style="color:var(--muted)">Time:</span>'+
    '<span class="timer-face rounded-lg px-3 py-1.5 font-bold text-white text-sm" style="background:rgba(15,23,42,.85);border:1px solid rgba(56,189,248,.2)" role="timer">--:--</span>'+
    '<div class="min-w-[100px] flex-1 ml-3"><p class="progress-text font-bold text-xs text-slate-300" aria-live="polite">0 answered</p><div class="mt-1 h-1.5 overflow-hidden rounded-full bg-white/8"><div class="progress-bar h-full rounded-full transition-all" style="width:0%;background:linear-gradient(90deg,#38bdf8,#8b5cf6)"></div></div></div></div>';
function renderSectionPassages(groups){
  groups.forEach(function(g){
    if(!g.passage)return;
    var target=document.getElementById(g.id);
    if(!target)return;
    var passage=document.createElement('div');
    passage.className='glass rounded-lg p-4 mb-4 border-l-2';
    passage.style.borderLeftColor='#fbbf24';
    var heading=document.createElement('h4');
    heading.className='text-xs font-bold text-amber-300 mb-2';
    heading.textContent='Reading Passage';
    var text=document.createElement('p');
    text.className='text-xs text-slate-300 whitespace-pre-line leading-relaxed';
    text.textContent=g.passage;
    passage.appendChild(heading);
    passage.appendChild(text);
    target.parentNode.insertBefore(passage,target);
  });
}

  var groupsHtml=T.groups.map(function(g){
    return '<div class="mt-4"><h3 class="font-display text-sm font-bold text-white mb-1">'+g.title+'</h3>'+
      (g.focus?'<p class="text-xs text-slate-500 mb-2">'+g.focus+'</p>':'')+
      (g.dirs?'<p class="text-xs text-slate-500 mb-2">'+g.dirs+'</p>':'')+
      '<div id="'+g.id+'" class="grid gap-2 lg:grid-cols-2"></div></div>';
  }).join('');
  form.innerHTML=fieldsHtml+timerHtml+groupsHtml+
    '<div class="mt-4 flex flex-wrap items-center gap-2 border-t border-white/8 pt-3">'+
    '<button class="btn-primary btn" type="submit" id="submit-btn"><i class="fas fa-paper-plane text-xs"></i> Submit for grading</button>'+
    '<p id="t-result" class="hidden w-full rounded-lg p-3 text-sm" role="status" aria-live="polite"></p></div>';

  renderSectionPassages(T.groups);

  T.groups.forEach(function(g){
    var target=document.getElementById(g.id);
    T.questions.filter(function(q){return q.gid===g.id}).forEach(function(q){
      var card=document.createElement('div');
      card.className='question-card';
      card.dataset.qnum=String(q.qnum);
      var written=q.type==='text';
      var opts=written?'<textarea class="written-response" name="'+q.gid+'-q'+q.qnum+'" rows="3" placeholder="Write the complete rewritten sentence" style="width:100%;padding:10px 12px;border:1px solid var(--border);border-radius:8px;background:var(--card);color:var(--text);font:inherit;line-height:1.5;resize:vertical"></textarea>':q.choices.map(function(choice,i){
        return '<label class="option"><input type="radio" name="'+q.gid+'-q'+q.qnum+'" value="'+i+'"><span class="option-letter text-xs">'+String.fromCharCode(65+i)+'.</span><span class="text-xs text-slate-300">'+choice+'</span></label>';
      }).join('');
      card.innerHTML='<button class="flag-btn" type="button" title="Flag for review"><i class="far fa-flag"></i></button>'+
        '<p class="font-semibold text-sm text-slate-200 mb-2 pr-7">'+q.qnum+'. '+q.prompt+'</p><div class="grid gap-1.5">'+opts+'</div>';
      target.appendChild(card);
      cards.push(card);
      var fb=card.querySelector('.flag-btn');
      fb.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();card.classList.toggle('flagged');fb.innerHTML=card.classList.contains('flagged')?'<i class="fas fa-flag" style="color:#fbbf24"></i>':'<i class="far fa-flag"></i>';updateQMap();});
    });
  });

  var qmap=$('#qmap');
  qmap.innerHTML='';
  cards.forEach(function(card,i){
    var item=document.createElement('button');
    item.type='button';item.className='qmap-item';item.textContent=String(i+1);
    item.title='Go to question '+(i+1);
    item.addEventListener('click',function(){card.scrollIntoView({behavior:'smooth',block:'center'})});
    qmap.appendChild(item);
  });
  function updateQMap(){
    var items=qmap.querySelectorAll('.qmap-item');
    cards.forEach(function(card,i){
      if(!items[i])return;
      items[i].className='qmap-item'+(responseValue(card)?' answered':'')+(card.classList.contains('flagged')?' flagged':'');
    });
  }
  window.__updateQMap=updateQMap;

  var progressEl=document.querySelector('.progress-text'),bar=document.querySelector('.progress-bar');
  function updateProgress(){
    var ans=cards.filter(function(c){return !!responseValue(c)}).length;
    progressEl.textContent=ans+' of '+cards.length+' answered';
    bar.style.width=Math.round(ans/cards.length*100)+'%';
    updateQMap();
  }
  $('#test-form').addEventListener('change',updateProgress);
  $('#test-form').addEventListener('input',updateProgress);
  updateProgress();
}

// ── Timer (auto-start, locked to the assignment duration) ──────────
var remaining=0,timerInterval=null;
function startTimer(minutes){
  remaining=Math.max(1,minutes|0)*60;
  var face=document.querySelector('.timer-face');
  function render(){
    var m=Math.floor(remaining/60),s=remaining%60;
    face.textContent=(m<10?'0':'')+m+':'+(s<10?'0':'')+s;
    face.classList.remove('warning','danger');
    if(remaining>0&&remaining<=120)face.classList.add('warning');
    if(remaining>0&&remaining<=30)face.classList.add('danger');
    if(remaining===0){face.textContent='TIME UP';trySubmit(true);}
  }
  render();
  timerInterval=setInterval(function(){remaining=Math.max(0,remaining-1);render()},1000);
}

// ── Integrity counters ─────────────────────────────────────────────
// ── Integrity counters + fullscreen lock ──
// From Start until a confirmed submit: leaving fullscreen shows a blocking
// overlay that only clears when fullscreen is re-entered (the resume tap is
// the user gesture fullscreen needs); blur / tab-switch events are counted
// (debounced so one switch = one count) and warned about on the spot.
var _lastIntegrityNote=0;
function noteIntegrity(kind){
  if(!startedAt||submitted)return;
  var n=Date.now();
  if(n-_lastIntegrityNote<1000)return;
  _lastIntegrityNote=n;
  if(kind==='fs')integrity.fsExits+=1; else integrity.blurs+=1;
  try{ if(window.CMC&&CMC.toast)CMC.toast(kind==='fs'?'Leaving fullscreen is recorded and shown to your teacher.':'Leaving this window is recorded and shown to your teacher.'); }catch(e){}
}
var fsLockEl=null;
function ensureFsLock(){
  if(fsLockEl)return fsLockEl;
  fsLockEl=document.createElement('div');
  fsLockEl.id='cmc-fs-lock';
  fsLockEl.style.cssText='position:fixed;inset:0;z-index:99999;display:none;align-items:center;justify-content:center;background:rgba(2,6,23,.92);text-align:center;padding:24px;cursor:pointer';
  fsLockEl.innerHTML='<p style="color:#f87171;font-weight:700;font-size:20px;margin:0 0 10px">Fullscreen is required during this test</p>'
    +'<p style="color:#e2e8f0;font-size:15px;margin:0 0 18px">Leaving fullscreen is recorded and shown to your teacher.<br>Tap below to return to fullscreen and continue.</p>'
    +'<button type="button" style="background:#0284c7;color:#fff;border:0;border-radius:999px;padding:10px 22px;font-weight:700;font-size:15px;cursor:pointer">Return to fullscreen</button>';
  fsLockEl.addEventListener('click',function(){
    try{if(window.CMC&&CMC.fs&&CMC.fs.supported())CMC.fs.enter();}catch(e){}
  });
  document.body.appendChild(fsLockEl);
  return fsLockEl;
}
document.addEventListener('fullscreenchange',function(){
  var now=!!document.fullscreenElement;
  if(fsActive&&!now){
    noteIntegrity('fs');
    if(startedAt&&!submitted)ensureFsLock().style.display='flex';
  }
  fsActive=now;
  if(now&&fsLockEl)fsLockEl.style.display='none';
});
window.addEventListener('blur',function(){ noteIntegrity('blur'); });
document.addEventListener('visibilitychange',function(){ if(document.hidden)noteIntegrity('blur'); });
window.addEventListener('beforeunload',function(e){ if(startedAt&&!submitted){ e.preventDefault(); e.returnValue=''; } });
document.addEventListener('contextmenu',function(e){ if(startedAt&&!submitted)e.preventDefault(); });

// ── Submit ─────────────────────────────────────────────────────────
function collectAnswers(){
  var out={};
  T.questions.forEach(function(q){
    var card=cards[q.qnum-1];
    var value=card?responseValue(card):'';
    if(value)out['q'+q.qnum]=value;
  });
  return out;
}
function lockForm(){
  cards.forEach(function(c){c.querySelectorAll('input,textarea').forEach(function(i){i.disabled=true})});
  var b=$('#submit-btn');if(b){b.disabled=true;b.innerHTML='<i class="fas fa-check text-xs"></i> Submitted';}
  if(timerInterval){clearInterval(timerInterval);timerInterval=null;}
  try{if(window.CMC&&CMC.fs&&CMC.fs.isActive())CMC.fs.exit();}catch(e){}
  if(fsLockEl)fsLockEl.style.display='none';
}
// Best-effort: mirror the completion into the PUBLIC drill_attempts feed so
// the homepage ticker, dashboard totals and community panel reflect assigned
// tests too. Score fields stay 0 — grading happens on the teacher's dashboard,
// and the ticker shows assignment rows as "pending" instead of a 0% score.
// Never blocks or fails the submission: any error here is swallowed.
function logAssignmentAttempt(){
  try{
    var dur=(startedAt?Math.round((Date.now()-startedAt)/1000):null);
    var body={fields:{
      drillSlug:{stringValue:'assignment-'+T.testId},
      drillTitle:{stringValue:(assignment&&assignment.title?assignment.title:T.meta.title)},
      drillSource:{stringValue:'assignment'},
      studentName:{stringValue:sname},
      studentUid:{stringValue:uid},
      classId:(assignment&&assignment.classId)?{stringValue:assignment.classId}:{nullValue:null},
      scorePct:{integerValue:'0'},
      correctCount:{integerValue:'0'},
      totalCount:{integerValue:String(T.questions.length)},
      durationSeconds:dur!=null?{integerValue:String(dur)}:{nullValue:null},
      submittedAt:{timestampValue:new Date().toISOString()}
    }};
    rest('/drill_attempts',{method:'POST',body:JSON.stringify(body)},function(){});
  }catch(e){}
}
function trySubmit(auto){
  if(submitted)return;
  var result=$('#t-result');
  var answered=Object.keys(collectAnswers()).length;
  if(!auto&&answered===0){result.textContent='Answer at least one question before submitting.';result.classList.remove('hidden');result.style.background='rgba(248,113,113,.1)';result.style.color='#f87171';return}
  if(!auto){
    submitted=true; // pause integrity counting while the confirm dialog is up
    var ok=window.confirm('Submit '+answered+' of '+cards.length+' answers?\\n\\nYou have ONE attempt. Your answers go to your teacher — no score or correct answers are shown back.');
    if(!ok){submitted=false;return;}
  }
  submitted=true;
  var answers=collectAnswers();
  var payload={fields:{
    assignmentId:{stringValue:assignmentId},
    testId:{stringValue:T.testId},
    classId:{stringValue:assignment.classId},
    // Owner stamp: the rules verify this equals the assignment's teacherUid,
    // so ONLY the assigning teacher can ever list/read this submission.
    teacherUid:{stringValue:(assignment&&assignment.teacherUid)||''},
    studentUid:{stringValue:uid},
    studentName:{stringValue:sname},
    teacherUid:{stringValue:assignment.teacherUid},
    status:{stringValue:'submitted'},
    answers:(function(){var f={};Object.keys(answers).forEach(function(k){f[k]={stringValue:answers[k]}});return {mapValue:{fields:f}}})(),
    integrity:(function(){var f={};Object.keys(integrity).forEach(function(k){f[k]={integerValue:String(integrity[k])}});return {mapValue:{fields:f}}})(),
    startedAt:{timestampValue:new Date(startedAt||Date.now()).toISOString()},
    submittedAt:{timestampValue:new Date().toISOString()}
  }};
  var docId=assignmentId+'__'+uid;
  rest('/test_submissions?documentId='+encodeURIComponent(docId),{method:'POST',body:JSON.stringify(payload)},function(res){
    var result=$('#t-result');
    if(res.status===200||res.status===201){
      logAssignmentAttempt();
      lockForm();
      result.innerHTML='<i class="fas fa-check-circle"></i> Submitted &mdash; thank you, '+sname.replace(/</g,'&lt;')+'. Your teacher will review your results. You can close this page.';
      result.classList.remove('hidden');
      result.style.background='rgba(16,185,129,.12)';result.style.color='#6ee7b7';
      result.scrollIntoView({behavior:'smooth',block:'center'});
    } else if(res.status===409){
      submitted=true;lockForm();
      result.innerHTML='<i class="fas fa-info-circle"></i> This test was already submitted for your account. Nothing further to do.';
      result.classList.remove('hidden');result.style.background='rgba(56,189,248,.1)';result.style.color='#7dd3fc';
    } else {
      submitted=false;
      var msg=res.status===403?'The submission was rejected (permissions or the assignment window). Ask your teacher to check the assignment window.'
        :res.status===0?'Network unreachable — press Submit again once you are back online.'
        :'Submission failed (HTTP '+res.status+'). Try again, or ask your teacher for help.';
      result.textContent=msg;
      result.classList.remove('hidden');result.style.background='rgba(248,113,113,.1)';result.style.color='#f87171';
    }
  });
}

// ── Boot: gates in order, then render ──────────────────────────────
var assignment=null;
function boot(){
  if(!T){gate('Private test payload missing.');return}
  var PREVIEW=false;
  try{PREVIEW=(localStorage.getItem('cmc-student-role')==='teacher');}catch(_pe){}
  if(!assignmentId&&PREVIEW){
      assignment={classId:'',testId:(T&&T.testId)||'',title:'',className:'(teacher preview)',opensAt:new Date(0).toISOString(),closesAt:new Date(0).toISOString(),durationMinutes:0};
      renderHeader();
      renderQuestions();
      var _ph=document.getElementById('test-header');
      if(_ph)_ph.insertAdjacentHTML('afterbegin','<div class="glass rounded-lg p-3 mb-4 text-xs font-semibold" style="border-left:3px solid #fbbf24;color:#fcd34d"><i class="fas fa-chalkboard-teacher text-xs"></i> <b>Teacher preview</b> &mdash; students reach this test only after signing in with their student account and opening the assignment link you shared. Submitting is disabled in preview.</div>');
      var _pf=document.getElementById('test-form');
      if(_pf)_pf.addEventListener('submit',function(e){e.preventDefault();if(_ph)_ph.insertAdjacentHTML('afterbegin','<div class="glass rounded-lg p-3 mb-4 text-xs font-semibold" style="border-left:3px solid #fbbf24;color:#fcd34d"><i class="fas fa-ban text-xs"></i> Preview only &mdash; submission is disabled. Students submit through their own assignment link.</div>');});
      return;
    return;
  }
  if(!authed()){
    gate('<h3 class="font-display text-lg font-bold text-white mb-2">Sign in first</h3><p class="text-sm text-slate-300 mb-3">This is a private class test. Sign in with your student account on the CMC homepage, then open the test link your teacher shared again.</p><a class="btn-primary btn" href="../../../?auth=student"><i class="fas fa-sign-in-alt text-xs"></i> Sign in on the homepage</a>');
    try{var _h=document.getElementById('test-header');var _n=_h?_h.nextElementSibling:null;while(_n){_n.style.display='none';_n=_n.nextElementSibling;}}catch(_he){}
    return;
  }
  if(!assignmentId){
    gate('<h3 class="font-display text-lg font-bold text-white mb-2">Missing assignment code</h3><p class="text-sm text-slate-300">Open the exact link your teacher shared &mdash; it ends with <code>?assignment=...</code>.</p>');
    return;
  }
  info('<p class="text-sm text-slate-300"><i class="fas fa-spinner fa-spin"></i> Checking your assignment&hellip;</p>');
  rest('/test_assignments/'+encodeURIComponent(assignmentId),{method:'GET'},function(res){
    if(!res.ok||!res.body||!res.body.fields){
      // Self-diagnosing: show the exact code from the URL + the two usual
      // causes (truncated link when shared, or student not enrolled in the
      // class — the security rules reject reads for non-enrolled students,
      // which looks exactly like "not found").
      gate('<h3 class="font-display text-lg font-bold text-white mb-2">Assignment not found</h3><p class="text-sm text-slate-300">The assignment code in this link is: <code class="text-cyan-300">'+(assignmentId||'(missing)')+'</code></p><p class="text-sm text-slate-300 mt-2">Two usual causes: the link got cut off when it was shared, or you have not joined the class yet with its CMC-XXXXXX code on the homepage. Join the class, then reopen the exact link your teacher shared.</p>');
      return;
    }
    var f=fsFields(res.body);
    assignment={
      classId:dec(f.classId),testId:dec(f.testId),title:dec(f.title),teacherUid:dec(f.teacherUid),
      className:dec(f.className)||dec(f.classId),
      teacherUid:dec(f.teacherUid),
      opensAt:dec(f.opensAt),closesAt:dec(f.closesAt),
      durationMinutes:Number(dec(f.durationMinutes))||20
    };
    if(assignment.testId!==T.testId){
      // Self-diagnosing: name BOTH sides of the mismatch so the teacher can
      // see which assignment/link pair got crossed.
      gate('<h3 class="font-display text-lg font-bold text-white mb-2">Wrong test</h3><p class="text-sm text-slate-300">This page is the <b class="text-cyan-300">'+T.testId+'</b> test, but the assignment in your link is for <b class="text-amber-300">'+(assignment.testId||'(none)')+'</b>.</p><p class="text-sm text-slate-300 mt-2">Ask your teacher to open that assignment in the dashboard, then press Copy student link on ITS scoreboard — the link and the test page must match.</p>');
      return;
    }
    if(assignment.classId!==classId){
      // Self-diagnosing: show both class ids.
      gate('<h3 class="font-display text-lg font-bold text-white mb-2">Not your class</h3><p class="text-sm text-slate-300 mb-3">This test was assigned to <b class="text-cyan-300">'+String(assignment.className||assignment.classId).replace(/</g,'&lt;')+'</b>, but your account is joined to <b class="text-amber-300">'+String(classId||'(no class)').replace(/</g,'&lt;')+'</b>. Join the right class with its code on the homepage first, then reopen this link.</p><a class="btn-primary btn" href="../../../"><i class="fas fa-users text-xs"></i> Go to homepage</a>');
      return;
    }
    var now=Date.now();
    if(now<new Date(assignment.opensAt).getTime()){
      gate('<h3 class="font-display text-lg font-bold text-white mb-2">Not open yet</h3><p class="text-sm text-slate-300">This test opens at '+new Date(assignment.opensAt).toLocaleString()+'. Come back then.</p>');
      return;
    }
    if(now>new Date(assignment.closesAt).getTime()){
      gate('<h3 class="font-display text-lg font-bold text-white mb-2">Closed</h3><p class="text-sm text-slate-300">This test closed at '+new Date(assignment.closesAt).toLocaleString()+'. Ask your teacher if you think this is a mistake.</p>');
      return;
    }
    // Already submitted?
    rest('/test_submissions/'+encodeURIComponent(assignmentId+'__'+uid),{method:'GET'},function(sub){
      if(sub.ok){
        lockFormState('This test was already submitted for your account. Your teacher has your answers.');
        return;
      }
      renderHeader();
      renderQuestions();
      $('#review-modal').addEventListener('click',function(){},false);
      var reviewModal=document.getElementById('review-modal');
      var rvReview=document.getElementById('rv-review'),rvSubmit=document.getElementById('rv-submit');
      var rvAnswered=document.getElementById('rv-answered'),rvUnanswered=document.getElementById('rv-unanswered'),rvFlagged=document.getElementById('rv-flagged'),rvMsg=document.getElementById('rv-msg');
      $('#test-form').addEventListener('submit',function(e){
        e.preventDefault();
        var answered=cards.filter(function(c){return !!responseValue(c)}).length;
        var unansweredCount=cards.length-answered;
        var flaggedCount=cards.filter(function(c){return c.classList.contains('flagged')}).length;
        rvAnswered.textContent=answered;rvUnanswered.textContent=unansweredCount;rvFlagged.textContent=flaggedCount;
        if(unansweredCount>0){rvMsg.textContent=unansweredCount+' unanswered question'+(unansweredCount===1?'':'s')+' will be marked incorrect. You have ONE attempt.';rvMsg.style.color='#f87171';}
        else{rvMsg.textContent='All answered. Submitting is final — no score is shown back.';rvMsg.style.color='#34d399';}
        reviewModal.classList.add('open');
      });
      rvReview.addEventListener('click',function(){reviewModal.classList.remove('open');var fu=cards.find(function(c){return !responseValue(c)})||cards.find(function(c){return c.classList.contains('flagged')});if(fu)fu.scrollIntoView({behavior:'smooth',block:'center'});});
      rvSubmit.addEventListener('click',function(){reviewModal.classList.remove('open');trySubmit(false);});
      // ── Pre-test security gate ──
      // Nothing starts (timer, fullscreen) until the student presses Start:
      // fullscreen needs that user gesture (a programmatic request at page
      // load is silently rejected), and the one-attempt / timer / integrity
      // rules deserve a read first. Integrity (blur + fullscreen-exit
      // counters) only counts from startedAt, which is set on Start.
      var _startGate=document.createElement('div');
      _startGate.id='cmc-start-gate';
      _startGate.className='glass rounded-lg p-5 mb-4';
      _startGate.style.borderLeft='3px solid #fbbf24';
      _startGate.innerHTML='<h3 class="font-display text-lg font-bold text-white mb-2"><i class="fas fa-shield-halved" style="color:#fbbf24"></i> Before you start — please read</h3>'
        +'<ul class="text-sm text-slate-300 space-y-1.5 list-disc pl-5 mb-4">'
        +'<li>You have <b class="text-white">ONE attempt</b>. Submitting is final — your answers go straight to your teacher.</li>'
        +'<li>Time limit: <b class="text-white">'+assignment.durationMinutes+' minutes</b>. When time runs out, the test submits automatically.</li>'
        +'<li>Pressing Start turns on <b class="text-white">fullscreen</b>. Leaving fullscreen, or switching apps or tabs, is recorded and shown to your teacher.</li>'
        +'<li>No score or correct answers are shown after you submit.</li></ul>'
        +'<button type="button" id="cmc-start-btn" class="btn-primary btn"><i class="fas fa-play"></i> Start test</button>';
      var _hdr=document.getElementById('test-header');
      if(_hdr&&_hdr.parentNode){ if(_hdr.nextElementSibling)_hdr.parentNode.insertBefore(_startGate,_hdr.nextElementSibling); else _hdr.parentNode.appendChild(_startGate); }
      var _form=document.getElementById('test-form');
      var _qmap=document.getElementById('qmap');
      var _tbar=document.querySelector('.sticky-timer-bar');
      if(_form)_form.style.display='none';
      if(_qmap)_qmap.style.display='none';
      if(_tbar)_tbar.style.display='none';
      document.getElementById('cmc-start-btn').addEventListener('click',function(){
        if(startedAt)return;
        try{if(window.CMC&&CMC.fs&&CMC.fs.supported()&&!CMC.fs.isActive())CMC.fs.enter();}catch(e){}
        startedAt=Date.now();
        startTimer(assignment.durationMinutes);
        if(_form)_form.style.display='';
        if(_qmap)_qmap.style.display='';
        if(_tbar)_tbar.style.display='';
        _startGate.style.display='none';
        window.scrollTo(0,0);
      });
    });
  });
}
function lockFormState(msg){
  renderHeader();
  gate('<h3 class="font-display text-lg font-bold text-white mb-2"><i class="fas fa-check-circle" style="color:#34d399"></i> Already submitted</h3><p class="text-sm text-slate-300">'+msg+'</p>');
}
boot();
})();
</script>`;

// ── 5. Compose the private page ─────────────────────────────────────
let out = html;
// Teacher gate OFF for the student-facing variant.
out = out.replace(/^\s*<script src="\.\.\/teacher-gate\.js"><\/script>\s*\n?/m, '');
// The legacy assignment page has its own gate; do not load the invite runtime.
out = out.replace(/^\s*<script src="\.\.\/student-invite\.js(?:\?v=\d+)?"><\/script>\s*\n?/m, '');
// The private page has its own raw-submission engine and must not load the
// sealed practice-page runtime.
out = out.replace(/^\s*<script src="\.\.\/answer-seal\.js(?:\?v=\d+)?"><\/script>\s*\n?/m, '');
if (metadataOnly) {
  // Firestore Week 5 drills never embed questions in HTML. The shell carries
  // only routing/count metadata; questions and answers are written separately
  // to the external CMC_KEYS_DIR below.
  const manifest = {
    title: config.title,
    kicker: config.kicker,
    total: questions.length,
    parts: groups.map((group) => ({
      title: group.title,
      total: questions.filter((question) => question.gid === group.id).length,
    })),
  };
  out = out.replace(dataBlock[0], () => '<script>\nwindow.CMC_PRIVATE_SHELL='
    + JSON.stringify({ testId, slug, questionCount: questions.length }) + ';\n'
    + 'window.CMC_PRIVATE_MANIFEST=' + JSON.stringify(manifest) + ';\n</script>');
  out = out.replace(engineBlock[0], () => '<script src="../../private-test.js"></script>');
} else {
  // Legacy private-page flows retain their original self-contained runtime.
  out = out.replace(dataBlock[0], () => '<script>\nwindow.CMC_PRIVATE_TEST=' + JSON.stringify(payload) + ';\n</script>');
  out = out.replace(engineBlock[0], () => ENGINE);
}
// Drop the auto-fullscreen snippet (the private engine enters fs on start).
out = out.replace(/<script>\(function\(\)\{var sb=document\.querySelector\('\.timer-start'\)[\s\S]*?<\/script>/, '');
// Retitle + noindex.
out = out.replace(/<title>([^<]*)<\/title>/, '<title>$1 — Private (teacher-scored)</title>');
out = out.replace(/<\/head>/, '<meta name="robots" content="noindex,nofollow">\n</head>');
// Strip dead reveal-styling rules (the private engine never marks answers),
// including their html[data-theme="light"] variants.
out = out.replace(/^\s*(html\[data-theme="light"\]\s*)?\..*(correct-answer|wrong-answer|correct-opt|wrong-opt|q-explanation)[^{]*\{[^}]*\}\n/gm, '');
// Re-depth relative links: private pages live one level deeper
// (tests/private/ vs tests/). Also send students to the CMC homepage instead
// of the teacher-gated planner hub.
out = out.replaceAll('href="../../assets/', 'href="../../../assets/');
out = out.replaceAll('src="../../assets/', 'src="../../../assets/');
out = out.replaceAll('href="../../?auth=student"', 'href="../../../?auth=student"');
out = out.replaceAll('href="../../"', 'href="../../../"');
out = out.replaceAll('../img/', '../../img/');
// Same-directory media (audio/video <source>) must be re-depth too — the page
// now lives in tests/private/ while the mp3s stay in tests/. Only bare
// relative refs are touched (absolute, rooted, protocol, #, and ../ pass).
out = out.replace(/(<source\s+src=")(?!(?:[a-z][a-z0-9+.-]*:|\/|#|\.\.\/|\.\/))/g, '$1../');
out = out.replace(/<a href="\.\.\/index\.html"([^>]*)>([\s\S]*?)<\/a>/, (_m, attrs, inner) => `<a href="../../../"${attrs}>${String(inner).replace('Back to Planner', 'Back to CMC')}</a>`);
if (metadataOnly) {
  if (!out.includes('window.CMC_PRIVATE_SHELL=') || !out.includes('<script src="../../private-test.js"></script>')) {
    console.error(`${slug}: metadata-only shell swap failed; aborting`);
    process.exit(1);
  }
  if (/window\.CMC_PRIVATE_TEST=|window\.TEST_BANKS=|window\.TEST_CONFIG=|window\.CMC_SEAL=|dataset\.answer|data-answer/.test(out)) {
    console.error(`${slug}: payload/answer traces still present in metadata-only output — aborting`);
    process.exit(1);
  }
} else {
  if (!out.includes('CMC-PRIVATE-TEST-V1')) {
    console.error(`${slug}: engine swap failed — output would leak the practice engine; aborting`);
    process.exit(1);
  }
  if (/(TEST_BANKS|dataset\.answer|data-answer)/.test(out)) {
    console.error(`${slug}: answer traces still present in output — aborting`);
    process.exit(1);
  }
}

fs.mkdirSync(PRIVATE_DIR, { recursive: true });
fs.writeFileSync(path.join(PRIVATE_DIR, slug + '.html'), out);

fs.mkdirSync(KEYS_DIR, { recursive: true });
if (metadataOnly) {
  fs.writeFileSync(path.join(KEYS_DIR, testId + '.questions.json'), JSON.stringify(payload, null, 2));
}
fs.writeFileSync(path.join(KEYS_DIR, testId + '.key.json'), JSON.stringify(key, null, 2));

console.log(`OK ${slug}:`);
console.log(`  page -> public/biweek-planner/tests/private/${slug}.html (${out.length} bytes, metadata-only=${metadataOnly})`);
if (metadataOnly) console.log(`  questions -> ${path.join(KEYS_DIR, testId + '.questions.json')} (external; NOT committed)`);
console.log(`  key  -> ${path.join(KEYS_DIR, testId + '.key.json')} (install via dashboard; NOT committed)`);
