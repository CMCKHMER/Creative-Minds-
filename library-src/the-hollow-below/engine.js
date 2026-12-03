/* ================================================================
   THE HOLLOW BELOW — engine.js
   Rendering, audio, procedural art, save/continue, story mechanics.
   The story data lives in story.js (loaded before this file).
   ================================================================ */

/* Cover image on title screen */
(function() {
 var c = document.getElementById('title-cover'),
  f = document.getElementById('title-art'),
  img = new Image();
 img.onload = function() {
  c.style.backgroundImage = 'url(' + BOOK_IMAGES.cover + ')';
  setTimeout(function() {
   c.classList.add('loaded');
  }, 100);
 };
 img.onerror = function() {
  c.style.display = 'none';
  f.style.display = 'block';
  artEngine.init('title-art');
  artEngine.setScene('title', 7);
 };
 img.src = BOOK_IMAGES.cover;
 setTimeout(function() {
  if (!c.style.backgroundImage || c.style.backgroundImage === '') {
   c.style.display = 'none';
   f.style.display = 'block';
   artEngine.init('title-art');
   artEngine.setScene('title', 7);
  }
 }, 6000);
})();

/* ================================================================
   MUSIC
   ================================================================ */
var music = {
 el: document.getElementById('bg-music'),
 loaded: false,
 playing: false,
 loadFile: function(file) {
  var self = this,
   url = URL.createObjectURL(file);
  this.el.src = url;
  this.el.load();
  this.loaded = true;
  this.el.addEventListener('canplaythrough', function h() {
   self.el.removeEventListener('canplaythrough', h);
   document.getElementById('music-label-text').textContent = 'Music loaded — click to change';
   document.getElementById('music-label').classList.add('active');
   var n = document.getElementById('music-name');
   n.textContent = file.name;
   n.style.display = 'block';
   document.getElementById('music-zone').classList.add('has-music');
   showToast('Track loaded: ' + file.name);
  });
 },
 play: function() {
  if (!this.loaded) return;
  this.el.play().catch(function() {});
  this.playing = true;
 },
 fadeIn: function(dur) {
  var self = this,
   tgt = .3,
   st = this.el.volume,
   t0 = performance.now();
  (function s(now) {
   var p = Math.min((now - t0) / dur, 1);
   self.el.volume = st + (tgt - st) * p;
   if (p < 1) requestAnimationFrame(s);
  })(performance.now());
 },
 fadeOut: function(dur) {
  var self = this,
   st = this.el.volume,
   t0 = performance.now();
  (function s(now) {
   var p = Math.min((now - t0) / dur, 1);
   self.el.volume = st * (1 - p);
   if (p < 1) requestAnimationFrame(s);
  })(performance.now());
 }
};

document.getElementById('music-input').addEventListener('change', function(e) {
 if (e.target.files && e.target.files[0]) {
  music.loadFile(e.target.files[0]);
  music.el.volume = 0.2;
  music.play();
 }
});
var dragOv = document.getElementById('drag-overlay'),
 dragCt = 0;
document.addEventListener('dragenter', function(e) {
 e.preventDefault();
 dragCt++;
 dragOv.classList.add('show');
});
document.addEventListener('dragleave', function(e) {
 e.preventDefault();
 dragCt--;
 if (dragCt <= 0) {
  dragCt = 0;
  dragOv.classList.remove('show');
 }
});
document.addEventListener('dragover', function(e) {
 e.preventDefault();
});
document.addEventListener('drop', function(e) {
 e.preventDefault();
 dragCt = 0;
 dragOv.classList.remove('show');
 var f = e.dataTransfer.files;
 if (f && f[0] && (f[0].type.indexOf('audio') !== -1 || f[0].name.match(/\.(mp3|wav|ogg|flac|m4a|aac|wma|webm)$/i))) {
  music.loadFile(f[0]);
  music.el.volume = 0.2;
  music.play();
 } else {
  showToast('Please drop an audio file');
 }
});

/* ================================================================
   AUDIO ENGINE
   ================================================================ */
var sfx = {
 ctx: null,
 master: null,
 ambGain: null,
 sfxGain: null,
 enabled: true,
 ready: false,
 ambNodes: [],
 ambLevel: 0,
 init: function() {
  try {
   this.ctx = new(window.AudioContext || window.webkitAudioContext)();
   this.master = this.ctx.createGain();
   this.master.gain.value = .7;
   this.master.connect(this.ctx.destination);
   this.ambGain = this.ctx.createGain();
   this.ambGain.gain.value = 0;
   this.ambGain.connect(this.master);
   this.sfxGain = this.ctx.createGain();
   this.sfxGain.gain.value = .85;
   this.sfxGain.connect(this.master);
   this.ready = true;
  } catch (e) {
   this.ready = false;
  }
 },
 noise: function(d, t) {
  if (!this.ready) return null;
  var sr = this.ctx.sampleRate,
   l = Math.floor(sr * d),
   b = this.ctx.createBuffer(1, l, sr),
   d2 = b.getChannelData(0),
   la = 0;
  for (var i = 0; i < l; i++) {
   if (t === 'brown') {
    d2[i] = (la + .02 * (Math.random() * 2 - 1)) / 1.02;
    la = d2[i];
    d2[i] *= 3.5;
   } else {
    d2[i] = Math.random() * 2 - 1;
   }
  }
  return b;
 },
 setAmbient: function(lv) {
  if (!this.ready || !this.enabled) return;
  if (lv === this.ambLevel && this.ambNodes.length > 0) return;
  this.stopAmbient();
  this.ambLevel = lv;
  var t = this.ctx.currentTime;
  var o1 = this.ctx.createOscillator();
  o1.type = 'sine';
  o1.frequency.value = 26 + lv * 4;
  var g1 = this.ctx.createGain();
  g1.gain.value = .18;
  o1.connect(g1);
  g1.connect(this.ambGain);
  o1.start();
  var o2 = this.ctx.createOscillator();
  o2.type = 'sine';
  o2.frequency.value = 52 + lv * 7;
  var f2 = this.ctx.createBiquadFilter();
  f2.type = 'lowpass';
  f2.frequency.value = 180 + lv * 40;
  var g2 = this.ctx.createGain();
  g2.gain.value = .06;
  o2.connect(f2);
  f2.connect(g2);
  g2.connect(this.ambGain);
  o2.start();
  var nb = this.ctx.createBufferSource();
  nb.buffer = this.noise(6, 'brown');
  nb.loop = true;
  var nf = this.ctx.createBiquadFilter();
  nf.type = 'lowpass';
  nf.frequency.value = 120 + lv * 25;
  var ng = this.ctx.createGain();
  ng.gain.value = .06 + lv * .025;
  nb.connect(nf);
  nf.connect(ng);
  ng.connect(this.ambGain);
  nb.start();
  var lfo = this.ctx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.value = .25 + lv * .12;
  var lg = this.ctx.createGain();
  lg.gain.value = .04 + lv * .015;
  lfo.connect(lg);
  lg.connect(g1.gain);
  lfo.start();
  this.ambNodes = [o1, o2, nb, lfo];
  if (lv >= 4) {
   var o3 = this.ctx.createOscillator();
   o3.type = 'sawtooth';
   o3.frequency.value = 37 + lv * 2;
   var f3 = this.ctx.createBiquadFilter();
   f3.type = 'lowpass';
   f3.frequency.value = 100;
   var g3 = this.ctx.createGain();
   g3.gain.value = .03;
   o3.connect(f3);
   f3.connect(g3);
   g3.connect(this.ambGain);
   o3.start();
   this.ambNodes.push(o3);
  }
  this.ambGain.gain.setValueAtTime(0, t);
  this.ambGain.gain.linearRampToValueAtTime(.55 + lv * .09, t + 2.5);
 },
 stopAmbient: function() {
  for (var i = 0; i < this.ambNodes.length; i++) {
   try {
    this.ambNodes[i].stop();
   } catch (e) {}
  }
  this.ambNodes = [];
  if (this.ambGain && this.ctx) {
   this.ambGain.gain.setValueAtTime(this.ambGain.gain.value, this.ctx.currentTime);
   this.ambGain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + .6);
  }
  this.ambLevel = 0;
 },
 play: function(type, delay) {
  if (!this.ready || !this.enabled) return;
  var self = this,
   m = {
    door: function() {
     self._door();
    },
    heartbeat: function() {
     self._heartbeat();
    },
    sting: function() {
     self._sting();
    },
    whisper: function() {
     self._whisper();
    },
    metal: function() {
     self._metal();
    },
    footstep: function() {
     self._footstep();
    },
    drip: function() {
     self._drip();
    },
    breathing: function() {
     self._breathing();
    },
    rumble: function() {
     self._rumble();
    },
    scream: function() {
     self._scream();
    },
    static: function() {
     self._staticSfx();
    },
    glitch: function() {
     self._glitch();
    },
    powerdown: function() {
     self._powerdown();
    }
   };
  if (m[type]) setTimeout(m[type], delay || 0);
 },
 _door: function() {
  var t = this.ctx.currentTime,
   o = this.ctx.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(70, t);
  o.frequency.exponentialRampToValueAtTime(220, t + .3);
  o.frequency.exponentialRampToValueAtTime(55, t + .9);
  var g = this.ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(.14, t + .08);
  g.gain.linearRampToValueAtTime(0, t + .9);
  var f = this.ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 350;
  f.Q.value = 6;
  o.connect(f);
  f.connect(g);
  g.connect(this.sfxGain);
  o.start(t);
  o.stop(t + 1);
 },
 _heartbeat: function() {
  var t = this.ctx.currentTime;
  for (var b = 0; b < 2; b++) {
   var bt = t + b * .28,
    o = this.ctx.createOscillator();
   o.type = 'sine';
   o.frequency.setValueAtTime(55, bt);
   o.frequency.exponentialRampToValueAtTime(28, bt + .16);
   var g = this.ctx.createGain();
   g.gain.setValueAtTime(0, bt);
   g.gain.linearRampToValueAtTime(.28, bt + .03);
   g.gain.exponentialRampToValueAtTime(.001, bt + .2);
   o.connect(g);
   g.connect(this.sfxGain);
   o.start(bt);
   o.stop(bt + .22);
  }
 },
 _sting: function() {
  var t = this.ctx.currentTime,
   fr = [185, 277, 370, 555];
  for (var i = 0; i < fr.length; i++) {
   var o = this.ctx.createOscillator();
   o.type = 'sawtooth';
   o.frequency.value = fr[i];
   var g = this.ctx.createGain();
   g.gain.setValueAtTime(0, t);
   g.gain.linearRampToValueAtTime(.1, t + .015);
   g.gain.exponentialRampToValueAtTime(.001, t + .55);
   var f = this.ctx.createBiquadFilter();
   f.type = 'lowpass';
   f.frequency.value = 2200;
   o.connect(f);
   f.connect(g);
   g.connect(this.sfxGain);
   o.start(t);
   o.stop(t + .6);
  }
  var n = this.ctx.createBufferSource();
  n.buffer = this.noise(.25, 'white');
  var ng = this.ctx.createGain();
  ng.gain.setValueAtTime(.18, t);
  ng.gain.exponentialRampToValueAtTime(.001, t + .25);
  var nf = this.ctx.createBiquadFilter();
  nf.type = 'highpass';
  nf.frequency.value = 3500;
  n.connect(nf);
  nf.connect(ng);
  ng.connect(this.sfxGain);
  n.start(t);
  n.stop(t + .3);
  var fl = document.getElementById('flash-overlay');
  fl.classList.add('flash');
  setTimeout(function() {
   fl.classList.remove('flash');
  }, 80);
 },
 _whisper: function() {
  var t = this.ctx.currentTime,
   n = this.ctx.createBufferSource();
  n.buffer = this.noise(2.5, 'white');
  var g = this.ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(.055, t + .4);
  g.gain.linearRampToValueAtTime(.035, t + 1.5);
  g.gain.linearRampToValueAtTime(0, t + 2.5);
  var f = this.ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 2200;
  f.Q.value = 2.5;
  var lfo = this.ctx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.value = 3.5;
  var lg = this.ctx.createGain();
  lg.gain.value = 900;
  lfo.connect(lg);
  lg.connect(f.frequency);
  lfo.start(t);
  lfo.stop(t + 2.6);
  n.connect(f);
  f.connect(g);
  g.connect(this.sfxGain);
  n.start(t);
  n.stop(t + 2.6);
 },
 _metal: function() {
  var t = this.ctx.currentTime,
   o = this.ctx.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(900, t);
  o.frequency.linearRampToValueAtTime(180, t + .6);
  var g = this.ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(.09, t + .04);
  g.gain.linearRampToValueAtTime(0, t + .6);
  var f = this.ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 1800;
  f.Q.value = 10;
  o.connect(f);
  f.connect(g);
  g.connect(this.sfxGain);
  o.start(t);
  o.stop(t + .65);
 },
 _footstep: function() {
  var n = this.ctx.createBufferSource();
  n.buffer = this.noise(.12, 'white');
  var g = this.ctx.createGain();
  g.gain.setValueAtTime(.1, this.ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(.001, this.ctx.currentTime + .1);
  var f = this.ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 700;
  n.connect(f);
  f.connect(g);
  g.connect(this.sfxGain);
  n.start();
  n.stop(this.ctx.currentTime + .12);
 },
 _drip: function() {
  var t = this.ctx.currentTime,
   o = this.ctx.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(2200, t);
  o.frequency.exponentialRampToValueAtTime(700, t + .06);
  var g = this.ctx.createGain();
  g.gain.setValueAtTime(.07, t);
  g.gain.exponentialRampToValueAtTime(.001, t + .14);
  o.connect(g);
  g.connect(this.sfxGain);
  o.start(t);
  o.stop(t + .15);
 },
 _breathing: function() {
  var t = this.ctx.currentTime,
   n = this.ctx.createBufferSource();
  n.buffer = this.noise(3.5, 'brown');
  var g = this.ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(.1, t + .9);
  g.gain.linearRampToValueAtTime(.015, t + 1.7);
  g.gain.linearRampToValueAtTime(.08, t + 2.6);
  g.gain.linearRampToValueAtTime(0, t + 3.5);
  var f = this.ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 450;
  n.connect(f);
  f.connect(g);
  g.connect(this.sfxGain);
  n.start(t);
  n.stop(t + 3.6);
 },
 _rumble: function() {
  var t = this.ctx.currentTime,
   o = this.ctx.createOscillator();
  o.type = 'sine';
  o.frequency.value = 18;
  var g = this.ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(.22, t + .4);
  g.gain.linearRampToValueAtTime(0, t + 1.8);
  o.connect(g);
  g.connect(this.sfxGain);
  o.start(t);
  o.stop(t + 1.9);
 },
 _scream: function() {
  var t = this.ctx.currentTime,
   o = this.ctx.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(280, t);
  o.frequency.exponentialRampToValueAtTime(1400, t + .15);
  o.frequency.exponentialRampToValueAtTime(180, t + .9);
  var g = this.ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(.14, t + .04);
  g.gain.linearRampToValueAtTime(0, t + .9);
  var f = this.ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 900;
  f.Q.value = 4;
  o.connect(f);
  f.connect(g);
  g.connect(this.sfxGain);
  o.start(t);
  o.stop(t + 1);
  var n = this.ctx.createBufferSource();
  n.buffer = this.noise(.7, 'white');
  var ng = this.ctx.createGain();
  ng.gain.setValueAtTime(.12, t);
  ng.gain.exponentialRampToValueAtTime(.001, t + .6);
  var nf = this.ctx.createBiquadFilter();
  nf.type = 'highpass';
  nf.frequency.value = 2500;
  n.connect(nf);
  nf.connect(ng);
  ng.connect(this.sfxGain);
  n.start(t);
  n.stop(t + .65);
  document.getElementById('flash-overlay').classList.add('flash');
  setTimeout(function() {
   document.getElementById('flash-overlay').classList.remove('flash');
  }, 120);
 },
 _staticSfx: function() {
  var n = this.ctx.createBufferSource();
  n.buffer = this.noise(.6, 'white');
  var g = this.ctx.createGain();
  var t = this.ctx.currentTime;
  g.gain.setValueAtTime(.07, t);
  for (var i = 0; i < 12; i++) g.gain.setValueAtTime(Math.random() * .09, t + Math.random() * .6);
  g.gain.linearRampToValueAtTime(0, t + .6);
  n.connect(g);
  g.connect(this.sfxGain);
  n.start(t);
  n.stop(t + .65);
 },
 _glitch: function() {
  var t = this.ctx.currentTime;
  for (var i = 0; i < 4; i++) {
   var gt = t + i * .08,
    o = this.ctx.createOscillator();
   o.type = 'square';
   o.frequency.value = 100 + Math.random() * 2000;
   var g = this.ctx.createGain();
   g.gain.setValueAtTime(.06, gt);
   g.gain.setValueAtTime(0, gt + .04);
   o.connect(g);
   g.connect(this.sfxGain);
   o.start(gt);
   o.stop(gt + .05);
  }
 },
 _powerdown: function() {
  var t = this.ctx.currentTime,
   o = this.ctx.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(120, t);
  o.frequency.exponentialRampToValueAtTime(20, t + 2);
  var g = this.ctx.createGain();
  g.gain.setValueAtTime(.12, t);
  g.gain.linearRampToValueAtTime(0, t + 2);
  o.connect(g);
  g.connect(this.sfxGain);
  o.start(t);
  o.stop(t + 2.1);
 },
 toggle: function() {
  this.enabled = !this.enabled;
  if (!this.enabled) {
   this.stopAmbient();
   music.fadeOut(300);
   this.master.gain.linearRampToValueAtTime(0, this.ctx.currentTime + .3);
  } else {
   this.master.gain.linearRampToValueAtTime(.7, this.ctx.currentTime + .3);
   if (music.loaded) music.fadeIn(500);
   if (state.current && STORY[state.current]) this.setAmbient(STORY[state.current].resonance || 0);
  }
  return this.enabled;
 }
};

/* ================================================================
   ART ENGINE
   ================================================================ */
var artEngine = {
 canvas: null,
 ctx: null,
 w: 0,
 h: 0,
 preset: 'dark',
 seed: 0,
 active: false,
 raf: null,
 t: 0,
 eyes: [],
 blobs: [],
 pts: [],
 init: function(id) {
  this.canvas = document.getElementById(id);
  if (!this.canvas) return;
  this.ctx = this.canvas.getContext('2d');
  this.resize();
  var self = this;
  this._rh = function() {
   self.resize();
  };
  window.removeEventListener('resize', this._rh);
  window.addEventListener('resize', this._rh);
 },
 resize: function() {
  if (!this.canvas) return;
  var p = this.canvas.parentElement;
  this.w = p ? p.offsetWidth : window.innerWidth;
  this.h = p ? p.offsetHeight : window.innerHeight;
  this.canvas.width = this.w;
  this.canvas.height = this.h;
  this._gen();
 },
 setScene: function(p, s) {
  this.preset = p || 'dark';
  this.seed = s || 0;
  this.t = 0;
  this._gen();
  if (!this.active) {
   this.active = true;
   this._loop();
  }
 },
 stop: function() {
  this.active = false;
  if (this.raf) cancelAnimationFrame(this.raf);
 },
 _rng: function(i) {
  var h = this.seed * 997 + (i || 0) * 131;
  h = ((h >> 16) ^ h) * 0x45d9f3b;
  h = ((h >> 16) ^ h) * 0x45d9f3b;
  return ((h >> 16) ^ h & 0x7fffffff) / 0x7fffffff;
 },
 _gen: function() {
  this.eyes = [];
  this.blobs = [];
  this.pts = [];
  var p = this.preset,
   w = this.w,
   h = this.h;
  if (p === 'red' || p === 'chaos') {
   var n = p === 'chaos' ? 6 : 3;
   for (var i = 0; i < n; i++) this.eyes.push({
    x: w * (.15 + this._rng(i) * .7),
    y: h * (.2 + this._rng(i + 50) * .5),
    sz: 15 + this._rng(i + 100) * 35,
    ph: this._rng(i + 150) * Math.PI * 2,
    sp: .3 + this._rng(i + 200) * .5,
    dr: this._rng(i + 250) * .4
   });
  }
  if (p === 'cave')
   for (var i = 0; i < 25; i++) this.pts.push({
    x: Math.random() * w,
    y: Math.random() * h,
    r: 1 + Math.random() * 3,
    ph: Math.random() * Math.PI * 2,
    sp: .5 + Math.random(),
    hue: 140 + Math.random() * 60
   });
  for (var i = 0; i < 4; i++) this.blobs.push({
   x: w * this._rng(i + 300),
   y: h * this._rng(i + 350),
   r: 80 + this._rng(i + 400) * 200,
   ph: this._rng(i + 450) * Math.PI * 2
  });
 },
 _eye: function(x, y, sz, op, lx) {
  var c = this.ctx,
   w = sz * 2,
   hh = Math.max(.5, sz * op);
  c.save();
  c.beginPath();
  c.ellipse(x, y, w, hh, 0, 0, Math.PI * 2);
  c.fillStyle = 'rgba(160,140,120,0.12)';
  c.fill();
  c.clip();
  var ix = x + lx * sz * .35,
   ir = Math.max(.5, sz * .55);
  c.beginPath();
  c.arc(ix, y, ir, 0, Math.PI * 2);
  c.fillStyle = 'rgba(130,45,25,0.55)';
  c.fill();
  var pr = Math.max(.3, sz * .28);
  c.beginPath();
  c.arc(ix, y, pr, 0, Math.PI * 2);
  c.fillStyle = 'rgba(0,0,0,0.92)';
  c.fill();
  c.beginPath();
  c.arc(ix + pr * .35, y - pr * .35, Math.max(.2, pr * .2), 0, Math.PI * 2);
  c.fillStyle = 'rgba(255,220,180,0.35)';
  c.fill();
  c.restore();
  c.beginPath();
  c.ellipse(x, y, w, hh, 0, 0, Math.PI * 2);
  c.strokeStyle = 'rgba(90,60,40,0.25)';
  c.lineWidth = .8;
  c.stroke();
 },
 _loop: function() {
  if (!this.active) return;
  var self = this,
   c = this.ctx,
   w = this.w,
   h = this.h,
   t = this.t,
   p = this.preset;
  c.clearRect(0, 0, w, h);
  var g = c.createLinearGradient(0, 0, w, h);
  var cols = {
   dark: ['#0a0808', '#0e0a08', '#060504'],
   red: ['#100404', '#180606', '#0a0202'],
   green: ['#060a06', '#040804', '#030503'],
   cave: ['#040608', '#030406', '#020304'],
   void: ['#020202', '#010101', '#000000'],
   chaos: ['#120202', '#0a0000', '#050000'],
   title: ['#080505', '#0c0705', '#050303']
  };
  var cl = cols[p] || cols.dark;
  g.addColorStop(0, cl[0]);
  g.addColorStop(0.5, cl[1]);
  g.addColorStop(1, cl[2]);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  for (var i = 0; i < this.blobs.length; i++) {
   var b = this.blobs[i],
    bx = b.x + Math.sin(t * .3 + b.ph) * 30,
    by = b.y + Math.cos(t * .2 + b.ph) * 20,
    br = Math.max(1, b.r + Math.sin(t * .5 + b.ph) * 20);
   var bg = c.createRadialGradient(bx, by, 0, bx, by, br);
   var hue = p === 'red' ? 0 : p === 'green' ? 120 : p === 'cave' ? 200 : p === 'chaos' ? 5 : 35;
   bg.addColorStop(0, 'hsla(' + hue + ',30%,8%,0.25)');
   bg.addColorStop(1, 'hsla(' + hue + ',20%,3%,0)');
   c.fillStyle = bg;
   c.fillRect(0, 0, w, h);
  }
  if (p === 'title') {
   for (var s = 0; s < 6; s++) {
    var sy = h * (.2 + s * .12) + Math.sin(t * .15 + s * 1.3) * 25,
     sx = w * (.3 + Math.sin(t * .1 + s * 2) * .3),
     sr = Math.max(1, 120 + Math.sin(t * .2 + s) * 40);
    var sg = c.createRadialGradient(sx, sy, 0, sx, sy, sr);
    sg.addColorStop(0, 'rgba(120,30,20,0.04)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = sg;
    c.fillRect(0, 0, w, h);
   }
   var eo = .05 + Math.sin(t * .12) * .15 + Math.sin(t * .07) * .1;
   if (eo < .02) eo = .02;
   this._eye(w / 2, h * .45, 35 + Math.sin(t * .1) * 5, eo, Math.sin(t * .08) * .3);
  }
  if (p === 'dark') {
   var lx = w * .5 + Math.sin(t * .7) * 10,
    ly = h * .35,
    lr = Math.max(1, 60 + Math.sin(t * 3) * 15 + Math.sin(t * 7.3) * 8);
   var lg = c.createRadialGradient(lx, ly, 0, lx, ly, lr);
   lg.addColorStop(0, 'rgba(200,168,78,0.08)');
   lg.addColorStop(1, 'rgba(200,168,78,0)');
   c.fillStyle = lg;
   c.fillRect(0, 0, w, h);
  }
  if (p === 'red') {
   for (var ri = 0; ri < 5; ri++) {
    var rx = w * (.1 + ri * .2) + Math.sin(t * .4 + ri) * 15,
     ry = h * .5 + Math.cos(t * .3 + ri * 2) * 30,
     rr = Math.max(1, 30 + Math.sin(t * .8 + ri * 1.5) * 15);
    c.beginPath();
    c.arc(rx, ry, rr, 0, Math.PI * 2);
    c.fillStyle = 'rgba(100,20,15,0.08)';
    c.fill();
   }
   for (var ei = 0; ei < this.eyes.length; ei++) {
    var e = this.eyes[ei],
     op2 = .3 + Math.sin(t * e.sp + e.ph) * .5;
    if (op2 < .05) op2 = .05;
    this._eye(e.x, e.y, e.sz, op2, Math.sin(t * .3 + e.dr * 10) * .6);
   }
  }
  if (p === 'green') {
   c.strokeStyle = 'rgba(80,140,60,0.04)';
   c.lineWidth = .5;
   for (var gx = 0; gx < w; gx += 40) {
    c.beginPath();
    c.moveTo(gx, 0);
    c.lineTo(gx, h);
    c.stroke();
   }
   for (var gy = 0; gy < h; gy += 40) {
    c.beginPath();
    c.moveTo(0, gy);
    c.lineTo(w, gy);
    c.stroke();
   }
   var sy3 = (t * 30) % (h + 40) - 20;
   var sg3 = c.createLinearGradient(0, sy3 - 15, 0, sy3 + 15);
   sg3.addColorStop(0, 'rgba(80,200,60,0)');
   sg3.addColorStop(0.5, 'rgba(80,200,60,0.06)');
   sg3.addColorStop(1, 'rgba(80,200,60,0)');
   c.fillStyle = sg3;
   c.fillRect(0, sy3 - 15, w, 30);
   if (Math.sin(t * 15) > .95) {
    c.fillStyle = 'rgba(80,200,60,0.04)';
    c.fillRect(0, 0, w, h);
   }
  }
  if (p === 'cave') {
   for (var pi = 0; pi < this.pts.length; pi++) {
    var pp = this.pts[pi],
     po = .3 + Math.sin(t * pp.sp + pp.ph) * .5;
    if (po < 0) po = 0;
    c.beginPath();
    c.arc(pp.x, pp.y, Math.max(.3, pp.r), 0, Math.PI * 2);
    c.fillStyle = 'hsla(' + pp.hue + ',60%,50%,' + (po * .25) + ')';
    c.fill();
   }
  }
  if (p === 'void') {
   for (var vi = 0; vi < 8; vi++) {
    var vx = w * this._rng(vi + 500) + Math.sin(t * .2 + vi) * 3,
     vy = h * this._rng(vi + 550) + Math.cos(t * .15 + vi) * 3,
     vo = .05 + Math.sin(t * .5 + vi * 2) * .03;
    c.beginPath();
    c.arc(vx, vy, 1.5, 0, Math.PI * 2);
    c.fillStyle = 'rgba(180,160,140,' + vo + ')';
    c.fill();
   }
  }
  if (p === 'chaos') {
   c.strokeStyle = 'rgba(140,20,15,0.12)';
   c.lineWidth = 1;
   for (var ci = 0; ci < 6; ci++) {
    c.beginPath();
    var cx = this._rng(ci + 600) * w,
     cy = this._rng(ci + 650) * h;
    c.moveTo(cx, cy);
    for (var cj = 0; cj < 5; cj++) {
     cx += (this._rng(ci * 10 + cj) - .5) * 120;
     cy += (this._rng(ci * 10 + cj + 50) - .5) * 80;
     c.lineTo(cx, cy);
    }
    c.stroke();
   }
   for (var ei2 = 0; ei2 < this.eyes.length; ei2++) {
    var e2 = this.eyes[ei2];
    if (Math.sin(t * 8 + ei2 * 7) > .2) {
     var op3 = .5 + Math.sin(t * e2.sp * 2 + e2.ph) * .5;
     this._eye(e2.x + Math.sin(t + ei2) * 5, e2.y + Math.cos(t * .7 + ei2) * 5, e2.sz * .8, op3, Math.sin(t * .5 + ei2) * .8);
    }
   }
   if (Math.sin(t * 4) > .7) {
    c.fillStyle = 'rgba(100,10,5,0.06)';
    c.fillRect(0, 0, w, h);
   }
   if (Math.sin(t * 12) > .85) {
    var gy4 = Math.random() * h;
    c.fillStyle = 'rgba(180,30,20,0.08)';
    c.fillRect(0, gy4, w, 2 + Math.random() * 15);
   }
  }
  c.fillStyle = 'rgba(0,0,0,0.03)';
  for (var sl = 0; sl < h; sl += 3) c.fillRect(0, sl, w, 1);
  this.t += .016;
  this.raf = requestAnimationFrame(function() {
   self._loop();
  });
 }
};

/* Dust */
var dustCanvas = document.getElementById('particles'),
 dustCtx = dustCanvas.getContext('2d'),
 dustParts = [];

function resizeDust() {
 dustCanvas.width = window.innerWidth;
 dustCanvas.height = window.innerHeight;
}
resizeDust();
window.addEventListener('resize', resizeDust);
for (var di = 0; di < 45; di++) dustParts.push({
 x: Math.random() * dustCanvas.width,
 y: Math.random() * dustCanvas.height,
 r: Math.random() * 1.4 + .2,
 vy: -(Math.random() * .2 + .04),
 vx: (Math.random() - .5) * .1,
 o: Math.random() * .18 + .03
});

function drawDust() {
 dustCtx.clearRect(0, 0, dustCanvas.width, dustCanvas.height);
 for (var i = 0; i < dustParts.length; i++) {
  var p = dustParts[i];
  p.x += p.vx;
  p.y += p.vy;
  if (p.y < -10) {
   p.y = dustCanvas.height + 10;
   p.x = Math.random() * dustCanvas.width;
  }
  dustCtx.beginPath();
  dustCtx.arc(p.x, p.y, Math.max(.1, p.r), 0, Math.PI * 2);
  dustCtx.fillStyle = 'rgba(200,168,78,' + p.o + ')';
  dustCtx.fill();
 }
 requestAnimationFrame(drawDust);
}
drawDust();

/* ================================================================
   STORY — YOUR BOOK IMAGES ARE IN THE "start" AND "after_entrance" SCENES
   ================================================================ */

/* ================================================================
   STATE & UI
   ================================================================ */
var state = {
 current: null,
 inventory: [],
 flags: {},
 visited: {},
 sceneCount: 0,
 resLevel: 0,
 activeChoices: [],
 transitioning: false
};
var discoveredEndings = [];
try {
 var st = localStorage.getItem('hollow_endings');
 if (st) discoveredEndings = JSON.parse(st);
} catch (e) {}
var $ts = document.getElementById('title-screen'),
 $gs = document.getElementById('game-screen'),
 $si = document.getElementById('scene-img'),
 $ct = document.getElementById('ch-tag'),
 $stl = document.getElementById('s-title'),
 $stx = document.getElementById('s-text'),
 $ch = document.getElementById('choices'),
 $id = document.getElementById('inv-drop'),
 $il = document.getElementById('inv-list'),
 $ri = document.getElementById('res-ind'),
 $rb = document.getElementById('res-bars'),
 $to = document.getElementById('toast'),
 $ed = document.getElementById('endings-dots'),
 $el = document.getElementById('endings-label-text'),
 $sb = document.getElementById('scene-body'),
 $sbtn = document.getElementById('sound-btn');

(function() {
 for (var i = 0; i < 5; i++) {
  var b = document.createElement('div');
  b.className = 'res-bar';
  b.style.height = (4 + i * 2.5) + 'px';
  $rb.appendChild(b);
 }
})();

function updateRes(lv) {
 $ri.style.display = lv > 0 ? 'flex' : 'none';
 var bs = $rb.querySelectorAll('.res-bar');
 for (var i = 0; i < bs.length; i++) {
  bs[i].classList.remove('on', 'hot');
  if (i < lv) bs[i].classList.add(lv >= 5 ? 'hot' : 'on');
 }
}
var II = {
 "Flashlight": "fa-flashlight",
 "Keycard": "fa-id-card",
 "Journal": "fa-book",
 "Lab Coat": "fa-shirt"
};
document.getElementById('inv-tog-btn').addEventListener('click', function(e) {
 e.stopPropagation();
 $id.classList.toggle('open');
});
document.addEventListener('click', function(e) {
 if (!e.target.closest('.inv-panel')) $id.classList.remove('open');
});

function updateInv() {
 if (!state.inventory.length) {
  $il.innerHTML = '<span class="inv-empty">Empty</span>';
  return;
 }
 var h = '';
 for (var i = 0; i < state.inventory.length; i++) {
  var it = state.inventory[i];
  h += '<div class="inv-item"><i class="fas ' + (II[it] || 'fa-cube') + '"></i>' + it + '</div>';
 }
 $il.innerHTML = h;
}
var tt = null;

function showToast(m) {
 $to.textContent = m;
 $to.classList.add('show');
 clearTimeout(tt);
 tt = setTimeout(function() {
  $to.classList.remove('show');
 }, 2500);
}

function renderED() {
 $ed.innerHTML = '';
 if (discoveredEndings.length > 0) {
  $el.style.display = 'block';
  for (var i = 0; i < ENDINGS.length; i++) {
   var d = document.createElement('div');
   d.className = 'edot' + (discoveredEndings.indexOf(ENDINGS[i]) !== -1 ? ' found' : '');
   d.title = discoveredEndings.indexOf(ENDINGS[i]) !== -1 ? ENDINGS[i] : '???';
   $ed.appendChild(d);
  }
 } else {
  $el.style.display = 'none';
 }
}
renderED();

function recordE(n) {
 if (discoveredEndings.indexOf(n) === -1) {
  discoveredEndings.push(n);
  try {
   localStorage.setItem('hollow_endings', JSON.stringify(discoveredEndings));
  } catch (e) {}
 }
}
$sbtn.addEventListener('click', function() {
 if (!sfx.ready) sfx.init();
 var on = sfx.toggle();
 $sbtn.innerHTML = on ? '<i class="fas fa-volume-high"></i>' : '<i class="fas fa-volume-xmark"></i>';
 $sbtn.classList.toggle('muted-icon', !on);
});

/* ================================================================
   MECHANICS HELPERS — items, flags, resonance
   ================================================================ */
function hasItem(x) {
 var arr = Array.isArray(x) ? x : [x];
 for (var i = 0; i < arr.length; i++)
  if (state.inventory.indexOf(arr[i]) === -1) return false;
 return true;
}

function hasFlag(x) {
 var arr = Array.isArray(x) ? x : [x];
 for (var i = 0; i < arr.length; i++)
  if (!state.flags[arr[i]]) return false;
 return true;
}

function itemHeld(x) {
 var arr = Array.isArray(x) ? x : [x];
 for (var i = 0; i < arr.length; i++)
  if (state.inventory.indexOf(arr[i]) !== -1) return true;
 return false;
}

function flagSet(x) {
 var arr = Array.isArray(x) ? x : [x];
 for (var i = 0; i < arr.length; i++)
  if (state.flags[arr[i]]) return true;
 return false;
}

/* ================================================================
   SAVE / CONTINUE — autosaves every scene; endings clear the save
   ================================================================ */
var SAVE_KEY = 'hollow_save';

function loadSaveData() {
 try {
  var raw = localStorage.getItem(SAVE_KEY);
  return raw ? JSON.parse(raw) : null;
 } catch (e) {
  return null;
 }
}

function clearSave() {
 try {
  localStorage.removeItem(SAVE_KEY);
 } catch (e) {}
}

function saveGame() {
 if (!state.current) return;
 var nd = STORY[state.current];
 if (nd && nd.ending) {
  clearSave();
  return;
 }
 try {
  localStorage.setItem(SAVE_KEY, JSON.stringify({
   current: state.current,
   inventory: state.inventory,
   flags: state.flags,
   visited: state.visited,
   sceneCount: state.sceneCount,
   resLevel: state.resLevel
  }));
 } catch (e) {}
}

function updateContinueBtn() {
 var cb = document.getElementById('continue-btn');
 if (!cb) return;
 var sv = loadSaveData();
 var ok = sv && STORY[sv.current] && !STORY[sv.current].ending;
 cb.style.display = ok ? '' : 'none';
}

function continueGame() {
 var sv = loadSaveData();
 if (!sv || !STORY[sv.current]) return;
 if (!sfx.ready) sfx.init();
 if (sfx.ctx && sfx.ctx.state === 'suspended') sfx.ctx.resume();
 if (music.loaded) music.fadeIn(2000);
 $ts.classList.add('out');
 setTimeout(function() {
  $ts.style.display = 'none';
  $gs.classList.add('vis');
  artEngine.init('art-canvas');
  state.current = sv.current;
  state.inventory = sv.inventory || [];
  state.flags = sv.flags || {};
  state.visited = sv.visited || {};
  state.sceneCount = sv.sceneCount || 0;
  state.resLevel = sv.resLevel || 0;
  setTimeout(function() {
   renderScene(state.current);
  }, 300);
 }, 1600);
}

/* ================================================================
   SCENE RENDERING — customArt flag uses lighter filters for your photos
   ================================================================ */
var sceneImageRequest = 0;
function renderScene(id) {
 var imageRequest = ++sceneImageRequest;
 var nd = STORY[id];
 if (!nd) return;
 state.current = id;
 state.visited[id] = true;
 state.sceneCount++;
 if (nd.effects) {
  if (nd.effects.addItems)
   for (var i = 0; i < nd.effects.addItems.length; i++) {
    var ni = nd.effects.addItems[i];
    if (state.inventory.indexOf(ni) === -1) {
     state.inventory.push(ni);
     showToast('Acquired: ' + ni);
    }
   }
  if (nd.effects.setFlag) state.flags[nd.effects.setFlag] = true;
 }
 state.resLevel = nd.resonance || 0;
 $gs.classList.toggle('res-hot', state.resLevel >= 5);
 updateInv();
 updateRes(state.resLevel);
 if (sfx.ready) sfx.setAmbient(state.resLevel);
 saveGame();
 if (nd.shake) {
  document.body.classList.add('shake');
  setTimeout(function() {
   document.body.classList.remove('shake');
  }, 500);
 }
 artEngine.setScene(nd.art || 'dark', nd.artSeed || 0);

 /* Handle image — custom art gets lighter treatment */
 $si.classList.remove('show', 'custom-art');
 if (nd.image) {
  var pre = new Image();
  pre.onload = function() {
   if (imageRequest !== sceneImageRequest) return;
   $si.src = nd.image;
   if (nd.customArt) $si.classList.add('custom-art');
   requestAnimationFrame(function() {
    if (imageRequest === sceneImageRequest) $si.classList.add('show');
   });
  };
  pre.onerror = function() {
   if (imageRequest === sceneImageRequest) $si.src = ''; 
  };
  pre.src = nd.image;
 }

 $ct.classList.remove('vis');
 $stl.classList.remove('vis');
 $ch.classList.remove('vis');
 $stx.innerHTML = '';
 $ch.innerHTML = '';
 $ct.textContent = nd.chapter;
 setTimeout(function() {
  $ct.classList.add('vis');
 }, 100);
 $stl.textContent = nd.title;
 setTimeout(function() {
  $stl.classList.add('vis');
 }, 200);
 var ps = [];
 for (var pi = 0; pi < nd.text.length; pi++) {
  var p = document.createElement('p');
  p.textContent = nd.text[pi];
  $stx.appendChild(p);
  ps.push(p);
 }
 for (var pi2 = 0; pi2 < ps.length; pi2++) {
  (function(p, i) {
   setTimeout(function() {
    p.classList.add('vis');
   }, 400 + i * 250);
  })(ps[pi2], pi2);
 }
 if (nd.sounds && sfx.ready) {
  for (var si = 0; si < nd.sounds.length; si++) {
   sfx.play(nd.sounds[si].type, nd.sounds[si].delay);
  }
 }
 var td = 400 + ps.length * 250 + 400;
 if (nd.ending) {
  recordE(nd.ending);
  clearSave();
  if (music.loaded) music.fadeOut(3000);
  setTimeout(function() {
   var bn = document.createElement('div');
   bn.className = 'end-banner';
   var ei = ENDINGS.indexOf(nd.ending);
   var dh = '<div class="end-dots-row">';
   for (var d = 0; d < ENDINGS.length; d++) {
    dh += '<div class="end-dot-sm' + (discoveredEndings.indexOf(ENDINGS[d]) !== -1 ? ' found' : '') + '"></div>';
   }
   dh += '</div>';
   bn.innerHTML = '<div class="end-lbl">Ending ' + (ei + 1) + ' of ' + ENDINGS.length + '</div><div class="end-t">' + nd.ending + '</div><div class="end-sub">' + discoveredEndings.length + ' of ' + ENDINGS.length + ' endings discovered</div>' + dh + '<button class="rst-btn" id="btn-rp"><i class="fas fa-rotate-left" style="margin-right:.5rem"></i>Play Again</button> <button class="rst-btn" id="btn-tt"><i class="fas fa-home" style="margin-right:.5rem"></i>Title Screen</button>';
   $ch.appendChild(bn);
   $ch.classList.add('vis');
   document.getElementById('btn-rp').addEventListener('click', restartGame);
   document.getElementById('btn-tt').addEventListener('click', backToTitle);
  }, td);
 } else {
  var cbs = [];
  for (var ci = 0; ci < nd.choices.length; ci++) {
   var c = nd.choices[ci];
   if (c.condition && !c.condition(state)) continue;
   if (c.requireItem && !hasItem(c.requireItem)) continue;
   if (c.forbidItem && itemHeld(c.forbidItem)) continue;
   if (c.requireFlag && !hasFlag(c.requireFlag)) continue;
   if (c.forbidFlag && flagSet(c.forbidFlag)) continue;
   if (c.hideIfFlag && hasFlag(c.hideIfFlag)) continue;
   if (typeof c.requireRes === 'number' && state.resLevel < c.requireRes) continue;
   if (typeof c.maxRes === 'number' && state.resLevel > c.maxRes) continue;
   cbs.push(c);
  }
  state.activeChoices = cbs;
  for (var bi = 0; bi < cbs.length; bi++) {
   (function(ch, idx) {
    var btn = document.createElement('button');
    btn.className = 'ch-btn';
    btn.innerHTML = '<span class="cn">' + String.fromCharCode(65 + idx) + '.</span>' + ch.text;
    btn.addEventListener('click', function() {
     goToScene(ch.next);
    });
    $ch.appendChild(btn);
   })(cbs[bi], bi);
  }
  setTimeout(function() {
   $ch.classList.add('vis');
  }, td);
 }
 window.scrollTo({
  top: 0,
  behavior: 'smooth'
 });
}

function goToScene(id) {
 if (state.transitioning) return;
 state.transitioning = true;
 $id.classList.remove('open');
 $sb.style.transition = 'opacity .4s ease, transform .4s ease';
 $sb.style.opacity = '0';
 $sb.style.transform = 'translateY(12px)';
 setTimeout(function() {
  renderScene(id);
  $sb.style.opacity = '1';
  $sb.style.transform = 'translateY(0)';
  state.transitioning = false;
 }, 450);
}

/* ================================================================
   FLOW
   ================================================================ */
function startGame() {
 clearSave();
 if (!sfx.ready) sfx.init();
 if (sfx.ctx && sfx.ctx.state === 'suspended') sfx.ctx.resume();
 if (music.loaded) music.fadeIn(2000);
 $ts.classList.add('out');
 setTimeout(function() {
  $ts.style.display = 'none';
  $gs.classList.add('vis');
  artEngine.init('art-canvas');
  setTimeout(function() {
   renderScene('start');
  }, 300);
 }, 1600);
}

function restartGame() {
 if (music.loaded) {
  music.el.currentTime = 0;
  music.fadeIn(1000);
 }
 clearSave();
 state = {
  current: null,
  inventory: [],
  flags: {},
  visited: {},
  sceneCount: 0,
  resLevel: 0,
  activeChoices: [],
  transitioning: false
 };
 updateInv();
 updateRes(0);
 goToScene('start');
}

function backToTitle() {
 artEngine.stop();
 sfx.stopAmbient();
 if (music.loaded) music.fadeIn(1500);
 $gs.classList.remove('vis');
 setTimeout(function() {
  $ts.style.display = '';
  renderED();
  updateContinueBtn();
  void $ts.offsetWidth;
  $ts.classList.remove('out');
 }, 800);
}

document.getElementById('begin-btn').addEventListener('click', startGame);
document.getElementById('continue-btn').addEventListener('click', continueGame);
updateContinueBtn();
document.addEventListener('keydown', function(e) {
 if (!$gs.classList.contains('vis')) {
  if (e.key === 'Enter' || e.key === ' ') {
   e.preventDefault();
   startGame();
  }
  return;
 }
 if (state.transitioning) return;
 var nd = STORY[state.current];
 if (!nd || nd.ending) return;
 /* Use the filtered list so hidden/locked choices can never be triggered */
 var active = state.activeChoices || [];
 var k = (e.key || '').toUpperCase();
 var idx = k.length === 1 ? k.charCodeAt(0) - 65 : -1;
 if (idx >= 0 && idx < active.length) {
  goToScene(active[idx].next);
  return;
 }
 if (e.key >= '1' && e.key <= '9') {
  var ni = parseInt(e.key) - 1;
  if (ni >= 0 && ni < active.length) {
   goToScene(active[ni].next);
   return;
  }
 }
});
