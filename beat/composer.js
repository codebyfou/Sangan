/* Composer: turns words or a hummed melody into a score for engine.js.
   Rules and chance only: no AI service, no key, no cost, works offline. Understands English and German.
   Artist names are read the way "type beat" searches use them: they pick a style, mood and tempo. No melody or title is copied. */
const COMPOSER=(()=>{
const NN=["C","Db","D","Eb","E","F","Gb","G","Ab","A","Bb","B"];
const rng=s=>{let a=s>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};
const mod=n=>((n%12)+12)%12,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const PCS={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const shift=(sym,n)=>sym.replace(/(^|\/|\s)([A-G])([#b]?)/g,(m,p,l,a)=>p+NN[mod(PCS[l]+(a==="#"?1:a==="b"?-1:0)+n)]);

/* ---------- Styles. Chords are written in C and moved to the key later. min/maj = progression pools. */
const POOL={
  trapMin:["Cm|Ab|Eb|Bb","Cm|Cm|Ab|Bb","Cm|Ab|Fm|G","Cm|Fm|Ab|G","Cm|Eb|Ab|Bb"],
  darkMin:["Cm|Cm|Ab|G","Cm|Db|Cm|Bbm","Cm|Fm|Db|G","Cm|Ab|Cm|G","Cm|Cm|Db|Db"],
  soulMin:["Fm9|Bb13|Ebmaj9|Abmaj9","Cm9|Fm9|Abmaj9|G7alt","Abmaj9|Gm7|Cm9|Bb13","Abmaj9|G7alt|Cm9|Ebmaj9","Dm7b5|G7alt|Cm9|Cm9"],
  soulMaj:["Cmaj9|Am9|Dm9|G13","Fmaj9|Em7|Dm9|Cmaj9","Fmaj9|E7alt|Am9|C9","Dm9|G13|Cmaj9|A7alt","Fmaj9|Fm6|Em7|Am9"],
  popMin:["Cm|Ab|Eb|Bb","Ab|Bb|Cm|Eb","Cm|Bb|Ab|Bb","Fm|Cm|Ab|Bb"],
  popMaj:["C|G|Am|F","F|G|Am|C","C|Am|F|G","F|C|G|Am"],
  clubMin:["Cm9|Abmaj7|Fm9|Gm7","Cm7|Bb|Abmaj7|Bb","Fm9|Cm9|Abmaj9|Gm7","Cm9|Cm9|Abmaj9|Bb"],
  latinMin:["Cm|Ab|Eb|Bb","Cm|Fm|G|Cm","Cm|Bb|Ab|G","Ab|Eb|Bb|Cm"]};
const STYLES={
  trap:{n:"Trap",re:/\btrap\w*|\brage\b/,bpm:[136,150],drums:"trap",kit:"elec",bass:["synthbass","808"],chords:[["piano","sustain"],["strings","sustain"],["nylon","arp"],["vibes","arp"]],lead:["vibes","flute","piano"],pad:"pad",min:"trapMin",maj:"popMaj",mode:"min",swing:0,space:.45,warmth:.35,energy:.7,dens:.5},
  drill:{n:"Drill",re:/\bdrill\b/,bpm:[140,146],drums:"drill",kit:"elec",bass:["synthbass","slide"],chords:[["strings","sustain"],["piano","arp"]],lead:["piano","strings","flute"],pad:"strings",min:"darkMin",maj:"popMaj",mode:"min",swing:0,space:.5,warmth:.3,energy:.75,dens:.5},
  boombap:{n:"Boom bap",re:/\bboom\s?-?bap\b|\b90'?s\b|old\s?-?school|oldschool|east coast|hip\s?-?hop/,bpm:[86,94],drums:"boombap",kit:"kit",bass:["ebass","two"],chords:[["rhodes","charleston"],["piano","lofi"]],lead:["sax","trumpet","vibes"],pad:null,min:"soulMin",maj:"soulMaj",mode:"min",swing:.45,space:.25,warmth:.7,energy:.65,crackle:.4,dens:.55},
  lofi:{n:"Lo-fi",re:/\blo-?\s?fi\b|\bstudy\b|lernen/,bpm:[72,84],drums:"lofi",kit:"kit",bass:["ebass","sub"],chords:[["rhodes","lofi"],["guitar","ballad"]],lead:["guitar","flute","vibes"],pad:"pad",min:"soulMin",maj:"soulMaj",mode:"maj",swing:.55,space:.4,warmth:.85,energy:.45,crackle:.6,dens:.45},
  neosoul:{n:"Neo soul",re:/neo\s?-?soul|\bsoul\w*|gospel/,bpm:[74,92],drums:"hiphop",kit:"kit",bass:["ebass","two"],chords:[["rhodes","comp"],["rhodes","charleston"],["guitar","charleston"]],lead:["guitar","sax","flute"],pad:null,min:"soulMin",maj:"soulMaj",mode:"maj",swing:.5,space:.35,warmth:.7,energy:.5,dens:.55},
  rnb:{n:"R&B",re:/\br\s?(&|n|'n'|and|und)\s?b\b/,bpm:[66,82],drums:"rnb",kit:"elec",bass:["synthbass","sub"],chords:[["rhodes","sustain"],["guitar","arp"],["piano","ballad"]],lead:["guitar","vibes","flute"],pad:"pad",min:"soulMin",maj:"soulMaj",mode:"min",swing:.2,space:.55,warmth:.6,energy:.45,dens:.45},
  jazzrap:{n:"Jazz rap",re:/jazz\w*/,bpm:[84,96],drums:"hiphop",kit:"jazz",bass:["bass","walking"],chords:[["piano","comp"],["rhodes","charleston"]],lead:["trumpet","sax","vibes"],pad:null,min:"soulMin",maj:"soulMaj",mode:"min",swing:.7,space:.3,warmth:.55,energy:.55,crackle:.25,dens:.65},
  afro:{n:"Afrobeats",re:/\bafro\w*|amapiano/,bpm:[100,110],drums:"afro",kit:"elec",bass:["synthbass","bossa"],chords:[["guitar","offbeat"],["rhodes","bossa"],["piano","offbeat"]],lead:["guitar","flute","sax"],pad:"pad",min:"popMin",maj:"popMaj",mode:"maj",swing:0,space:.35,warmth:.45,energy:.6,dens:.6},
  dancehall:{n:"Dancehall",re:/dance\s?hall|reggae\b/,bpm:[94,106],drums:"dancehall",kit:"elec",bass:["synthbass","808"],chords:[["organ","offbeat"],["piano","offbeat"],["nylon","offbeat"]],lead:["flute","vibes"],pad:"pad",min:"latinMin",maj:"popMaj",mode:"min",swing:0,space:.35,warmth:.4,energy:.65,dens:.5},
  reggaeton:{n:"Reggaeton",re:/reg+ae?ton|dembow|latin\w*|latino/,bpm:[90,98],drums:"reggaeton",kit:"elec",bass:["synthbass","sub"],chords:[["nylon","arp"],["piano","quarters"],["pad","sustain"]],lead:["nylon","flute","vibes"],pad:"pad",min:"latinMin",maj:"popMaj",mode:"min",swing:0,space:.4,warmth:.4,energy:.65,dens:.55},
  jersey:{n:"Jersey club",re:/jersey|\bclub\b/,bpm:[136,144],drums:"jersey",kit:"elec",bass:["synthbass","pulse"],chords:[["vibes","offbeat"],["pad","sustain"],["piano","quarters"]],lead:["vibes","flute"],pad:"pad",min:"clubMin",maj:"popMaj",mode:"min",swing:0,space:.4,warmth:.3,energy:.8,dens:.6},
  house:{n:"House",re:/\bhouse\b|techno|elektro|electronic|\bedm\b/,bpm:[120,126],drums:"house",kit:"elec",bass:["synthbass","offbeat"],chords:[["organ","offbeat"],["rhodes","offbeat"],["piano","offbeat"]],lead:["vibes","sax","piano"],pad:"pad",min:"clubMin",maj:"popMaj",mode:"min",swing:0,space:.4,warmth:.4,energy:.75,dens:.5},
  pop:{n:"Pop",re:/\bpop\b|\brock\b|\bballad\w*|ballade/,bpm:[92,116],drums:"rock",kit:"kit",bass:["ebass","pulse"],chords:[["piano","quarters"],["guitar","arp"],["piano","sustain"]],lead:["guitar","piano","strings"],pad:"strings",min:"popMin",maj:"popMaj",mode:"maj",swing:0,space:.4,warmth:.35,energy:.6,dens:.6},
  funk:{n:"Funk",re:/\bfunk\w*|disco|groovy/,bpm:[98,112],drums:"funk",kit:"kit",bass:["ebass","bossa"],chords:[["guitar","offbeat"],["rhodes","comp"],["organ","charleston"]],lead:["sax","trumpet"],pad:null,min:"clubMin",maj:"soulMaj",mode:"min",swing:.15,space:.2,warmth:.45,energy:.75,dens:.6}};
/* moods bend a style */
const MOODS={
  dark:{n:"dark",re:/\bdark\w*|dunk(?:el|l)\w*|düster\w*|duester\w*|evil|creepy|mystery|haunted|gothic/,mode:"min",pool:"darkMin",tempo:-.1,energy:.05,space:.1},
  sad:{n:"sad",re:/\bsad\b|traurig\w*|heartbreak|herzschmerz|melanchol\w*|emotional|lonely|einsam/,mode:"min",tempo:-.5,energy:-.12,space:.15,warmth:.1},
  chill:{n:"chill",re:/chill\w*|relax\w*|entspannt\w*|ruhig\w*|smooth|laid\s?back|calm|soft|sanft|weich/,tempo:-.5,energy:-.12,warmth:.15},
  hard:{n:"hard",re:/\bhard\b|\bhart\b|harte\w*|aggress\w*|angry|wütend|heavy|banger|brutal|street/,mode:"min",tempo:.35,energy:.2,warmth:-.1},
  happy:{n:"happy",re:/happy|fröhlich\w*|froh\b|sommer\w*|summer|sunny|sonnig\w*|upbeat|feel\s?good|gute laune|bouncy|uplifting/,mode:"maj",tempo:.4,energy:.12,warmth:-.05},
  dreamy:{n:"dreamy",re:/dream\w*|traum\w*|verträumt\w*|ambient|spacey|cloud\w*|ethereal|schweb\w*/,tempo:-.3,space:.3,energy:-.1,pad:"pad"},
  epic:{n:"epic",re:/epic|episch\w*|cinematic|kino\w*|orchest\w*|film/,mode:"min",space:.2,energy:.15,chords:["strings","sustain"],pad:"strings"},
  love:{n:"romantic",re:/\blove\b|liebe\w*|romant\w*|sexy|sensual|sinnlich/,tempo:-.3,warmth:.15},
  night:{n:"late night",re:/night|nacht\w*|midnight|mitternacht|\buhr\b/,mode:"min",tempo:-.2,space:.1}};
const INS=[["rhodes",/rhodes|e-?piano|electric piano|keys\b/],["piano",/piano\b|klavier\w*/],["nylon",/nylon\w*|spanish guitar|akustik\w*|acoustic guitar/],["guitar",/guitar\w*|gitarre\w*/],["strings",/strings?\b|streicher\w*|violin\w*|geige\w*/],["organ",/organ\b|orgel\w*/],["vibes",/\bbells?\b|glocke\w*|vibra\w*|\bvibes\b/],["flute",/flute\w*|flöte\w*/],["trumpet",/trumpet\w*|trompete\w*|\bhorns?\b|\bbrass\b/],["sax",/\bsax\w*/],["clarinet",/clarinet\w*|klarinette\w*/],["cello",/cello\w*/],["pad",/\bpads?\b|fläche\w*/]];
const INAME={rhodes:"Rhodes",piano:"piano",nylon:"nylon guitar",guitar:"guitar",strings:"strings",organ:"organ",vibes:"bells",flute:"flute",trumpet:"trumpet",sax:"sax",clarinet:"clarinet",cello:"cello",pad:"pad",bass:"upright bass",ebass:"electric bass",synthbass:"synth bass"};
const LEADS=["vibes","trumpet","sax","flute","clarinet","cello","guitar","nylon","piano","rhodes","organ","strings"],COMPS=["rhodes","piano","guitar","nylon","organ","vibes","strings","pad"];
/* what people mean when they search "… type beat" */
const ARTISTS={"sza":"rnb chill","drake":"trap night","travis scott":"trap dark dreamy","future":"trap dark","metro boomin":"trap dark","playboi carti":"trap hard","carti":"trap hard","lil baby":"trap","gunna":"trap chill guitar","young thug":"trap","juice wrld":"trap sad guitar","lil uzi":"trap happy","21 savage":"trap dark","pop smoke":"drill hard","central cee":"drill","headie one":"drill dark","ice spice":"drill happy","fivio":"drill hard","j dilla":"lofi neosoul","dilla":"lofi","nujabes":"lofi jazz","kendrick":"boombap","j cole":"boombap chill","j. cole":"boombap chill","nas":"boombap","mf doom":"boombap","wu tang":"boombap dark","joey badass":"boombap","mac miller":"jazz chill","tyler the creator":"neo soul dreamy","frank ocean":"rnb dreamy","brent faiyaz":"rnb dark","summer walker":"rnb love","bryson tiller":"rnb night","the weeknd":"rnb dark","partynextdoor":"rnb night","erykah badu":"neo soul","dangelo":"neo soul","d'angelo":"neo soul","anderson paak":"funk","daniel caesar":"rnb love guitar","giveon":"rnb sad","kaytranada":"house","disclosure":"house","burna boy":"afro","wizkid":"afro chill","tems":"afro chill","rema":"afro","asake":"afro","bad bunny":"reggaeton","karol g":"reggaeton","rauw alejandro":"reggaeton","popcaan":"dancehall","vybz kartel":"dancehall","sean paul":"dancehall happy","billie eilish":"pop dark","joji":"lofi sad","post malone":"trap sad guitar","dua lipa":"funk happy","raf camora":"dancehall dark","bonez":"dancehall","capital bra":"trap","haftbefehl":"trap hard","ufo361":"trap","luciano":"drill","apache 207":"house","cro":"pop chill happy","sido":"boombap","kool savas":"boombap hard","peter fox":"dancehall happy","trettmann":"dancehall night","makko":"trap sad"};
const TITLES={dark:["Black Water","No Streetlight","Cold Chrome","Under The Bridge"],sad:["Last Train","Empty Room","Blue Letter","Rain Check"],chill:["Slow Tide","Window Seat","Soft Focus","Low Sun"],hard:["Steel Teeth","Concrete","Full Voltage","Knuckles"],happy:["Open Roof","Lemon Sky","Good News","First Warm Day"],dreamy:["Silver Haze","Cloud Room","Half Asleep","Glass Lake"],epic:["Long Shadow","The Gate","Iron Sky","Last Scene"],love:["Close Up","Warm Hands","Your Side","Second Glance"],night:["3 AM Taxi","Night Swim","Neon Rain","After Hours"],any:["Silver Line","Water Glass","Chrome River","Soft Machine","Side Street","New Weather","Milk Glass","Paper Moon"]};

const norm=t=>" "+String(t||"").toLowerCase().replace(/[’`]/g,"'").replace(/[,;:!?"“”„]/g," ").replace(/\s+/g," ").trim()+" ";
const NO="(?:without|no|remove|minus|ohne|kein\\w*|weg mit)\\s+(?:the |a |any |den |die |das |dem |der )?";
function keyIn(t){let m=t.match(/\b([a-h])\s?(#|b|is|es|s|-?flat|-?sharp)?[\s-]*(minor|major|moll|dur)\b/);if(!m)return null;
  const ger=/moll|dur/.test(m[3]);let r={c:0,d:2,e:4,f:5,g:7,a:9,b:ger?10:11,h:11}[m[1]];const a=m[2]||"";if(/#|^is|sharp/.test(a))r++;else if(a)r--;
  return{root:mod(r),mode:/minor|moll/.test(m[3])?"min":"maj"};}
const bpmIn=t=>{const m=t.match(/\b(\d{2,3})\s?-?(?:bpm|beats per minute|schläge)/);return m?clamp(+m[1],50,180):null;};
/* read words: which style, moods, instruments, tempo, key */
function read(text){let t=norm(text),artist=null;
  for(const a of Object.keys(ARTISTS).sort((x,y)=>y.length-x.length))if(t.includes(" "+a+" ")){artist=a;t=t.replace(" "+a+" "," ")+norm(ARTISTS[a]);break;}
  const no=[],strip=new RegExp(NO+"(\\S+(?: guitar| piano| bass)?)","g");t=t.replace(strip,(m,w)=>{no.push(" "+w+" ");return" ";});
  let style=null,at=1e9;for(const k in STYLES){const m=t.match(STYLES[k].re);if(m&&(m.index<at)){style=k;at=m.index;}}
  const moods=Object.keys(MOODS).filter(k=>MOODS[k].re.test(t)),find=s=>INS.filter(([,re])=>re.test(s)).map(x=>x[0]);
  let ins=find(t);if(ins.includes("nylon"))ins=ins.filter(x=>x!=="guitar");if(ins.includes("rhodes"))ins=ins.filter(x=>x!=="piano");
  return{t,artist,style,moods,ins,no:no.join(""),noIns:find(no.join("")),bpm:bpmIn(t),key:keyIn(t),rain:/\brain|regen|regnet/.test(t),vinyl:/vinyl|crackle|knister\w*|dusty|tape\b/.test(t)};}

/* ---------- Harmony and melody */
const bars8=p=>{const a=p.split("|");return a.length>=8?a.slice(0,8):a.concat(a);};
const pick=(a,R)=>a[Math.floor(R()*a.length)];
const PENTA={min:[0,3,5,7,10],maj:[0,2,4,7,9]};
/* two-bar rhythms: [beat, length] */
const CELLS={low:[[[0,1.5],[1.5,2],[4,3]],[[.5,1],[1.5,2.5],[5.5,1.5]],[[0,3],[3,1],[4,3.5]],[[1,1],[2,2],[4.5,2.5]]],
  mid:[[[0,.75],[.75,.75],[1.5,1.5],[3,1],[4,2.5]],[[0,1],[1,.5],[1.5,1.5],[4,1],[5,.5],[5.5,2]],[[.5,.5],[1,.5],[1.5,1.5],[3.5,.5],[4,2.5]],[[0,1.5],[1.5,.5],[2,2],[4.5,.5],[5,.5],[5.5,2]]],
  high:[[[0,.5],[.5,.5],[1.5,.5],[2,1],[3,.5],[3.5,.5],[4,1.5],[6,1.5]],[[0,.75],[.75,.75],[1.5,.5],[2,.5],[2.5,1.5],[4.5,.5],[5,.5],[5.5,1.5],[7,1]],[[.5,.5],[1,.5],[1.5,1],[3,.5],[3.5,1],[5,.5],[5.5,.5],[6,1.5]]]};
const NM=n=>NN[mod(n)]+(Math.floor(n/12)-1);
function melody(chords,root,mode,dens,R,center=74){
  const sc=PENTA[mode].map(x=>mod(x+root)),lad=[];for(let n=center-12;n<=center+13;n++)if(sc.includes(mod(n)))lad.push(n);
  const set=dens<.4?CELLS.low:dens<.6?(R()<.35?CELLS.low:CELLS.mid):(R()<.4?CELLS.mid:CELLS.high),cell=pick(set,R),end=pick(CELLS.low,R);
  let i=Math.floor(lad.length/2)+Math.floor(R()*3)-1;const walk=c=>{let k=i;return c.map(()=>{const v=k;const d=pick([-2,-1,-1,1,1,2,0],R);k+=d;if(k<1)k=2;if(k>lad.length-2)k=lad.length-3;return v;});};
  const A=walk(cell),B=walk(end),out=[];
  for(let p=0;p<chords.length/2;p++){const last=p%4===3,c=last?end:cell,w=last?B:A,lift=p%4===2?1:0;
    c.forEach(([b,d],k)=>{const bar=p*2+Math.floor(b/4);if(bar>=chords.length)return;let n=lad[clamp(w[k]+lift,0,lad.length-1)];
      if(b%2===0||d>=1.5){const cs=chords[bar].split(" "),ch=ENG.chord(cs[b%4>=2&&cs[1]?1:0]);if(ch){const tones=ch.tones.slice(0,3).concat(0).map(x=>mod(x+ch.root));let bd=9,bn=n;for(let q=n-4;q<=n+4;q++)if(tones.includes(mod(q))&&Math.abs(q-n)<bd){bd=Math.abs(q-n);bn=q;}n=bn;}}
      out.push([bar+1,b%4+1,NM(n),d]);});}
  return out;}
const thin=(mel,R)=>mel.filter(n=>(n[0]-1)%4<2&&(n[1]===1||n[3]>=1.5||R()<.4)).map(n=>[n[0],n[1],n[2],n[3]]);
function sections(st,mode,root,pool,R,dens){const P=POOL[pool]||POOL[st[mode]],a=pick(P,R),b=pick(P.filter(x=>x!==a),R);
  const va=bars8(a).map(c=>shift(c,root)),vb=bars8(b).map(c=>shift(c,root)),mel=melody(vb,root,mode,dens,R);
  return[{name:"Hook",chords:vb,melody:mel},{name:"Verse",chords:va,melody:thin(melody(va,root,mode,Math.min(dens,.45),R,70),R)}];}
const FORM=["Verse","Hook","Verse","Verse","Hook"];

/* sound of a style: everything except harmony and melody */
function dress(song,key,r,R){const st=STYLES[key],ch=pick(st.chords,R);
  Object.assign(song,{style:key,beats:4,drums:st.drums,kit:st.kit,bass:{inst:st.bass[0],style:st.bass[1]},chords:{inst:ch[0],style:ch[1]},lead:[pick(st.lead.filter(x=>x!==ch[0]),R)||st.lead[0]],pad:st.pad===ch[0]?null:st.pad,swing:st.swing,space:st.space,warmth:st.warmth,energy:st.energy,crackle:st.crackle||0,rain:0,solo:false});
  let tempo=.5;for(const m of r.moods){const M=MOODS[m];tempo+=(M.tempo||0)*.8;for(const k of["space","warmth","energy"])song[k]=clamp(song[k]+(M[k]||0),0,1);if(M.chords&&!r.ins.length)song.chords={inst:M.chords[0],style:M.chords[1]};if(M.pad)song.pad=M.pad===song.chords.inst?null:M.pad;}
  song.bpm=r.bpm||Math.round(st.bpm[0]+(st.bpm[1]-st.bpm[0])*clamp(tempo+(R()-.5)*.3,0,1));
  instruments(song,r);if(r.rain)song.rain=.4;if(r.vinyl)song.crackle=.55;return song;}
function instruments(song,r){const did=[];
  for(const i of r.ins){if(i==="pad"){song.pad="pad";did.push("pad added");continue;}
    const lead=LEADS.includes(i)&&(!COMPS.includes(i)||/lead|melod/.test(r.t));if(lead){song.lead=[i];did.push(INAME[i]+" plays the melody");}
    else{const old=song.chords.inst;song.chords={inst:i,style:/guitar|nylon/.test(i)?"arp":i==="strings"||i==="pad"?"sustain":song.chords.style};if(song.lead[0]===i)song.lead=[old!==i&&LEADS.includes(old)?old:i==="vibes"?"flute":"vibes"];if(song.pad===i)song.pad=null;did.push(INAME[i]+" plays the chords");}}
  for(const i of r.noIns){if(song.pad===i){song.pad=null;did.push("no "+INAME[i]);}if(song.lead[0]===i){song.lead=[];did.push("no "+INAME[i]);}if(song.chords.inst===i){song.chords.inst=i==="rhodes"?"piano":"rhodes";did.push("no "+INAME[i]);}}
  const n=r.no;if(/drum|schlagzeug|percussion/.test(n)){song.drums="none";did.push("no drums");}if(/\b(bass|808)/.test(n)){song.bass={...song.bass,style:"none"};did.push("no bass");}
  if(/melod|lead/.test(n)){song.lead=[];did.push("no melody");}if(/\bpads?\b|fläche/.test(n)&&song.pad){song.pad=null;did.push("no pad");}if(/rain|regen/.test(n)){song.rain=0;did.push("no rain");}if(/vinyl|crackle|knister/.test(n)){song.crackle=0;did.push("no crackle");}if(/reverb|hall\b/.test(n)){song.space=.05;did.push("dry");}
  return did;}
const label=s=>{const m=(s.moods||[]).map(x=>MOODS[x]&&MOODS[x].n).filter(Boolean).slice(0,2);const n=[...m,STYLES[s.style]?STYLES[s.style].n:"beat"].join(" ");return n[0].toUpperCase()+n.slice(1);};
/* spell with sharps where musicians expect them (F# minor, not Gb minor) */
const SH=["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"],sharp=s=>(s.mode==="min"?[1,4,6,8,11]:[2,4,7,9,11]).includes(s.key);
const spell=(sym,s)=>sym.replace(/(^|\/|\s)([A-G])([#b]?)/g,(m,p,l,a)=>p+(sharp(s)?SH:NN)[mod(PCS[l]+(a==="#"?1:a==="b"?-1:0))]);
const keyName=s=>s.key==null?"":(sharp(s)?SH:NN)[s.key]+(s.mode==="min"?" minor":" major");
const about=s=>{s.sections.forEach(x=>{x.chords=x.chords.map(c=>spell(c,s));});s.about=label(s)+" · "+keyName(s);return s;};

/* ---------- Words -> song */
function make(text,seed=1){const R=rng(seed),r=read(text);let key=r.style,unsure=false;
  if(!key){unsure=!r.moods.length&&!r.ins.length&&!r.bpm&&!r.artist;key=r.moods.includes("hard")?"trap":r.moods.includes("happy")?"afro":r.moods.includes("epic")?"drill":r.moods.includes("dark")?"trap":r.moods.includes("love")||r.moods.includes("night")?"rnb":r.moods.includes("sad")?"rnb":"lofi";
    if(r.bpm&&r.bpm>=130&&!r.moods.length)key="trap";}
  const st=STYLES[key];let mode=r.key?r.key.mode:null,pool=null;for(const m of r.moods){if(!mode&&MOODS[m].mode)mode=MOODS[m].mode;if(MOODS[m].pool&&!/soul/.test(st.min))pool=MOODS[m].pool;}
  mode=mode||st.mode;if(mode==="maj")pool=null;pool=pool||st[mode];const root=r.key?r.key.root:pick(mode==="min"?[0,2,4,5,7,9,1,11]:[0,2,3,5,7,8,10],R);
  const song=dress({title:pick(TITLES[r.moods[0]]||TITLES.any,R),moods:r.moods},key,r,R);Object.assign(song,{key:root,mode,pool,dens:st.dens,sections:sections(st,mode,root,pool,R,st.dens),form:FORM});
  return{song:about(song),unsure,artist:r.artist};}

/* ---------- Hummed melody -> song. notes: [start s, pitch, length s, strength] */
function scaleOf(root,mode){return(mode==="min"?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11]).map(x=>mod(x+root));}
function findKey(L,prefer){let best=-1e9,out=[0,"min"];const last=L[L.length-1];for(const mode of["min","maj"])for(let k=0;k<12;k++){const sc=scaleOf(k,mode);let z=mode===prefer?.35:0;
    for(const n of L){const pc=mod(Math.round(n[1])),w=Math.min(1.2,n[2]);z+=sc.includes(pc)?w:-1.4*w;if(pc===k)z+=.35*w;if(pc===mod(k+7))z+=.12*w;if(pc===mod(k+(mode==="min"?3:4)))z+=.15*w;}
    if(mod(Math.round(last[1]))===k)z+=.5;if(z>best){best=z;out=[k,mode];}}return out;}
function harmonise(mel,n,root,mode,rich,R){const q=(a,b,c)=>rich?c:a;
  const C=mode==="min"?[[0,q("m","","m9"),0],[5,q("m","","m9"),0],[7,q("m","","m7"),-.3],[8,q("","","maj9"),0],[3,q("","","maj9"),0],[10,q("","","13"),0]]:[[0,q("","","maj9"),0],[2,q("m","","m9"),-.1],[4,q("m","","m7"),-.3],[5,q("","","maj9"),0],[7,q("","","13"),0],[9,q("m","","m9"),0]];
  const S=[];for(let b=0;b<n;b++)S.push(C.map(([d,qual,p],ci)=>{const c=ENG.chord(NN[mod(root+d)]+(qual[0]==="m"&&qual!=="maj9"?"m":"")),tr=[0,c.third,c.fifth].map(x=>mod(x+c.root));let z=p+R()*.35;
      for(const m of mel)if(m[0]===b+1){const w=Math.min(2,m[3])*(m[1]%1?.7:1)*(m[1]===1?1.4:1),pc=mod(m[2]);z+=tr.includes(pc)?w:-.45*w;}
      if(b%4===0&&ci===0)z+=.8;if(b===n-1&&(d===10||d===7))z+=.5;return z;}));
  let V=S[0].slice(),B=[];for(let b=1;b<n;b++){const nv=[],bk=[];for(let j=0;j<C.length;j++){let bv=-1e9,bi=0;for(let i=0;i<C.length;i++){const v=V[i]-(i===j?.7:0);if(v>bv){bv=v;bi=i;}}nv.push(bv+S[b][j]);bk.push(bi);}V=nv;B.push(bk);}
  let j=V.indexOf(Math.max(...V));const path=[j];for(let b=n-2;b>=0;b--){j=B[b][j];path.unshift(j);}return path.map(i=>NN[mod(root+C[i][0])]+C[i][1]);}
function fromHum(notes,text,seed=1){const R=rng(seed),r=read(text||""),key=r.style||(r.moods.includes("hard")||r.moods.includes("dark")?"trap":"lofi"),st=STYLES[key];
  let L=notes.map(n=>[n[0]-notes[0][0],n[1],n[2],n[3]]);const range=r.bpm?[r.bpm,r.bpm]:[st.bpm[0]-6,st.bpm[1]+6];
  let bpm=range[0],be=1e9;const mid=(range[0]+range[1])/2;for(let b=range[0];b<=range[1];b+=.5){const g=30/b;let e=0;for(const n of L){const q=n[0]/g;e+=(q-Math.round(q))**2;}e=e/L.length+.00006*(b-mid)**2;if(e<be){be=e;bpm=b;}}
  bpm=Math.round(bpm);const spb=60/bpm,gaps=L.slice(1).map((n,i)=>(n[0]-L[i][0])/spb),fine=gaps.filter(g=>g<.38).length>gaps.length*.25?.25:.5;
  const want=r.key?r.key.mode:r.moods.map(m=>MOODS[m].mode).find(Boolean)||st.mode;let[root,mode]=findKey(L,want);
  const sc=scaleOf(root,mode),near=p=>{const c=Math.round(p);if(sc.includes(mod(c)))return c;return sc.includes(mod(c+(p>c?1:-1)))?c+(p>c?1:-1):c+(p>c?-1:1);};
  const srt=L.map(n=>n[1]).sort((a,b)=>a-b),oct=12*Math.round((73-srt[srt.length>>1])/12);let tr=0;if(r.key&&r.key.mode===mode){tr=mod(r.key.root-root);if(tr>6)tr-=12;root=r.key.root;}
  let Q=L.map(n=>[Math.round(n[0]/spb/fine)*fine,near(n[1])+oct+tr,n[2]/spb]);Q=Q.filter((n,i)=>!Q[i+1]||Q[i+1][0]>n[0]);Q.forEach((n,i)=>{const nx=Q[i+1]?Q[i+1][0]:n[0]+4;n[2]=clamp(Math.round(n[2]*4)/4,.25,nx-n[0]);if(nx-n[0]-n[2]<.3)n[2]=nx-n[0];n[2]=Math.min(4,n[2]);});
  Q=Q.filter(n=>n[0]<32);const span=Q[Q.length-1][0]+.01,len=span<8?2:span<16?4:8,mel=[];for(let o=0;o<8;o+=len)for(const n of Q)mel.push([o+Math.floor(n[0]/4)+1,n[0]%4+1,n[1],n[2]]);
  const rich=/soul/.test(st[mode]||st.min);let ch=harmonise(mel,len===8?8:4,root,mode,rich,R);if(ch.length===4)ch=ch.concat(ch);
  const song=dress({title:pick(TITLES[r.moods[0]]||TITLES.any,R),moods:r.moods},key,{...r,bpm},R);
  Object.assign(song,{key:root,mode,pool:null,dens:st.dens,hummed:true,sections:[{name:"Hook",chords:ch,melody:mel},{name:"Verse",chords:ch,melody:mel.filter(n=>(n[0]-1)%8<2)}],form:["Hook","Verse","Hook","Verse","Hook"]});
  return{song:about(song)};}

/* ---------- Change a song with words. Returns what was done, or nothing if the words were not understood. */
function change(old,text,seed=1){const s=JSON.parse(JSON.stringify(old)),r=read(text),R=rng(seed),did=[],t=r.t;let st=STYLES[s.style]||STYLES.lofi;
  const move=n=>{n=mod(n);if(n>6)n-=12;if(!n)return;s.sections.forEach(x=>{x.chords=x.chords.map(c=>shift(c,n));x.melody.forEach(m=>{m[2]=typeof m[2]==="number"?m[2]+n:NM(pitch(m[2])+n);});});s.key=mod(s.key+n);};
  const redo=(chords,mel)=>{const secs=sections(st,s.mode,s.key,s.pool||st[s.mode],R,s.dens??st.dens);s.sections.forEach((x,i)=>{const y=secs[i]||secs[0];if(chords)x.chords=y.chords;if(mel)x.melody=chords?y.melody:(i?thin(melody(x.chords,s.key,s.mode,.4,R,70),R):melody(x.chords,s.key,s.mode,s.dens??st.dens,R));});if(mel)s.hummed=false;};
  if(r.style&&r.style!==s.style){const keep={bpm:s.bpm};const ins=r.ins;dress(s,r.style,{...r,ins:[],noIns:[],no:"",moods:s.moods||[]},R);st=STYLES[r.style];if(!r.bpm&&keep.bpm>=st.bpm[0]-6&&keep.bpm<=st.bpm[1]+6)s.bpm=keep.bpm;r.ins=ins;did.push("now "+st.n);}
  if(r.bpm){s.bpm=r.bpm;did.push(r.bpm+" BPM");}
  else if(/slow|langsam/.test(t)){s.bpm=Math.max(50,Math.round(s.bpm*(/bit|little|bisschen|etwas/.test(t)?.94:.88)));did.push(s.bpm+" BPM");}
  else if(/fast|quick|speed|schnell/.test(t)){s.bpm=Math.min(180,Math.round(s.bpm*(/bit|little|bisschen|etwas/.test(t)?1.06:1.12)));did.push(s.bpm+" BPM");}
  let mode=r.key?r.key.mode:null;for(const m of r.moods){const M=MOODS[m];if(!mode&&M.mode)mode=M.mode;for(const k of["space","warmth","energy"])s[k]=clamp((s[k]||0)+(M[k]||0),0,1);if(M.pad&&!s.pad)s.pad=M.pad;if(M.pool&&!s.hummed)s.pool=M.pool;did.push(M.n);}
  if(r.moods.length)s.moods=[...new Set([...r.moods,...(s.moods||[])])].filter(m=>!(r.moods.includes("happy")&&/dark|sad/.test(m))&&!(r.moods.some(q=>/dark|sad/.test(q))&&m==="happy")).slice(0,2);
  const newMode=mode&&mode!==s.mode&&!s.hummed;if(newMode){s.mode=mode;s.key=mod(s.key+(mode==="min"?-3:3));if(mode==="maj")s.pool=null;}
  if(newMode||(r.moods.includes("dark")&&!s.hummed))redo(true,true);
  if(r.key){move(r.key.root-s.key);did.push(keyName(s));}
  else if(/higher|höher|pitch up/.test(t)){move(2);did.push("up to "+keyName(s));}else if(/\blower|tiefer|pitch down/.test(t)){move(-2);did.push("down to "+keyName(s));}
  const nw="(?:new|other|different|another|neue\\w*|andere\\w*)\\s+";
  const nc=new RegExp(nw+"(?:chords?|akkorde?|harmon)").test(t),nm=new RegExp(nw+"(?:melod\\w*|lead)").test(t);if(nc||nm){redo(nc,nm||(nc&&!s.hummed));did.push(nc?"new chords":"new melody");}
  if(/simpl|less busy|einfacher|weniger melodie|less melody|sparse/.test(t)){s.sections.forEach(x=>x.melody=x.melody.filter((n,i)=>n[1]===1||n[3]>=1.5||i%3===0));did.push("simpler melody");}
  if(/more (?:reverb|space)|mehr (?:hall|raum)/.test(t)){s.space=clamp((s.space||0)+.25,0,1);did.push("more space");}
  if(/less (?:reverb|space)|weniger (?:hall|raum)|\bdry\b|trocken/.test(t)){s.space=clamp((s.space||0)-.3,0,1);did.push("less space");}
  if(/808/.test(t)&&!/808/.test(r.no)){s.bass={inst:"synthbass",style:"808"};did.push("808 bass");}
  if(/(?:with|add|mit|plus) (?:the |a )?(?:drums|schlagzeug|beat)/.test(t)&&s.drums==="none"){s.drums=st.drums;did.push("drums back");}
  if(r.rain){s.rain=.45;did.push("rain");}if(r.vinyl){s.crackle=.6;did.push("vinyl crackle");}
  did.push(...instruments(s,r));
  return{song:about(s),did:[...new Set(did)]};}
function pitch(p){const m=/^([A-G])(b?)(-?\d)$/.exec(p);return PCS[m[1]]-(m[2]?1:0)+12*(+m[3]+1);}
return{make,fromHum,change,read,label,keyName,STYLES,MOODS,INAME,NN};})();
