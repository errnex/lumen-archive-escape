import{ROOMS,ITEMS,PUZZLES,ENDINGS,createState,attempt,combine,useHint,chooseEnding,nextPuzzle,roomUnlocked,serialize,deserialize,puzzleById}from"./logic.js";
const cv=document.getElementById("game"),ctx=cv.getContext("2d");
const W=1280,H=720,shot=new URLSearchParams(location.search).get("shot");
let S=createState(),modal=null,input=null,selected=null,toast="",toastT=0,buttons=[];
const item=id=>ITEMS.find(i=>i.id===id);
function stage(n,room,secs){S=createState();S.solved=PUZZLES.slice(0,n).map(p=>p.id);
 S.inventory=[...new Set(PUZZLES.slice(0,n).map(p=>p.gives).filter(Boolean))];
 for(const r of["lit-torch","oiled-gear","grapple","brine","beam-lens","key-on-string","magnet-string","magnetic-grapple"]){
  const rec={ "lit-torch":["torch","battery"],"oiled-gear":["oil-can","gear"],"grapple":["rope","hook"],"brine":["salt","water-flask"],
   "beam-lens":["lit-torch","lens"],"key-on-string":["brass-key","string"],"magnet-string":["string","magnet"],"magnetic-grapple":["grapple","magnet"]}[r];
  if(rec.every(x=>S.inventory.includes(x))&&n>=5)S.inventory.push(r);}
 S.room=room;S.secondsLeft=secs;}
if(shot==="cover")stage(4,1,2304); else if(shot==="clock")stage(8,2,1980);
else if(shot==="mirror")stage(14,3,1512); else if(shot==="ending")stage(24,5,754);
else{const saved=deserialize(localStorage.getItem("lumen-keeper")||"");if(saved)S=saved;}
function save(){if(!shot)try{localStorage.setItem("lumen-keeper",serialize(S));}catch{}}
const rr=(x,y,w,h,r=14)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);};
const fill=(c,x,y,w,h,r=0)=>{ctx.fillStyle=c;if(r){rr(x,y,w,h,r);ctx.fill();}else ctx.fillRect(x,y,w,h);};
const circ=(c,x,y,r)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();};
function txt(t,x,y,size=20,c="#fff",align="center",bold=true){ctx.fillStyle=c;ctx.font=`${bold?800:500} ${size}px system-ui,sans-serif`;ctx.textAlign=align;ctx.textBaseline="middle";ctx.fillText(t,x,y);}
function btn(x,y,w,h,label,fn,bg="#2b1c10",fg="#ffe9c4",size=20){buttons.push({x,y,w,h,fn});fill(bg,x,y,w,h,12);ctx.strokeStyle="#c98a3d";ctx.lineWidth=2;rr(x,y,w,h,12);ctx.stroke();txt(label,x+w/2,y+h/2,size,fg);}
function glow(x,y,r,c="rgba(255,190,80,.35)"){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,"rgba(0,0,0,0)");ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();}
const HOT={1:[[1090,235],[780,455],[440,475],[1090,435],[640,245]],
2:[[300,260],[560,240],[820,260],[1040,240],[640,470]],
3:[[300,300],[560,470],[800,270],[1040,300],[640,430]],
4:[[300,280],[580,250],[830,450],[1060,280],[640,470]],
5:[[300,450],[520,280],[760,280],[1010,450]]};
function badge(x,y,p,big=false){const done=S.solved.includes(p.id),nxt=nextPuzzle(S),active=nxt&&nxt.id===p.id;
 const r=(big||active)?34:24;if(active){glow(x,y,90,"rgba(255,200,60,.55)");ctx.strokeStyle="#ffd34d";ctx.lineWidth=5;ctx.beginPath();ctx.arc(x,y,r+10+Math.sin(Date.now()/300)*3,0,7);ctx.stroke();}
 circ(done?"#22c55e":active?"#f59e0b":"#574433",x,y,r);ctx.strokeStyle="#fff7e0";ctx.lineWidth=3;ctx.stroke();
 txt(done?"✓":active?"🔓":"🔒",x,y+1,big?34:24,"#fff");
 buttons.push({x:x-r-8,y:y-r-8,w:2*r+16,h:2*r+16,fn:()=>openPuzzle(p)});}
function keeper(x,y,s=1){ctx.save();ctx.translate(x,y);ctx.scale(s,s);glow(0,-40,110,"rgba(255,180,80,.30)");
 circ("#f2c49b",0,-72,20);fill("#263238",-24,-98,48,14,6);fill("#7c2d3e",-24,-52,48,86,18);fill("#f2b04a",-24,-58,48,12,6); // coat+scarf
 ctx.strokeStyle="#7c2d3e";ctx.lineWidth=13;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(18,-38);ctx.lineTo(52,-8);ctx.stroke();
 circ("#ffd97a",58,-2,10);glow(58,-2,46,"rgba(255,210,110,.7)");ctx.restore();}
function books(x,y,w,h){const cols=["#e11d48","#2563eb","#16a34a","#f59e0b","#7c3aed","#0891b2","#db2777","#65a30d"];
 let bx=x;for(let i=0;bx<x+w-24;i++){const bw=22+(i*13)%18;fill(cols[i%8],bx,y+(i*7)%10,bw,h-(i*7)%10,3);fill("rgba(255,255,255,.75)",bx+4,y+14,bw-8,5,2);bx+=bw+4;}}
function room1(){ // warm reading room — cover
 const g=ctx.createLinearGradient(0,64,0,620);g.addColorStop(0,"#5a3418");g.addColorStop(1,"#2e1a0c");ctx.fillStyle=g;ctx.fillRect(0,64,W,556);
 fill("#3d2210",0,520,W,100);for(let i=0;i<14;i++)fill(i%2?"#472913":"#3a2010",i*96,520,94,100);
 // storm window left
 fill("#7c4a21",70,105,270,330,10);const wg=ctx.createLinearGradient(0,115,0,425);wg.addColorStop(0,"#164e7e");wg.addColorStop(1,"#0a2c4a");ctx.fillStyle=wg;rr(86,121,238,298,6);ctx.fill();
 circ("#e8f2ff",262,168,26);ctx.strokeStyle="rgba(190,225,255,.75)";ctx.lineWidth=3;
 for(let i=0;i<26;i++){const x=100+(i*47)%210,y=135+(i*61)%260;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-9,y+24);ctx.stroke();}
 ctx.strokeStyle="#7c4a21";ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(205,121);ctx.lineTo(205,419);ctx.moveTo(86,270);ctx.lineTo(324,270);ctx.stroke();
 // waves
 ctx.fillStyle="#0e5a7a";ctx.beginPath();ctx.moveTo(86,380);for(let x=86;x<=324;x+=20)ctx.lineTo(x,372+Math.sin(x/24)*12);ctx.lineTo(324,419);ctx.lineTo(86,419);ctx.fill();
 // painting lighthouse center (focal)
 glow(640,250,330,"rgba(255,190,90,.34)");fill("#8a5a24",462,92,356,318,8);fill("#f5c86b",474,104,332,294,4);
 const pg=ctx.createLinearGradient(0,110,0,392);pg.addColorStop(0,"#f7b267");pg.addColorStop(.55,"#c95d63");pg.addColorStop(1,"#274b73");ctx.fillStyle=pg;ctx.fillRect(486,116,308,270);
 circ("#ffe9a8",640,168,34); // sun/lamp
 ctx.fillStyle="rgba(255,240,170,.85)";ctx.beginPath();ctx.moveTo(640,168);ctx.lineTo(500,120);ctx.lineTo(500,215);ctx.fill();
 ctx.beginPath();ctx.moveTo(640,168);ctx.lineTo(786,118);ctx.lineTo(786,218);ctx.fill();
 for(let i=0;i<5;i++)fill(i%2?"#fff3d6":"#d64545",600,196+i*34,80,34,3);fill("#263238",592,178,96,20,4);
 ctx.fillStyle="#1d3a5f";ctx.beginPath();ctx.moveTo(486,340);for(let x=486;x<=794;x+=24)ctx.lineTo(x,332+Math.sin(x/28)*10);ctx.lineTo(794,386);ctx.lineTo(486,386);ctx.fill();
 // bookshelf saturated right + 4 labelled books
 fill("#4a2a12",936,88,308,432,10);fill("#2e1a0c",952,104,276,400,6);
 books(962,118,256,104);fill("#6b3f1a",952,230,276,12);
 const lab=[["SEA","#e11d48"],["STAR","#2563eb"],["TIDE","#16a34a"],["MOON","#f59e0b"]];
 lab.forEach(([t,c],i)=>{const x=972+i*62;fill(c,x,252,52,118,5);fill("#fff7e0",x+7,272,38,34,3);txt(t,x+26,289,11,"#332211");txt(["⚓","★","●","☾"][i],x+26,332,26,"#fff");});
 fill("#6b3f1a",952,378,276,12);books(962,398,256,92);
 // desk + green lamp
 fill("#6b3f1a",252,470,390,26,6);fill("#4a2a12",276,496,28,86);fill("#4a2a12",588,496,28,86);
 fill("#fff3d6",440,438,130,34,3);txt("★ ☾ ⚓ ●",505,455,22,"#7c2d12");
 ctx.strokeStyle="#1f2937";ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(345,470);ctx.lineTo(345,392);ctx.lineTo(385,368);ctx.stroke();
 ctx.fillStyle="#16a34a";ctx.beginPath();ctx.moveTo(351,368);ctx.lineTo(425,368);ctx.lineTo(407,330);ctx.lineTo(369,330);ctx.fill();glow(388,382,120,"rgba(120,255,170,.35)");
 keeper(205,500,1.05);
 // cabinet + gold padlock + keypad OPEN
 fill("#5a3418",664,420,252,162,10);ctx.strokeStyle="#c98a3d";ctx.lineWidth=4;rr(680,436,100,130,8);ctx.stroke();rr(796,436,100,130,8);ctx.stroke();
 fill("#111827",806,438,84,104,10);fill("#22c55e",816,448,64,34,6);txt("OPEN",848,466,19,"#052e16");
 for(let r=0;r<3;r++)for(let c=0;c<3;c++)circ("#374151",828+c*20,498+r*16,6);
 ctx.strokeStyle="#f5c542";ctx.lineWidth=9;ctx.beginPath();ctx.arc(728,496,17,Math.PI,0);ctx.stroke();fill("#f5c542",703,496,50,44,8);circ("#7c4a03",728,514,7);fill("#7c4a03",725,514,6,13,3); // gold padlock
 // rug
 ctx.fillStyle="#9f2436";ctx.beginPath();ctx.ellipse(640,598,300,30,0,0,7);ctx.fill();
 ctx.strokeStyle="#f5c86b";ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(640,598,262,22,0,0,7);ctx.stroke();
 badge(1090,235,puzzleById(1),true);badge(848,400,puzzleById(2),true);
 badge(505,475,puzzleById(3));badge(1090,435,puzzleById(4));badge(640,245,puzzleById(5),true);
}
function clockFace(x,y,r,h,m){circ("#fff7e0",x,y,r);ctx.strokeStyle="#8a5a24";ctx.lineWidth=7;ctx.stroke();
 for(let i=0;i<12;i++){const a=i/12*Math.PI*2;circ("#7c4a21",x+Math.sin(a)*(r-12),y-Math.cos(a)*(r-12),3);}
 ctx.strokeStyle="#263238";ctx.lineCap="round";ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.sin(h/12*Math.PI*2)*r*.5,y-Math.cos(h/12*Math.PI*2)*r*.5);ctx.stroke();
 ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.sin(m/60*Math.PI*2)*r*.75,y-Math.cos(m/60*Math.PI*2)*r*.75);ctx.stroke();circ("#d64545",x,y,6);}
function room2(){const g=ctx.createLinearGradient(0,64,0,620);g.addColorStop(0,"#4a2c50");g.addColorStop(1,"#241426");ctx.fillStyle=g;ctx.fillRect(0,64,W,556);
 fill("#2e1a0c",0,520,W,100);glow(640,280,420,"rgba(255,190,110,.25)");
 [[190,250,105,12,0],[430,215,82,6,30],[640,260,125,12,0],[860,215,82,9,45],[1085,250,105,3,15]].forEach(c=>clockFace(...c));
 // pendulum + gears
 ctx.strokeStyle="#c98a3d";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(640,385);ctx.lineTo(700,505);ctx.stroke();circ("#f5c542",706,518,30);
 for(const[x,y,r]of[[300,470,52],[980,470,52],[640,470,40]]){ctx.fillStyle="#b7792e";for(let i=0;i<8;i++){ctx.save();ctx.translate(x,y);ctx.rotate(i*Math.PI/4);ctx.fillRect(-9,-r-12,18,24);ctx.restore();}circ("#8a5a24",x,y,r);circ("#2e1a0c",x,y,r*.38);}
 keeper(120,515,.9);txt("12:00",640,120,34,"#ffe9c4");
 PUZZLES.filter(p=>p.room===2).forEach((p,i)=>badge(HOT[2][i][0],HOT[2][i][1],p,i===1));}
function room3(){const g=ctx.createLinearGradient(0,64,0,620);g.addColorStop(0,"#173f3a");g.addColorStop(1,"#0c2422");ctx.fillStyle=g;ctx.fillRect(0,64,W,556);
 fill("#12302c",0,520,W,100);
 // pipes
 ctx.strokeStyle="#c2703d";ctx.lineWidth=34;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(80,180);ctx.lineTo(1200,180);ctx.stroke();
 ctx.strokeStyle="#8a4a24";ctx.lineWidth=22;ctx.beginPath();ctx.moveTo(300,180);ctx.lineTo(300,470);ctx.moveTo(980,180);ctx.lineTo(980,470);ctx.stroke();
 for(const x of[300,560,800,1040]){ctx.strokeStyle="#e11d48";ctx.lineWidth=8;ctx.beginPath();ctx.arc(x,180,26,0,7);ctx.stroke();ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x-26,180);ctx.lineTo(x+26,180);ctx.moveTo(x,154);ctx.lineTo(x,206);ctx.stroke();circ("#f5c542",x,180,7);}
 // tank + water
 fill("rgba(170,225,255,.28)",760,300,300,220,18);fill("#1d7fb8",770,400,280,110,12);txt("5 kg",910,455,30,"#e0f2fe");
 // mirrors + beam
 const beam=[[180,500],[430,300],[700,430],[910,330]];ctx.strokeStyle="#ffe45e";ctx.lineWidth=9;ctx.shadowColor="#ffe45e";ctx.shadowBlur=22;
 ctx.beginPath();beam.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.shadowBlur=0;
 for(const[x,y]of beam.slice(1,3)){ctx.save();ctx.translate(x,y);ctx.rotate(-.6);fill("#dbeafe",-10,-62,20,124,8);ctx.strokeStyle="#f5c542";ctx.lineWidth=5;rr(-10,-62,20,124,8);ctx.stroke();ctx.restore();}
 circ("#fff7ae",180,500,26);glow(180,500,110,"rgba(255,230,120,.6)");
 // pump
 fill("#374151",470,430,220,110,16);circ("#f59e0b",580,430,48);txt("⚙️",580,430,44);
 keeper(1130,515,.9);txt("60°",430,215,32,"#fef08a");
 PUZZLES.filter(p=>p.room===3).forEach((p,i)=>badge(HOT[3][i][0],HOT[3][i][1],p,i===0));}
function room4(){const g=ctx.createLinearGradient(0,64,0,620);g.addColorStop(0,"#26355e");g.addColorStop(1,"#141d33");ctx.fillStyle=g;ctx.fillRect(0,64,W,556);
 fill("#1b2745",0,520,W,100);
 fill("#0b1e3a",70,100,360,300,12);for(let i=0;i<60;i++)circ("#fff",90+(i*53)%320,120+(i*37)%260,2+(i%3));circ("#e8f2ff",350,160,30);
 // chart table
 fill("#e8d5a8",500,150,430,300,8);ctx.strokeStyle="#b0894a";ctx.lineWidth=3;
 for(let i=0;i<6;i++){ctx.beginPath();ctx.moveTo(520,190+i*42);ctx.bezierCurveTo(640,160+i*42,760,220+i*42,910,185+i*42);ctx.stroke();}
 ctx.strokeStyle="#d64545";ctx.lineWidth=5;ctx.setLineDash([12,9]);ctx.beginPath();ctx.moveTo(545,405);ctx.lineTo(680,300);ctx.lineTo(800,330);ctx.lineTo(885,205);ctx.stroke();ctx.setLineDash([]);
 txt("✕",890,200,40,"#d64545");txt("270°",640,120,32,"#ffe9c4");
 // vault door right
 circ("#5b6472",1085,330,150);circ("#39424f",1085,330,118);circ("#f5c542",1085,330,44);
 for(let i=0;i<6;i++){const a=i*Math.PI/3;circ("#cbd5e1",1085+Math.cos(a)*92,330+Math.sin(a)*92,13);}
 keeper(180,515,.9);
 PUZZLES.filter(p=>p.room===4).forEach((p,i)=>badge(HOT[4][i][0],HOT[4][i][1],p,i===3));}
function room5(){const g=ctx.createLinearGradient(0,64,0,620);g.addColorStop(0,"#f2a65a");g.addColorStop(.6,"#7a4a6b");g.addColorStop(1,"#1d3a5f");ctx.fillStyle=g;ctx.fillRect(0,64,W,556);
 circ("#ffe9a8",640,300,86);glow(640,300,330,"rgba(255,220,140,.65)");
 ctx.fillStyle="rgba(255,240,170,.75)";ctx.beginPath();ctx.moveTo(640,300);ctx.lineTo(90,190);ctx.lineTo(90,400);ctx.fill();
 ctx.beginPath();ctx.moveTo(640,300);ctx.lineTo(1190,190);ctx.lineTo(1190,400);ctx.fill();
 // lamp lens
 fill("#263238",520,180,240,240,18);for(let i=0;i<5;i++){ctx.strokeStyle="#ffe9a8";ctx.lineWidth=7;ctx.beginPath();ctx.ellipse(640,300,34+i*20,96,0,0,7);ctx.stroke();}
 fill("#1d3a5f",0,500,W,120);ctx.strokeStyle="#7dd3fc";ctx.lineWidth=4;
 for(let r=0;r<3;r++){ctx.beginPath();for(let x=0;x<=W;x+=24)ctx.lineTo(x,530+r*30+Math.sin(x/36+r)*7);ctx.stroke();}
 txt("⛵",1080,500,64);keeper(300,500,1);
 PUZZLES.filter(p=>p.room===5).forEach((p,i)=>badge(HOT[5][i][0],HOT[5][i][1],p,i===3));}
function hud(){fill("#1c1108",0,0,W,64);txt("🗼 LUMEN KEEPER",24,32,24,"#ffd97a","left");
 const mm=String(Math.floor(S.secondsLeft/60)).padStart(2,"0"),ss=String(S.secondsLeft%60).padStart(2,"0");
 txt(`⏱ ${mm}:${ss}`,400,32,28,S.secondsLeft<300?"#f87171":"#fff");
 txt(`${S.room}/5`,520,32,24,"#ffe9c4");txt(`🧩 ${S.solved.length}/24`,640,32,24,"#a7f3d0");
 for(let i=0;i<24;i++)circ(i<S.solved.length?"#22c55e":"#574433",720+i*9,32,3.5);
 ROOMS.forEach((r,i)=>{const x=955+i*50,un=roomUnlocked(S,r.id);
  fill(S.room===r.id?"#f59e0b":"#3a2817",x,12,42,40,10);txt(un?r.icon:"🔒",x+21,33,20);
  if(un)buttons.push({x,y:12,w:42,h:40,fn:()=>{S.room=r.id;modal=null;}});});
 // hint + reset
 btn(1218,12,50,40,"💡",()=>{const n=nextPuzzle(S);if(n){const h=useHint(S,n.id);say(`💡 ${h.tier}/3 · ${h.text} (−1:00)`);save();}},"#3a2817","#fff",20);}
function inventory(){fill("#160d06",0,620,W,100);txt("🎒",40,670,34);
 const tied=shot==="cover"||(nextPuzzle(S)?.needs==="lit-torch"&&!S.inventory.includes("lit-torch"));
 S.inventory.slice(-10).forEach((id,i)=>{const x=86+i*104,it=item(id);
  const hot=tied&&(id==="torch"||id==="battery");
  fill(selected===id?"#f59e0b":hot?"#7c4a03":"#2e1f12",x,632,92,76,14);
  if(hot){ctx.strokeStyle="#ffd34d";ctx.lineWidth=4;rr(x,632,92,76,14);ctx.stroke();}
  txt(it.icon,x+46,664,36);txt(it.name.split(" ")[0],x+46,696,13,"#ffe9c4");
  buttons.push({x,y:632,w:92,h:76,fn:()=>clickItem(id)});});
 if(tied&&S.inventory.includes("torch")&&S.inventory.includes("battery")){
  const i1=S.inventory.indexOf("torch"),i2=S.inventory.indexOf("battery");
  txt("+",86+Math.max(i1,i2)*104-6,664,30,"#ffd34d");txt("→ 💡 beam",86+Math.max(i1,i2)*104+120,650,19,"#ffd34d","left");}
 if(toast&&Date.now()<toastT){fill("rgba(20,12,6,.92)",340,566,600,44,22);txt(toast,640,589,20,"#ffe9c4");}}
function say(t){toast=t;toastT=Date.now()+4200;}
function clickItem(id){if(!selected){selected=id;say(`${item(id).icon} ${item(id).name} — tap a second item to combine`);return;}
 if(selected===id){selected=null;return;}
 const r=combine(S,selected,id);selected=null;
 say(r.ok?`✨ ${item(r.result).icon} ${item(r.result).name}!`:"✖ No fit");save();}
function openPuzzle(p){if(S.solved.includes(p.id)){say(`✓ ${p.title}`);return;}
 const nxt=nextPuzzle(S);if(!nxt||p.id!==nxt.id){say("🔒 Solve the glowing lock first");return;}
 if(p.needs&&!S.inventory.includes(p.needs)){say(`Needs ${item(p.needs).icon} ${item(p.needs).name} — combine in 🎒`);return;}
 modal=p;input=p.type==="keypad"?"":p.type==="symbol"?["★","★","★","★"]:p.type==="lever"?[]:0;}
function modalDraw(){if(!modal)return;const p=modal;fill("rgba(8,5,3,.72)",0,64,W,556);
 fill("#2b1c10",340,110,600,470,24);ctx.strokeStyle="#f5c542";ctx.lineWidth=4;rr(340,110,600,470,24);ctx.stroke();
 txt(`${{keypad:"🔢",dial:"🎛️",symbol:"✦",lever:"🕹️", "mirror-beam":"🪞",weight:"⚖️"}[p.type]} ${p.title}`,640,152,32,"#ffd97a");
 txt(p.clue,640,196,22,"#ffe9c4");btn(880,126,44,44,"✕",()=>modal=null);
 const submit=()=>{const r=attempt(S,p.id,input);
   if(r.ok){say(r.gives?`✓ +${item(r.gives).icon} ${item(r.gives).name}`:"✓ Unlocked!");modal=null;}
   else say(r.escalation||"✖ Wrong");save();};
 if(p.type==="keypad"){txt(input.padEnd(4,"•"),640,258,54,"#a7f3d0");
  "123456789⌫0✓".split("").forEach((k,i)=>{const x=520+(i%3)*88,y=310+Math.floor(i/3)*64;
   btn(x,y,76,54,k,()=>{if(k==="⌫")input=input.slice(0,-1);else if(k==="✓")submit();else if(input.length<4)input+=k;},"#3a2817","#fff",26);});}
 else if(p.type==="symbol"){const syms=["★","☾","⚓","●","☀"];
  input.forEach((s,i)=>btn(440+i*104,280,92,92,s,()=>{input[i]=syms[(syms.indexOf(s)+1)%syms.length];},"#3a2817","#ffd97a",44));
  btn(540,420,200,62,"✓ OPEN",submit,"#16a34a","#052e16",26);}
 else if(p.type==="lever"){txt(input.join(" ")||"— — —",640,268,44,"#a7f3d0");
  ["L","C","R"].forEach((k,i)=>btn(440+i*140,320,120,80,k,()=>{if(input.length<3)input.push(k);},"#3a2817","#ffd97a",36));
  btn(440,440,170,58,"⌫",()=>input.pop());btn(670,440,170,58,"✓ PULL",submit,"#16a34a","#052e16",24);}
 else{const step=p.type==="mirror-beam"?15:1,max=p.type==="dial"?999:p.type==="mirror-beam"?165:30;
  txt(p.type==="weight"?`${input} kg`:p.type==="mirror-beam"?`${input}°`:`${input}`,640,300,64,"#a7f3d0");
  if(p.type==="mirror-beam"){ctx.strokeStyle="#ffe45e";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(470,410);
   const a=input*Math.PI/180;ctx.lineTo(470+Math.cos(-a)*300,410+Math.sin(-a)*180);ctx.stroke();txt("🪞",470,410,44);}
  btn(430,450,110,62,"−",()=>input=Math.max(0,input-step),"#3a2817","#fff",34);
  btn(560,450,110,62,"+",()=>input=Math.min(max,input+step),"#3a2817","#fff",34);
  btn(700,450,150,62,"✓ OPEN",submit,"#16a34a","#052e16",24);}}
function endingDraw(){if(S.solved.length<24)return;fill("rgba(8,5,3,.55)",0,64,W,556);
 txt("🌅 DAWN — CHOOSE",640,150,42,"#ffd97a");
 if(S.ending){const e=ENDINGS.find(e=>e.id===S.ending);txt(e.icon,640,300,110);txt(e.title,640,410,40,"#fff");txt(e.text,640,462,24,"#ffe9c4");
  btn(520,510,240,60,"↻ Play again",()=>{S=createState();save();},"#f59e0b","#2b1c10",24);return;}
 ENDINGS.forEach((e,i)=>{const x=190+i*320;fill("#2b1c10",x,240,280,260,22);ctx.strokeStyle="#f5c542";ctx.lineWidth=3;rr(x,240,280,260,22);ctx.stroke();
  txt(e.icon,x+140,330,84);txt(e.title,x+140,435,27,"#ffe9c4");
  buttons.push({x,y:240,w:280,h:260,fn:()=>{chooseEnding(S,e.id);save();}});});}
function draw(){buttons=[];ctx.clearRect(0,0,W,H);
 [room1,room2,room3,room4,room5][S.room-1]();hud();inventory();modalDraw();endingDraw();
 requestAnimationFrame(draw);}
cv.addEventListener("pointerdown",e=>{const r=cv.getBoundingClientRect();
 const x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;
 for(let i=buttons.length-1;i>=0;i--){const b=buttons[i];
  if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h){b.fn();return;}}});
addEventListener("keydown",e=>{if(e.key>="1"&&e.key<="5"&&roomUnlocked(S,+e.key))S.room=+e.key;
 if(e.key==="Escape")modal=null;});
setInterval(()=>{if(!shot&&!S.ending&&S.secondsLeft>0){S.secondsLeft--;if(S.secondsLeft%10===0)save();}},1000);
draw();
