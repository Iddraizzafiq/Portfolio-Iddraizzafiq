(() => {
'use strict';
// The same file runs once in a worker to mix the two channels without blocking input.
if (typeof document === 'undefined') {
  const [left, right] = excerpt();
  self.postMessage([left, right], [left.buffer, right.buffer]);
  return;
}
const previewScript = document.currentScript.src;
let mix;
function renderClip(context) {
  if (!mix) mix = new Promise((resolve, reject) => {
    if (!window.Worker) return resolve(excerpt());
    const worker = new Worker(previewScript);
    worker.onmessage = event => { worker.terminate(); resolve(event.data) };
    worker.onerror = event => { worker.terminate(); reject(event.error || new Error('Preview worker failed')) };
  }).catch(() => excerpt());
  return mix.then(([left,right]) => {
    const audio = context.createBuffer(2,left.length,22050);
    audio.copyToChannel(left,0);
    audio.copyToChannel(right,1);
    mix = null;
    return audio;
  });
}
const time = document.querySelector('time');
const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kuala_Lumpur', hour: '2-digit', minute: '2-digit'
});
function updateTime() {
  time.dateTime = clock.format(new Date());
  time.textContent = time.dateTime + ' MYT';
}
updateTime();
setInterval(updateTime, 15000);

const motion = document.getElementById('motion');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
function setMotion(enabled) {
  const classes = document.documentElement.classList;
  classes.toggle('still', !enabled);
  classes.toggle('allow-motion', enabled);
  motion.title = enabled ? 'Pause animation' : 'Resume animation';
  motion.setAttribute('aria-label', motion.title);
}
motion.hidden = false;
motion.onclick = () => setMotion(document.documentElement.classList.contains('still'));
reduced.addEventListener('change', () => setMotion(!reduced.matches));
setMotion(!reduced.matches);

// First eight bars of "Midnight in KL" from Putar's built-in After Hours LP.
// Render this short clip locally on first request. No player SDK or audio download.
function excerpt() {
 const {min, sin, abs} = Math, tau = Math.PI * 2;
 let n = 1455;
 const r = () => ((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
 const sr = 22050, B = 60/86;
 const length = Math.ceil(sr * 32 * B);
 const L = new Float32Array(length), R = new Float32Array(length), bank = new Map();
 function sample(type,n){
  const key=type+'-'+n;
  if(bank.has(key))return bank.get(key);
  const s=new Float32Array(Math.round(sr*({key:2.8,bass:1.21,bell:1.8,kick:.35,brush:.43,hat:.12,ride:.7}[type])));
  const w=440*2**((n-69)/12)*tau;let last=0;
  for(let i=0;i<s.length;i++){
   const t=i/sr,P=w*t,U=r()*2-1;
   let val=0;
   if(type==='key')val=(sin(P+.48*sin(P*2)*Math.exp(-5*t))+.28*sin(P*1.002)+.13*sin(3.01*P))*Math.exp(-1.9*t)*min(t*140,1);
   if(type==='bass')val=(sin(P)+.43*sin(2*P)*Math.exp(-3*t)+.21*sin(3*P)*Math.exp(-7*t)+.16*U*Math.exp(-55*t))*Math.exp(-2.4*t)*min(t*145,1);
   if(type==='bell')val=(sin(P+sin(2*P)*.32)+.22*sin(2.003*P)+.12*sin(P*3.01))*Math.exp(-3.6*t)*min(t*76,1);
   if(type==='kick')val=sin(49*t*tau+12*(1-Math.exp(-49*t)))*Math.exp(-12*t);
   if(type==='brush')val=(U-last*.48)*Math.exp(-9*t)*min(1,t*55);
   if(type==='ride')val=(.34*(U-last)+.22*sin(t*2771*tau)+.13*sin(t*4077*tau)+.09*sin(t*5931*tau))*Math.exp(-6*t);
   if(type==='hat')val=(U-last)*Math.exp(-46*t);
   s[i]=val*min(1,(s.length-i)/350);last=U;
  }
  bank.set(key,s);return s
 }
 function place(type,n,beat,gain,pan=0){
  const wave=sample(type,n),offset=Math.floor(beat*sr*B);
  for(let i=0,N=min(wave.length,L.length-offset);i<N;i++){
   const v=wave[i]*gain;L[offset+i]+=v*(1-pan);R[offset+i]+=v*(1+pan);
  }
 }

 const Dm=[38,53,57,60,64], G7=[31,53,57,59,64], C=[36,52,55,59,62];
 const Am=[33,52,55,59,60], Em=[40,55,59,62,66], A7=[33,49,55,58,64];
 const theme=[Dm,G7,C,Am,Dm,G7,Em,A7], swing=.65, phrase=[3,4,2,1,3,2,4,3];
 theme.forEach((chord,bar) => {
   const beat=bar*4;
   for(const t of (bar%2 ? [0,2+swing] : [0,1+swing,3.04])) {
     for(let i=1;i<=4;i++)
       place('key',chord[i],beat+t+.012*(i-1),(.065+.012*r())*(t ? .67 : 1),-.24+i*.055);
   }
   for(const i of [0,2]){
     let note=chord[0]+(i ? 7 : 0);
     if(note>46)note-=12;
     place('bass',note,beat+i+.008,i ? .225 : .275,-.05);
   }
   if(bar>0) {
     place('kick',0,beat,.18);
     place('kick',0,beat+2.01,.112);
     for(const t of [1,3]) {
       place('brush',0,beat+t+.014,.065,-.27);
       place('hat',0,beat+t,.036,.3);
     }
     for(const t of [0,1,1+swing,2,3,3+swing])
       place('ride',0,beat+t+.01*r(),(Number.isInteger(t) ? .037 : .019)*(.85+.25*r()),.34);
   }
   if(bar===7)return;
   const times=bar%2 ? [0,1+swing,2] : [swing,1,2+swing,3];
   times.forEach((time,j) => {
     const degree=phrase[(4*(bar%2)+j+(bar>=4?2:0))%8];
     const note=chord[degree]+12, t=beat+time+.022;
     place('bell',note,t,.123+.018*r(),.17);
     place('bell',note,t+.18,.019,-.47);
   });
 });
 for(let i=0;i<L.length;i++) {
   const fade=min(1,(L.length-i)/sr/2.1,i/500);
   L[i]=fade*L[i]/(1+.32*abs(L[i]));
   R[i]=fade*R[i]/(1+.32*abs(R[i]));
 }
 return [L,R];
}

const listen = document.getElementById('listen');
const counter = listen.querySelector('output');
const status = document.getElementById('status');
const description = listen.getAttribute('aria-label');
const bars = [...listen.querySelectorAll('.wave i')];
let context, clip, source, interval, analyser, levels, pending = false, revision = 0;

// Each bar follows one frequency band, from the bass to the cymbals.
// Sample only during playback and let CSS interpolate between samples.
const edges = [0, 140, 280, 580, 1200, 6000];
function showLevels() {
  if (document.documentElement.classList.contains('still')) return;
  analyser.getByteFrequencyData(levels);
  const bin = context.sampleRate / analyser.fftSize;
  bars.forEach((bar, i) => {
    let peak = 0;
    for (let j = Math.round(edges[i]/bin); j < Math.round(edges[i+1]/bin); j++) {
      peak = Math.max(peak, levels[j]);
    }
    bar.style.setProperty('--level', (.14 + .86 * (peak / 255) ** 2).toFixed(2));
  });
}

function reset() {
  revision++;
  pending = false;
  clearInterval(interval);
  bars.forEach(bar => bar.style.removeProperty('--level'));
  if (source) {
    source.onended = null;
    source.stop();
    source.disconnect();
    source = null;
  }
  if (context?.state === 'running') context.suspend().catch(() => {});
  status.textContent = '';
  listen.classList.remove('active');
  listen.querySelector('span').textContent = 'Preview';
  listen.setAttribute('aria-label', description);
  counter.value = '0:22';
}
listen.hidden = !window.AudioContext;
listen.onclick = async () => {
  if (source) return reset();
  if (pending) return reset();
  if (document.hidden) return;
  const request = ++revision;
  pending = true;
  listen.querySelector('span').textContent = 'Cancel';
  listen.setAttribute('aria-label','Cancel preview');
  status.textContent = 'Preparing preview…';
  try {
    context ??= new AudioContext();
    await context.resume();
    if (request !== revision) return;
    if (document.hidden) return reset();
    clip ??= await renderClip(context);
    if (request !== revision) return;
    if (document.hidden) return reset();
    source = context.createBufferSource();
    source.buffer = clip;
    if (!analyser) {
      analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      analyser.minDecibels = -80;
      analyser.maxDecibels = -17;
      analyser.smoothingTimeConstant = .42;
      levels = new Uint8Array(analyser.frequencyBinCount);
      analyser.connect(context.destination);
    }
    source.connect(analyser);
    const end = context.currentTime + clip.duration;
    source.start();
    source.onended = reset;
    pending = false;
    listen.classList.add('active');
    listen.querySelector('span').textContent = 'Stop';
    listen.setAttribute('aria-label', 'Stop preview');
    status.textContent = 'Midnight in KL · Putar Jazz Trio';
    interval = setInterval(() => {
      showLevels();
      const remaining = '0:' + String(Math.max(0,Math.round(end-context.currentTime))).padStart(2,'0');
      if (counter.value !== remaining) counter.value = remaining;
    }, 90);
  } catch {
    if (request !== revision) return;
    reset();
    status.textContent = 'Audio unavailable. Try opening Putar.';
  }
};
document.addEventListener('visibilitychange', () => {
  document.documentElement.classList.toggle('away', document.hidden);
  if (document.hidden) reset();
});
window.addEventListener('pagehide', reset);
document.querySelectorAll('.art, .launch, .entry').forEach(link => link.addEventListener('click', reset));
})();
