/* Make a beat: the screen. Words, humming, tapping or beatboxing go in, a playable beat comes out,
   and from there it goes into a lyrics session, a freestyle, the studio or an MP3. Uses engine.js, hum.js and composer.js.
   Everything runs on the device. SG is the small bridge to Sangan that index.html passes to init(). */
window.MAKER=(()=>{
const el=(t,o={},...c)=>{const e=Object.assign(document.createElement(t),o);e.append(...c.filter(x=>x!=null));return e;};
const fmt=s=>Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0"),copy=o=>JSON.parse(JSON.stringify(o)),rnd=()=>1+Math.floor(Math.random()*1e6);
const ICON={play:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>',pause:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/></svg>'};
const COL={lead:"#EDE8DC",chords:"#9FB2C4",bass:"#8B80A6",drums:"#B8BFC7",pad:"#4c5a6b",smp:"#9FC4B2"};
const SAMPLES="beat/i/",KEY="sangan:beats";
let SG=null,U={},lib=[],cur=null,comp=null,secs=120,inited=false,visible=false,busy=false;
/* cur = {id,song,seed}. song is the score that is saved; comp is that score turned into notes. */
try{lib=JSON.parse(localStorage.getItem(KEY)||"[]");}catch(e){}if(!Array.isArray(lib))lib=[];
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(lib));}catch(e){}};
const say=t=>{U.say.textContent=t;};

/* ================= Player ================= */
let ctx=null,mg=null,playing=false,loading=0,t0=0,pos=0,ei=0,timer=0,live=null,B=null,noi=null;
const sess=t=>{try{navigator.audioSession.type=t;}catch(e){}};
async function audio(){if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();mg=ctx.createGain();const lim=ctx.createDynamicsCompressor();lim.threshold.value=-8;lim.ratio.value=6;lim.attack.value=.004;lim.release.value=.2;mg.gain.value=1.15;mg.connect(lim);lim.connect(ctx.destination);sess("playback");}
  if(ctx.state!=="running")await ctx.resume();}
async function start(at){const my=++loading;
  try{await audio();say("Loading the instruments…");await ENG.load(ENG.used(comp),ctx,SAMPLES);if(my!==loading)return;say("");}
  catch(e){console.error(e);say("The sounds didn't load. Check your connection and tap play again.");return;}
  live=new Set();const out=ctx.createGain();out.connect(mg);B={out,...ENG.bus(ctx,comp.song,out)};if(pos>=comp.dur-.5)pos=0;t0=(at||ctx.currentTime+.12)-pos;
  ei=comp.events.findIndex(e=>e.t>=pos-.01);if(ei<0)ei=comp.events.length;beds();playing=true;pump();timer=setInterval(pump,220);ui();requestAnimationFrame(anim);
  try{navigator.mediaSession.metadata=new MediaMetadata({title:comp.song.title,artist:"Sangan"});}catch(e){}}
function beds(){if(noi)noi.forEach(n=>{try{n.stop();}catch(e){}});if(!B)return;B.out._n=[];ENG.bed(ctx,comp.song,B.out,pos,ctx.currentTime+.05,0);noi=B.out._n;}
function pump(){const now=ctx.currentTime-t0;while(ei<comp.events.length&&comp.events[ei].t<now+1.6){const e=comp.events[ei++];if(e.t>now-.05)ENG.note(ctx,e,Math.max(ctx.currentTime,t0+e.t),B,live);}
  if(now>comp.dur){halt();pos=0;ui();draw();}}
function halt(){loading++;clearInterval(timer);if(playing)pos=Math.max(0,ctx.currentTime-t0);playing=false;
  if(B){const o=B.out,L=[...live,...(noi||[])];o.gain.setTargetAtTime(0,ctx.currentTime,.04);setTimeout(()=>{L.forEach(q=>{try{q.stop();}catch(e){}});o.disconnect();},260);B=null;noi=null;}}
function toggle(){if(playing){halt();ui();draw();}else start();}
const now=()=>playing?Math.max(0,ctx.currentTime-t0):pos;
function anim(){if(!playing)return;if(visible){draw();U.time.firstChild.textContent=fmt(now())+" / "+fmt(comp.dur);}requestAnimationFrame(anim);}
function draw(){const c=U.roll,d=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(!w||!comp)return;if(c.width!==Math.round(w*d)){c.width=Math.round(w*d);c.height=Math.round(h*d);}
  const x=c.getContext("2d");x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);const n=now(),span=12,from=Math.max(0,n-3),ph=h-24;
  for(const e of comp.events){if(e.t>from+span)break;if(e.t+e.d<from)continue;const X=(e.t-from)/span*w,on=playing&&e.t<=n&&e.t+e.d>n;
    if(e.k.startsWith("smp:")){x.globalAlpha=.75;x.fillStyle=COL.smp;x.fillRect(X,ph-2,e.d/span*w+.5,3);continue;}
    if(e.i[1]==="_"){x.globalAlpha=.25+e.v*.5;x.fillStyle=COL.drums;const y=e.n<=36?ph-5:e.n<41?ph-11:ph-17;x.fillRect(X,y,3,4);continue;}
    x.globalAlpha=on?1:.6;x.fillStyle=COL[e.k]||COL.chords;const y=6+(1-(e.n-28)/66)*(ph-34);x.beginPath();const W=Math.max(4,e.d/span*w-1);x.roundRect?x.roundRect(X,y,W,5,2.5):x.rect(X,y,W,5);x.fill();}
  x.globalAlpha=1;x.fillStyle="#F2F1EC";x.fillRect((n-from)/span*w,0,1.5,ph);x.fillStyle="#33373E";x.fillRect(0,h-6,w,6);x.fillStyle="#9FB2C4";x.fillRect(0,h-6,w*Math.min(1,n/comp.dur),6);}

/* ================= The current beat ================= */
const compose=()=>ENG.compose(cur.song,secs,cur.seed);
function use(b,go){halt();cur=b;comp=compose();pos=0;ui();tracks();draw();if(go)start();}
function add(song,go,seed=rnd()){const b={id:Date.now().toString(36)+rnd().toString(36),song,seed};lib.unshift(b);lib=lib.slice(0,40);store();use(b,go);}
function recompose(play){const w=playing,p=now();halt();comp=compose();pos=play==="0"?0:Math.min(p,comp.dur-1);store();ui();tracks();draw();if(play||w)start();}
function setMix(k,v){(cur.song.mix||(cur.song.mix={}))[k]=v;comp.song.mix={...cur.song.mix};if(B)B.vol(k,v);store();}
function create(text){const t=(text==null?U.text.value:text).trim();if(text!=null)U.text.value=t;if(!t){say("Tell me a style or a mood first, or tap one below.");U.text.focus();return;}
  audio().catch(()=>{});const r=COMPOSER.make(t,rnd());add(r.song,true);setTimeout(()=>note(r.unsure?"I didn't catch a style in that, so I went with "+COMPOSER.label(r.song).toLowerCase()+". Try a style, a mood or a tempo.":r.artist?"I took the mood and tempo from that name. The notes are new.":""),0);
  U.deck.scrollIntoView({behavior:"smooth",block:"start"});}
/* start() writes its own loading line, so results go to a second line that stays */
const note=t=>{U.note.textContent=t;U.note.hidden=!t;};
function surprise(){const k=Object.keys(COMPOSER.STYLES),m=Object.keys(COMPOSER.MOODS);const one=a=>a[Math.floor(Math.random()*a.length)];create(COMPOSER.MOODS[one(m)].n+" "+COMPOSER.STYLES[one(k)].n.toLowerCase());}
function changeWith(text){const t=(text??U.edit.value).trim();if(!t){U.edit.focus();return;}const r=COMPOSER.change(cur.song,t,rnd());
  if(!r.did.length){U.did.textContent="Didn't catch that one. Try slower, darker, as drill, with guitar, no melody, new chords or in F minor.";return;}
  prev=cur.song;cur.song=r.song;U.edit.value="";note("");recompose();if(!playing)start();U.did.textContent="Done: "+r.did.join(", ")+".";U.undo.hidden=false;}
let prev=null;
function another(){prev=cur.song;note("");U.did.textContent="";const r=cur.song.hummed?{song:cur.song}:COMPOSER.change(cur.song,"new chords",rnd());cur.song=copy(r.song);cur.seed=rnd();recompose("0");U.undo.hidden=false;}
const fileName=()=>cur.song.title.replace(/[^\p{L}\p{N} _-]/gu,"").trim()||"Beat";

/* ================= Render: whole beat as audio, for sessions, studio and files ================= */
async function render(b,onp=()=>{}){const O=window.OfflineAudioContext||window.webkitOfflineAudioContext,sr=44100,c=ENG.compose({...b.song,...(b.keepIntro?{}:{intro:false})},b.secs||120,b.seed);
  await loadOwn([b]);await ENG.load(ENG.used(c),new O(2,sr,sr),SAMPLES,p=>onp(p*.3));
  let S=0,n=0;const a=Math.min(c.dur*.4,60),sub={...c,dur:12,events:c.events.filter(e=>e.t>=a&&e.t<a+12).map(e=>({...e,t:e.t-a}))};
  await ENG.render(sub,{sr,chunk:12,onChunk:async o=>{for(let i=sr;i<o[0].length;i+=2){const v=(o[0][i]+o[1][i])/2;S+=v*v;n++;}}});
  const g=Math.min(3,Math.max(.4,Math.pow(10,-17/20)/Math.sqrt(S/n+1e-9))),N=Math.ceil(c.dur*sr)+sr,L=new Float32Array(N),R=new Float32Array(N);let end=0;
  await ENG.render(c,{sr,onProgress:p=>onp(.3+.7*p),onChunk:async(o,at)=>{const k=Math.round(at*sr);for(let i=0;i<o[0].length&&k+i<N;i++){L[k+i]=ENG.soft(o[0][i]*g);R[k+i]=ENG.soft(o[1][i]*g);}end=Math.min(N,k+o[0].length);}});
  const f=sr*2;for(let i=Math.max(0,end-f);i<end;i++){const q=(end-i)/f;L[i]*=q;R[i]*=q;}
  return{L:L.subarray(0,end),R:R.subarray(0,end),rate:sr,loop:c.loop,bpm:c.song.bpm,title:c.song.title,song:b.song,seed:b.seed};}
async function mp3(r,onp){await SG.loadLame();const enc=new lamejs.Mp3Encoder(2,r.rate,192),parts=[],n=r.L.length,S=1152*40,i16=x=>{const o=new Int16Array(x.length);for(let i=0;i<o.length;i++)o[i]=Math.max(-1,Math.min(1,x[i]))*32200;return o;};
  for(let i=0;i<n;i+=S){const d=enc.encodeBuffer(i16(r.L.subarray(i,i+S)),i16(r.R.subarray(i,i+S)));if(d.length)parts.push(new Uint8Array(d));onp(i/n);await new Promise(q=>setTimeout(q,0));}
  const e=enc.flush();if(e.length)parts.push(new Uint8Array(e));return new Blob(parts,{type:"audio/mpeg"});}
async function out(kind){if(busy)return;halt();ui();busy=true;U.outs.forEach(b=>b.disabled=true);U.bar.hidden=false;const p=v=>U.fill.style.width=Math.round(v*100)+"%",name=fileName();
  try{U.omsg.textContent="Playing it into a file…";const r=await render({...cur,secs,keepIntro:true},v=>p(v*(kind==="mp3"?.7:1)));
    if(kind==="mp3"){const b=await mp3(r,v=>p(.7+.3*v));await SG.saveBlob(b,name+".mp3");U.omsg.textContent="Saved as "+name+".mp3.";}
    else{const x=new Float32Array(r.L.length);for(let i=0;i<x.length;i++)x[i]=.5*(r.L[i]+r.R[i]);SG.openTake(x,r.rate,r.bpm,name);U.omsg.textContent="";}}
  catch(e){console.error(e);U.omsg.textContent="That didn't work. Check your connection, or try a shorter length.";}
  finally{busy=false;U.outs.forEach(b=>b.disabled=false);U.bar.hidden=true;}}
function perform(to){halt();ui();SG.useBeat({song:copy(cur.song),seed:cur.seed},to);}

/* ================= Speaking a description ================= */
let talk=null;
function voice(btn,box){const label=btn.textContent;btn.onclick=()=>{if(talk){talk.stop();return;}const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    const kb=()=>{talk=null;btn.textContent=label;box.focus();say("Speech isn't available here. Tap the mic on your keyboard and talk.");};if(!SR){kb();return;}
    let base=box.value.trim(),bad=false;try{const g=new SR();g.lang=navigator.language||"en-US";g.interimResults=true;g.continuous=true;talk=g;btn.textContent="Done talking";say("Listening…");
      g.onresult=e=>{let t="";for(let k=e.resultIndex;k<e.results.length;k++){const r=e.results[k];if(r.isFinal)base=(base+" "+r[0].transcript).trim();else t+=r[0].transcript;}box.value=(base+" "+t).trim();};
      g.onerror=e=>{if(/not-allowed|service|audio-capture|language/.test(e.error)){bad=true;kb();}};g.onend=()=>{if(bad)return;talk=null;btn.textContent=label;say(box.value.trim()?"Got it. Now tap Make the beat.":"I didn't hear anything. Try again a bit louder.");};g.start();}catch(e){kb();}};}

/* ================= Tracks and own playing ================= */
const DE={brush:"Brushes",jazz:"Jazz kit",kit:"Drum kit",elec:"Electronic kit"},iname=i=>DE[i]||COMPOSER.INAME[i][0].toUpperCase()+COMPOSER.INAME[i].slice(1);
const TR={lead:{n:"Melody",i:["vibes","piano","guitar","nylon","flute","trumpet","sax","clarinet","cello","rhodes","organ","strings"],h:"Hum on “da da da”, one note after another."},
  chords:{n:"Chords",i:["rhodes","piano","guitar","nylon","organ","vibes","strings","pad"],h:"Hum or tap just the rhythm. The matching chords play themselves."},
  bass:{n:"Bass",i:["synthbass","ebass","bass"],h:"Hum the bass notes. Any height works, the bass plays them low."},
  drums:{n:"Drums",i:["elec","kit","jazz","brush"],h:"Use your mouth: “boom” is the kick, “ka” the snare, “ts” the hi-hat. Tapping on the table works too."}};
const idb=(m,f)=>new Promise((ok,no)=>{try{const q=indexedDB.open("sangan-beats",1);q.onupgradeneeded=()=>q.result.createObjectStore("s");q.onerror=()=>no(q.error);q.onsuccess=()=>{const t=q.result.transaction("s",m),r=f(t.objectStore("s"));t.oncomplete=()=>{q.result.close();ok(r&&r.result);};t.onerror=()=>no(t.error);};}catch(e){no(e);}});
async function loadOwn(list){for(const id of new Set(list.flatMap(b=>(b.song.samples||[]).map(x=>x.id))))if(!ENG.SMP[id])try{const o=await idb("readonly",s=>s.get(id));if(o)ENG.SMP[id]={data:Float32Array.from(o.pcm,v=>v/32767),sr:o.sr};}catch(e){}}
const instOf=k=>{const s=comp.song,st=(cur.song.stems||{})[k];return k==="drums"?s.kit:st&&st.inst||(k==="lead"?s.lead[0]:s[k]&&s[k].inst);};
function tracks(){if(!cur)return;const raw=cur.song,s=comp.song,st=raw.stems||{};
  const row=(k,n,sub,col,b,fn)=>{const dot=el("i");dot.style.background=col;const r=el("input",{type:"range",className:"mk-r",min:0,max:1.6,step:.05,value:(raw.mix||{})[k]??1}),sm=el("small"),t=()=>sm.textContent=+r.value?sub:"muted";t();
    r.setAttribute("aria-label",n+" volume");r.oninput=()=>{setMix(k,+r.value);t();};const x=el("button",{className:"btn ghost",type:"button",textContent:b,onclick:fn});x.setAttribute("aria-label",n+": "+b);return el("div",{className:"mk-row"},el("b",{},dot,n),sm,x,r);};
  U.tracks.replaceChildren(...Object.keys(TR).map(k=>{const off=!st[k]&&(k==="lead"&&!s.lead.length||k==="bass"&&!s.bass||k==="drums"&&s.drums==="none");
      return row(k,TR[k].n,off?"not playing":(st[k]?"played by you, ":"")+iname(instOf(k)||TR[k].i[0]),COL[k],st[k]?"Edit":"Play it",()=>open(k));}),
    ...(raw.samples||[]).map(x=>row("smp:"+x.id,x.name,!ENG.SMP[x.id]?"recording isn't on this device":x.mode==="loop"?"your sound, looping":"your sound, at the start of each part",COL.smp,"Edit",()=>open("smp",x))));}

/* ================= Recorder ================= */
const REC={kind:null,mode:"hum",bars:4,mus:false,run:null};let node=null,D=null,padBus=null;
async function mic(){sess("play-and-record");const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});await audio();
  const src=ctx.createMediaStreamSource(stream),p=ctx.createScriptProcessor(2048,1,1),z=ctx.createGain(),buf=[];z.gain.value=0;let base=null;
  p.onaudioprocess=e=>{const d=new Float32Array(e.inputBuffer.getChannelData(0));if(base==null)base=ctx.currentTime-d.length/ctx.sampleRate;buf.push(d);if(node&&node.on)node.on(d);};src.connect(p);p.connect(z);z.connect(ctx.destination);
  return node={base:()=>base??ctx.currentTime,off(){p.disconnect();src.disconnect();stream.getTracks().forEach(t=>t.stop());sess("playback");node=null;},all(){const o=new Float32Array(buf.reduce((a,b)=>a+b.length,0));let k=0;for(const b of buf){o.set(b,k);k+=b.length;}return o;}};}
function click(t,hi){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=hi?1500:1000;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.35,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+.06);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.08);}
const micText=e=>{const n=e&&e.name;return n==="NotFoundError"?"No microphone found.":n==="NotAllowedError"||!navigator.mediaDevices?"The microphone is blocked here. Allow it for this page in your browser settings, or use Tap or File instead.":"The recording didn't work. Try once more.";};
const sel=(v,L,f)=>{const e=el("select");for(const[a,b]of L)e.append(el("option",{value:a,textContent:b}));e.value=v;e.onchange=()=>f(e.value);return e;},fld=(t,s)=>el("label",{className:"f"},t,s);
const BARS=[[1,"1 bar"],[2,"2 bars"],[4,"4 bars"],[8,"8 bars"]],barSel=()=>fld("Length",sel(REC.bars,BARS,v=>{REC.bars=+v;}));
/* kind: lead, chords, bass, drums, "new" (hum a melody for a whole beat) or "smp" (own sound) */
function open(kind,smp){halt();ui();draw();REC.kind=kind;REC.mode="hum";D={old:cur?JSON.stringify({stems:cur.song.stems||null,samples:cur.song.samples||null}):null,res:null,smp:smp||null,changed:false,msg:""};if(!U.dlg.open)U.dlg.showModal();view();U.dlg.scrollTop=0;}
function restore(){const o=JSON.parse(D.old);for(const k in o)if(o[k])cur.song[k]=o[k];else delete cur.song[k];}
function close(keep){stopRec();halt();const back=D&&D.changed&&!keep;if(back)restore();D=null;if(U.dlg.open)U.dlg.close();if(back)recompose();ui();draw();tracks();}
const instLab=k=>fld("Instrument",sel(instOf(k)||TR[k].i[0],TR[k].i.map(i=>[i,iname(i)]),v=>{const s=cur.song;if(k==="drums")s.kit=v;else{if(s.stems&&s.stems[k])s.stems[k].inst=v;if(k==="lead")s.lead=[v];else s[k]={...(s[k]||{style:"long"}),inst:v};}D.inst=v;recompose();}));
const hearBtn=fn=>el("button",{className:"btn ghost",type:"button",textContent:playing?"Stop":"Listen",onclick:async e=>{const b=e.currentTarget;if(playing){halt();ui();draw();b.textContent="Listen";}else{b.textContent="Stop";if(fn)await fn(b);else{pos=0;await start();}}}});
const big=(t,fn,c="")=>el("button",{className:"btn "+c,type:"button",textContent:t,onclick:fn});
function view(msg=""){D.msg=msg;const k=REC.kind,fresh=k==="new",isS=k==="smp",T=TR[k],run=REC.run,st=cur&&(cur.song.stems||{})[k];
  const out=[el("div",{className:"row"},el("h2",{textContent:fresh?"Hum a melody":isS?(D.smp?D.smp.name:"Your own sound"):"Play the "+T.n.toLowerCase()}),big("Close",()=>close(false),"ghost"))];
  if(isS&&D.smp){out.push(...smpOpts(msg));U.dbox.replaceChildren(...out);return;}
  const modes=[["hum",isS?"Record":k==="drums"?"Beatbox":"Hum"],...(fresh||isS?[]:[["tap","Tap"]]),["file","File"]];
  out.push(el("div",{className:"seg"},...modes.map(([m,t])=>{const x=el("button",{type:"button",textContent:t,disabled:!!run,onclick:()=>{REC.mode=m;D.res=null;view();}});x.setAttribute("aria-pressed",REC.mode===m);return x;})));
  out.push(el("p",{className:"hint",textContent:REC.mode==="tap"?(k==="drums"||k==="chords"?"The beat plays, you tap the rhythm.":"The beat plays, you tap along. Every key fits."):REC.mode==="file"?"Pick a voice memo, a sample or a video. Only the sound is used, and it stays on this device.":fresh?"Just hum, no click, no rush. Sangan finds the tempo and the key and builds a beat around it.":isS?"Record anything: your voice, a glass, footsteps. It loops along with the beat.":T.h}));
  if(!fresh&&(T||REC.mode==="hum"))out.push(el("div",{className:"mk-opt"},barSel(),T?instLab(k):null));
  if(REC.mode==="hum"&&!fresh)out.push(el("label",{className:"tog"},el("input",{type:"checkbox",checked:REC.mus,onchange:e=>REC.mus=e.target.checked}),"Hear the beat while recording (headphones)"));
  if(fresh&&D.res){U.mood=el("input",{type:"text",placeholder:"e.g. dark trap, or chill lo-fi",value:D.mood||"",oninput:e=>D.mood=e.target.value});out.push(fld("What style should it be? (optional)",U.mood));}
  D.cv=null;if(REC.mode!=="file"||D.res){D.cv=el("canvas",{className:"mk-roll"});D.cv.style.height="110px";D.cv.setAttribute("aria-label","Your recording");out.push(D.cv);}
  if(REC.mode==="tap")out.push(pads(k));
  if(REC.mode==="file"){const f=el("input",{type:"file",accept:"audio/*,video/*",hidden:true,onchange:()=>f.files[0]&&fromFile(f.files[0])});out.push(f,big("Choose file",()=>f.click(),D.res?"ghost":""));}
  else out.push(big(run?(fresh?"Done":"Stop"):D.res?"Record again":"Start recording",()=>run?(fresh?run.done():stopRec(true)):record(),"big mk-rec"+(run?" on":D.res?" ghost":"")));
  const m=el("p",{className:"mk-say",textContent:msg});m.setAttribute("aria-live","polite");D.m=m;out.push(m);
  if(D.res&&!run)out.push(el("div",{className:"mk-opt"},hearBtn(fresh?hearNew:null),fresh?big("Make the beat",makeNew):big("Keep it",()=>close(true))));
  if(st&&!run&&!D.res){const cs=comp.song.sections;if(k==="lead"&&cs.length>1)out.push(fld("Where does it play?",sel(st.where||"all",[["all","Whole beat"],...cs.map(x=>[x.name,"Only in the "+x.name.toLowerCase()])],v=>{st.where=v;recompose();})));
    out.push(big("Back to Sangan's version",()=>{delete cur.song.stems[k];D.changed=false;close(true);recompose();},"ghost"));}
  U.dbox.replaceChildren(...out);if(D.res)result(D.res);}
const fit=c=>{const d=Math.min(2,devicePixelRatio||1);c.width=c.clientWidth*d;c.height=c.clientHeight*d;const x=c.getContext("2d");x.scale(d,d);return x;};
function grid(x,w,h,n,per){x.fillStyle="#33373E";for(let i=0;i<n;i++)x.fillRect(i/n*w,0,i%per?1:2,h);}
function result(L){const c=D.cv;if(!c||!L.length)return;const x=fit(c),w=c.clientWidth,h=c.clientHeight,dr=typeof L[0][1]==="string",per=cur?comp.song.beats:4,fresh=REC.kind==="new",T=Math.max(...L.map(n=>n[0]+(dr?.3:n[2])),fresh?0:REC.bars*per);
  if(!fresh)grid(x,w,h,REC.bars*per,per);x.fillStyle=COL.lead;
  if(dr){const Y={hat:.2,clap:.5,snare:.5,kick:.8};for(const n of L){x.beginPath();x.arc(n[0]/T*w+6,Y[n[1]]*h,5+4*n[2],0,7);x.fill();}}
  else{const lo=Math.min(...L.map(n=>n[1])),hi=Math.max(...L.map(n=>n[1]),lo+7);for(const n of L)x.fillRect(n[0]/T*w,h-16-(n[1]-lo)/(hi-lo)*(h-36),Math.max(4,n[2]/T*w-2),8);}}
function pads(k){const w=el("div",{className:"mk-pads"});let L;if(k==="drums")L=[["Boom","kick"],["Ka","snare"],["Ts","hat"],["Clap","clap"]];else if(k==="chords")L=[["Chord",60]];
  else{const s=cur.song,rel=s.key==null?0:s.mode==="min"?s.key+3:s.key,b=ENG.near(rel%12,k==="bass"?34:62);L=[0,2,4,5,7,9,11,12].map(i=>[COMPOSER.NN[(b+i)%12],b+i]);}
  const inst=()=>k==="drums"?"d_"+comp.song.kit:D&&D.inst||instOf(k)||TR[k].i[0];
  for(const[t,v]of L){const b=el("button",{type:"button",textContent:t});if(k==="chords")b.style.gridColumn="1/-1";let dn=null;
    const down=()=>{if(dn!=null)return;b.classList.add("dn");const R=REC.run;dn=ctx?ctx.currentTime:0;if(R&&R.tap)R.cur=[dn-R.T0,v,.3,.85];
        audio().then(async()=>{const i=inst();await ENG.load([i],ctx,SAMPLES);if(!padBus){const o=ctx.createGain();o.connect(mg);padBus=ENG.bus(ctx,comp.song,o);}
          for(const q of k==="drums"?[ENG.D[v]]:k==="chords"?[60,64,67,71]:[v])ENG.note(ctx,{i,k:"pads",n:q,v:.6,d:.7,p:0},ctx.currentTime+.004,padBus);}).catch(()=>{});},
      up=()=>{b.classList.remove("dn");if(dn==null)return;const R=REC.run;if(R&&R.tap&&R.cur){const c=R.cur;R.cur=null;if(k==="drums")R.L.push([c[0],c[1],.85]);else{c[2]=Math.max(.12,ctx.currentTime-dn);R.L.push(c);}}dn=null;};
    b.onpointerdown=e=>{e.preventDefault();down();};b.onpointerup=b.onpointercancel=b.onpointerleave=up;b.oncontextmenu=e=>e.preventDefault();b.onclick=e=>{if(!e.detail){down();setTimeout(up,250);}};w.append(b);}
  audio().then(()=>ENG.load([inst()],ctx,SAMPLES)).catch(()=>{});return w;}
function stopRec(show){const R=REC.run;if(!R)return;R.dead=true;REC.run=null;if(node)node.off();halt();if(show)view();}
async function record(){const k=REC.kind,fresh=k==="new",isS=k==="smp",tap=REC.mode==="tap";halt();D.res=null;if(D.changed){restore();D.changed=false;recompose();halt();}
  const R=REC.run={tap,L:[],T0:0};view("Here we go…");
  try{if(!tap)await mic();else await audio();if(R.dead){if(node)node.off();return;}
    const per=fresh?4:comp.song.beats,spb=fresh?.6:60/comp.song.bpm,len=fresh?30:REC.bars*per*spb,music=tap||REC.mus&&!fresh;if(music)await ENG.load(ENG.used(comp),ctx,SAMPLES);await new Promise(r=>setTimeout(r,80));if(R.dead)return;
    let T0=ctx.currentTime+.15;if(!fresh){let c=per;while(c*spb<1.6)c+=per;for(let i=0;i<c;i++)click(T0+i*spb,i%per===0);T0+=c*spb;}R.T0=T0;if(music){pos=0;await start(T0);if(B&&!isS)B.vol(k,0);}
    const cv=D.cv,x=fit(cv),w=cv.clientWidth,h=cv.clientHeight,tr=[];let hold=new Float32Array(0);
    if(node)node.on=d=>{const y=HUM.down(d,ctx.sampleRate);let e=0;for(const v of y)e+=v*v;e=Math.sqrt(e/y.length);const z=new Float32Array(hold.length+y.length);z.set(hold);z.set(y,hold.length);hold=z.slice(-960);
      const f=e>.004&&hold.length>=930?HUM.f0(hold,0,640):[0,0];tr.push([(ctx.currentTime-T0)/len,e,f[1]>.7?69+12*Math.log2(f[0]/440):0]);};
    R.done=()=>{R.fin=true;};
    await new Promise(ok=>{const loop=()=>{if(R.dead)return ok();const n=ctx.currentTime-T0;x.clearRect(0,0,w,h);if(!fresh)grid(x,w,h,REC.bars*per,per);
        for(const[t,e,p]of tr){if(t<0)continue;x.fillStyle="#6E8299";const a=Math.min(h/2,e*h*3);x.fillRect(t*w,h/2-a,2,a*2);if(p&&k!=="drums"){x.fillStyle=COL.lead;x.fillRect(t*w,h-10-((p-40)%36+36)%36/36*(h-20),4,4);}}
        if(tap){x.fillStyle=COL.lead;for(const q of R.L)x.fillRect(q[0]/len*w,h/2-10,4,20);}x.fillStyle="#F2F1EC";x.fillRect(Math.max(0,n/len)*w,0,2,h);
        D.m.textContent=n<0?"Count-in "+Math.ceil(-n/spb):fresh?"I'm listening. Tap Done when you're through.":"Bar "+Math.min(REC.bars,Math.floor(n/spb/per)+1)+" of "+REC.bars+", beat "+(Math.floor(n/spb)%per+1);
        if(R.fin||n>len+(tap?.05:.3))return ok();requestAnimationFrame(loop);};loop();});
    if(R.dead)return;halt();
    if(tap){REC.run=null;if(R.cur)R.L.push(R.cur);took(R.L.map(n=>typeof n[1]==="string"?[n[0]/spb,n[1],n[2]]:[n[0]/spb,n[1],n[2]/spb,n[3]]),true);return;}
    const sr=ctx.sampleRate,all=node.all(),base=node.base(),lat=.02+(ctx.outputLatency||0)+(ctx.baseLatency||0);node.off();REC.run=null;const from=Math.max(0,Math.floor((T0-base+(fresh?0:lat)-(isS||fresh?0:.12))*sr)),cut=all.slice(from,isS?from+Math.floor(len*sr):undefined);
    if(isS)addSample(cut,sr,"",REC.bars);else analyse(cut,sr,true,fresh?0:.12);}
  catch(e){console.error(e);if(node)node.off();REC.run=null;halt();sess("playback");if(D)view(micText(e));}}
function analyse(x,sr,inTime,lead=0){const k=REC.kind,spb=cur?60/comp.song.bpm:.6;let pk=0;for(let i=0;i<x.length;i+=7)pk=Math.max(pk,Math.abs(x[i]));if(pk<.004){view("Almost no sound came in. Get closer to the mic and try again.");return;}let L;
  if(k==="drums")L=HUM.beats(HUM.hits(x,sr).map(o=>[o[0]-lead,o[1],o[2]]),spb,inTime);
  else{L=HUM.notes(x,sr).map(o=>[o[0]-lead,o[1],o[2],o[3]]);if(k==="chords"&&L.length<2){const h=HUM.hits(x,sr);if(h.length>L.length)L=h.map((o,i)=>[o[0]-lead,60,h[i+1]?Math.min(1,h[i+1][0]-o[0]):.8,o[2]]);}
    if(k!=="new")L=HUM.beats(L,spb,inTime).map(n=>[n[0],n[1],n[2]/spb,n[3]]);}
  took(L,false);}
function took(L,abs){const k=REC.kind,fresh=k==="new",rd=v=>Math.round(v*1000)/1000;L=L.map(n=>n.map(v=>typeof v==="number"?rd(v):v));if(!fresh)L=L.filter(n=>n[0]>-.6&&n[0]<REC.bars*comp.song.beats-.1);
  if(!L.length||(fresh&&L.length<3)){view(abs?"No taps came in. Try again.":"I couldn't hear clear notes. Hum a bit louder, “da da da” works best.");return;}D.res=L;
  if(!fresh){const s=cur.song,o=(s.stems||{})[k]||{},inst=D.inst||o.inst;s.stems={...(s.stems||{}),[k]:{bars:REC.bars,notes:L,where:o.where||"all",...(k!=="drums"&&inst?{inst}:{}),...(abs?{abs:1}:{})}};D.changed=true;recompose("0");}
  view(L.length+(k==="drums"||k==="chords"?" hits":" notes")+" caught."+(fresh?"":" This is how it sits in the beat."));}
async function decode(f){await audio();const b=await ctx.decodeAudioData(await f.arrayBuffer()),x=new Float32Array(b.length);for(let c=0;c<b.numberOfChannels;c++){const y=b.getChannelData(c);for(let i=0;i<x.length;i++)x[i]+=y[i]/b.numberOfChannels;}return[x,b.sampleRate];}
async function fromFile(f){view("Reading the sound…");try{let[x,sr]=await decode(f);if(!D)return;x=HUM.trim(x.length>sr*40?x.slice(0,sr*40):x,sr);
    if(REC.kind==="smp"){const bar=60/comp.song.bpm*comp.song.beats,nat=x.length/sr,b=[1,2,4,8].reduce((a,q)=>Math.abs(Math.log(nat/(q*bar)))<Math.abs(Math.log(nat/(a*bar)))?q:a,1);addSample(x,sr,f.name.replace(/\.[^.]+$/,"").slice(0,24),b);return;}
    if(REC.kind!=="new"){const n=x.length/sr/(60/comp.song.bpm*comp.song.beats);REC.bars=n>4.6?8:n>2.3?4:n>1.15?2:1;}analyse(x,sr,false);}
  catch(e){console.error(e);if(D)view("I can't read this file. Try an MP3, M4A or WAV.");}}
async function addSample(x,sr,name,bars){x=x.slice(0,sr*20);let pk=0;for(const v of x)pk=Math.max(pk,Math.abs(v));if(pk<.004){view("Almost no sound came in. Try again.");return;}
  const g=.45/pk;x=x.map(v=>v*g);const id=Date.now().toString(36),o={id,name:name||"Sound "+((cur.song.samples||[]).length+1),mode:"loop",bars,dur:x.length/sr,fit:1};ENG.SMP[id]={data:x,sr};cur.song.samples=[...(cur.song.samples||[]),o];D.changed=true;D.smp=o;D.fresh=true;let warn="";
  try{await idb("readwrite",s=>s.put({pcm:Int16Array.from(x,v=>Math.max(-1,Math.min(1,v))*32767),sr},id));}catch(e){warn="This sound only stays until you close the page.";}if(!D)return;recompose("0");view(warn);}
function smpOpts(msg){const o=D.smp,go=()=>{D.changed=!!D.fresh;recompose("0");};return[el("p",{className:"hint",textContent:msg||"It plays along with the beat. Set its volume in the track list."}),
  el("div",{className:"mk-opt"},fld("When?",sel(o.mode,[["loop","As a loop"],["hit","Start of each part"]],v=>{o.mode=v;go();})),fld("Loop every",sel(o.bars,BARS,v=>{o.bars=+v;go();}))),
  el("div",{className:"mk-opt"},hearBtn(),big("Keep it",()=>close(true))),big("Remove",()=>{cur.song.samples=cur.song.samples.filter(q=>q!==o);D.changed=false;close(true);recompose();},"ghost")];}
async function hearNew(btn){await audio();await ENG.load(["vibes"],ctx,SAMPLES);const o=ctx.createGain();o.connect(mg);const L=D.res,b=ENG.bus(ctx,{space:.3,warmth:.4},o),t=ctx.currentTime+.1,s=12*Math.round((70-HUM.med(L.map(n=>n[1])))/12);
  for(const n of L)ENG.note(ctx,{i:"vibes",k:"pads",n:Math.round(n[1])+s,v:.6,d:n[2],p:0},t+n[0]-L[0][0],b);const end=L[L.length-1];setTimeout(()=>{btn.textContent="Listen";},(end[0]+end[2]-L[0][0])*1000+300);btn.textContent="Playing…";}
function makeNew(){const L=D.res,txt=(D.mood||U.text.value||"").trim();audio().catch(()=>{});close(true);const r=COMPOSER.fromHum(L,txt,rnd());add(r.song,true);note("Built around your melody.");U.deck.scrollIntoView({behavior:"smooth",block:"start"});}
/* a take or voice memo from the studio becomes the melody */
function fromAudio(x,sr){open("new");REC.mode="file";view("Listening to your take…");setTimeout(()=>{if(!D)return;const y=HUM.trim(x.slice(0,sr*30),sr);analyse(y,sr,false);if(D&&D.res)view(D.res.length+" notes found in your take. Pick a style, then make the beat.");else if(D)view("I couldn't find a clear melody in this take. A cappella or a hummed voice memo works best.");},60);}

/* ================= Screen ================= */
function ui(){const has=!!cur;[U.deck,U.useCard,U.trackCard].forEach(e=>e.hidden=!has);U.libCard.hidden=!lib.length;if(has){U.play.innerHTML=playing?ICON.pause:ICON.play;U.play.setAttribute("aria-label",playing?"Pause":"Play");
    U.title.textContent=cur.song.title;U.about.textContent=cur.song.about||"";U.time.firstChild.textContent=fmt(now())+" / "+fmt(comp.dur);U.time.lastChild.textContent=Math.round(comp.song.bpm)+" BPM";U.bpm.value=comp.song.bpm;
    const s=SG.song();U.rap.textContent=s?"Rap “"+(s.title.length>22?s.title.slice(0,21)+"…":s.title)+"” on it":"Perform lyrics on it";}
  U.list.replaceChildren(...lib.map(b=>{const t=el("button",{type:"button",onclick:()=>{note("");U.did.textContent="";U.undo.hidden=true;loadOwn([b]).then(()=>use(b,true));}},b.song.title,el("small",{textContent:(b.song.about||"")+" · "+Math.round(b.song.bpm)+" BPM"}));
    const x=el("button",{type:"button",className:"x",textContent:"Delete",onclick:()=>{if(!x.dataset.s){x.dataset.s=1;x.textContent="Sure?";setTimeout(()=>{x.dataset.s="";x.textContent="Delete";},2500);return;}lib=lib.filter(q=>q!==b);store();if(cur===b){halt();cur=null;comp=null;if(lib[0]){use(lib[0]);return;}}ui();}});x.setAttribute("aria-label","Delete "+b.song.title);return el("div",{className:cur===b?"on":""},t,x);}));}
function build(root){const b=(t,c,fn)=>el("button",{type:"button",className:"btn "+c,textContent:t,onclick:fn}),card=(l,...c)=>{const s=el("section",{className:"glass card"},...c);s.setAttribute("aria-label",l);return s;},cap=t=>el("div",{className:"cap",textContent:t});
  const chips=(L,fn)=>el("div",{className:"mk-scroll"},...L.map(t=>el("span",{className:"chip"},el("button",{type:"button",textContent:t,onclick:()=>fn(t)}))));
  U.text=el("textarea",{id:"mkText",placeholder:"e.g. dark trap with piano, 142 BPM, or SZA type beat"});U.text.setAttribute("aria-label","Describe your beat");U.text.onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();create();}};
  U.say=el("p",{className:"mk-say"});U.say.setAttribute("aria-live","polite");const spk=b("Speak","ghost");
  U.title=el("h2",{className:"mk-title"});U.about=el("p",{className:"hint"});U.note=el("p",{className:"mk-say",hidden:true});U.note.setAttribute("aria-live","polite");
  U.roll=el("canvas",{className:"mk-roll"});U.roll.setAttribute("aria-label","Notes of the beat, tap to jump");U.roll.onclick=e=>{const r=U.roll.getBoundingClientRect(),w=playing;halt();pos=(e.clientX-r.left)/r.width*comp.dur;ui();draw();if(w)start();};
  U.play=el("button",{type:"button",className:"mk-play",onclick:toggle});U.time=el("span",{className:"mk-time"},el("span",{textContent:"0:00"}),el("small"));
  const len=sel(secs,[[60,"1 min"],[120,"2 min"],[180,"3 min"]],v=>{secs=+v;recompose("0");});len.setAttribute("aria-label","Length");
  U.bpm=el("input",{type:"range",className:"mk-r",min:60,max:170,step:1,oninput:e=>{U.time.lastChild.textContent=e.target.value+" BPM";},onchange:e=>{cur.song.bpm=+e.target.value;recompose();}});U.bpm.setAttribute("aria-label","Tempo");
  U.edit=el("input",{type:"text",id:"mkEdit",placeholder:"Change something: slower, darker, with guitar…"});U.edit.setAttribute("aria-label","Change the beat");U.edit.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();changeWith();}};
  U.did=el("p",{className:"mk-say"});U.did.setAttribute("aria-live","polite");U.undo=b("Undo","ghost",()=>{if(!prev)return;cur.song=prev;prev=null;U.undo.hidden=true;U.did.textContent="Back to how it was.";recompose();});U.undo.hidden=true;
  U.deck=card("Your beat",el("div",{},U.title,U.about),U.note,U.roll,el("div",{className:"mk-tr"},U.play,U.time,el("span",{style:"flex:1"}),len),el("div",{},cap("Tempo"),U.bpm),
    el("div",{className:"findrow"},U.edit,b("Change","",()=>changeWith())),chips(["Darker","Happier","Slower","Faster","As drill","As lo-fi","808 bass","New melody","New chords","No melody"],t=>changeWith(t)),
    el("div",{className:"row",style:"justify-content:flex-start"},b("Another version","ghost",another),U.undo),U.did);
  U.rap=b("Perform lyrics on it","big",()=>perform("session"));U.omsg=el("p",{className:"mk-say"});U.fill=el("i");U.bar=el("div",{className:"meter",hidden:true},U.fill);const free=b("Freestyle on it","ghost",()=>perform("free")),st=b("Open in Studio","ghost",()=>out("studio")),m=b("Save MP3","ghost",()=>out("mp3"));U.outs=[st,m,free,U.rap];
  const acts=el("div",{className:"acts"},U.rap,free,st,m);U.useCard=card("Use your beat",cap("Use your beat"),acts,U.bar,U.omsg);m.style.gridColumn="1/-1";
  U.tracks=el("div");U.trackCard=card("Tracks",cap("Tracks"),el("p",{className:"hint",textContent:"Play any part yourself. Crooked notes slide into key."}),U.tracks,b("Add your own sound","ghost",()=>open("smp")));
  U.list=el("div",{className:"mk-list"});U.libCard=card("Your beats",cap("Your beats"),U.list);
  U.dbox=el("div",{className:"mk-d"});U.dlg=el("dialog",{id:"mkDlg"},U.dbox);U.dlg.setAttribute("aria-label","Play it yourself");U.dlg.addEventListener("cancel",e=>{e.preventDefault();close(false);});document.body.append(U.dlg);
  const lic=el("a",{href:SAMPLES+"LICENSE-GeneralUser-GS.txt",target:"_blank",rel:"noopener",textContent:"GeneralUser GS"});
  root.replaceChildren(card("Describe your beat",el("label",{className:"cap",htmlFor:"mkText",textContent:"What should it sound like?"}),U.text,chips(["Surprise me",...Object.values(COMPOSER.STYLES).map(s=>s.n)],t=>t==="Surprise me"?surprise():create(t)),
      el("div",{className:"acts"},b("Make the beat","big",()=>create()),spk,b("Hum a melody","ghost",()=>open("new"))),U.say),
    U.deck,U.useCard,U.trackCard,U.libCard,el("p",{className:"mk-credit"},"Everything is made on this device. Instruments: ",lic," by S. Christian Collins, free to use in your own music, also when you sell it."));
  voice(spk,U.text);addEventListener("resize",()=>visible&&draw());}
return{render,create,surprise,fromAudio,
  init(root,bridge){if(inited)return;inited=true;SG=bridge;build(root);loadOwn(lib).then(tracks);if(lib[0])use(lib[0]);else ui();},
  enter(){visible=true;ui();requestAnimationFrame(draw);},
  leave(){visible=false;if(talk)talk.stop();if(U.dlg&&U.dlg.open)close(false);if(playing){halt();ui();}},
  focus(){U.text.focus();},hum(){open("new");},
  edit(b){if(!b)return;const k=JSON.stringify(b.song),h=lib.find(x=>JSON.stringify(x.song)===k&&x.seed===b.seed);if(h)use(h);else add(copy(b.song),false,b.seed);},
  _t:{get cur(){return cur;},get comp(){return comp;},get playing(){return playing;},REC,get D(){return D;}}};
})();
