// Lumen Keeper — pure game logic (browser + Node test share this file).
export const ROOMS=[
 {id:1,name:"Reading Room",icon:"📚"},{id:2,name:"Clock Gallery",icon:"🕰️"},
 {id:3,name:"Pump & Mirrors",icon:"🪞"},{id:4,name:"Chart Vault",icon:"🗺️"},
 {id:5,name:"Lamp Tower",icon:"🗼"}];
export const LOCK_TYPES=["keypad","dial","symbol","lever","mirror-beam","weight"];
export const ITEMS=[
 ["brass-key","Brass Key","🗝️"],["string","String","🧵"],["magnet","Magnet","🧲"],
 ["magnet-string","Magnet String","🧲🧵"],["torch","Torch","🔦"],["battery","Battery","🔋"],
 ["lit-torch","Lit Torch","💡"],["oil-can","Oil Can","🛢️"],["gear","Gear","⚙️"],
 ["oiled-gear","Oiled Gear","⚙️✨"],["rope","Rope","🪢"],["hook","Hook","🪝"],
 ["grapple","Grapple","⚓"],["lens","Lens","◉"],["beam-lens","Beam Lens","🔆"],
 ["salt","Salt","🧂"],["water-flask","Water Flask","🍶"],["brine","Brine","🧪"],
 ["key-on-string","Key on String","🗝️🧵"],["magnetic-grapple","Magnetic Grapple","🧲⚓"]
].map(([id,name,icon])=>({id,name,icon}));
export const COMBINES=[
 {a:"string",b:"magnet",result:"magnet-string"},
 {a:"torch",b:"battery",result:"lit-torch"},
 {a:"oil-can",b:"gear",result:"oiled-gear"},
 {a:"rope",b:"hook",result:"grapple"},
 {a:"salt",b:"water-flask",result:"brine"},
 {a:"brass-key",b:"string",result:"key-on-string"},
 {a:"lit-torch",b:"lens",result:"beam-lens"},
 {a:"grapple",b:"magnet",result:"magnetic-grapple"}];
// answer formats: keypad "1874" · dial/weight/mirror number · symbol/lever array
const P=(id,room,type,title,clue,answer,gives,needs)=>({id,room,type,title,clue,answer,gives:gives||null,needs:needs||null,
 hints:[`Look: ${clue}`,`Type: ${type} — check the glowing clue in the room.`,`Answer shape: ${Array.isArray(answer)?answer.length+" steps":String(answer).length+" digits/units"} — ${clue}`]});
export const PUZZLES=[
 P(1,1,"symbol","Book Order","★ ☾ ⚓ ● on the spines",["★","☾","⚓","●"],"brass-key"),
 P(2,1,"keypad","Cabinet Keypad","Painting dated 1874","1874","string"),
 P(3,1,"dial","Desk Dial","Lamp glow dial → 314",314,"torch"),
 P(4,1,"lever","Shelf Levers","Bookmarks: L R L",["L","R","L"],"battery"),
 P(5,1,"mirror-beam","Painting Beam","Beam the lighthouse at 45°",45,"magnet","lit-torch"),
 P(6,2,"weight","Pendulum Weight","Bob marked 7 kg",7,"oil-can"),
 P(7,2,"keypad","Noon Lock","Every clock strikes 1200","1200","gear"),
 P(8,2,"symbol","Clock Faces","☀ ☾ ★ ☀",["☀","☾","★","☀"],"rope"),
 P(9,2,"dial","Half-Past Dial","Set 630",630,"hook"),
 P(10,2,"lever","Gear Levers","C L R — needs oiled gear",["C","L","R"],"lens","oiled-gear"),
 P(11,3,"mirror-beam","Pump Mirror","Reflect to the tank: 60°",60,"salt","grapple"),
 P(12,3,"weight","Tank Weight","Fill line: 5 kg",5,"water-flask"),
 P(13,3,"keypad","Gauge Keypad","Brine clears it: 0420","0420",null,"brine"),
 P(14,3,"symbol","Pipe Symbols","⚓ ● ★ ☾",["⚓","●","★","☾"]),
 P(15,3,"lever","Pump Levers","R C L — beam lens lit",["R","C","L"],null,"beam-lens"),
 P(16,4,"dial","Chart Dial","Course 270°",270),
 P(17,4,"mirror-beam","Vault Beam","Beam lens at 75°",75,null,"beam-lens"),
 P(18,4,"weight","Vault Weight","Counterweight 12 kg",12),
 P(19,4,"weight","Vault Counterweight","Brass weights total 19 kg",19),
 P(20,4,"symbol","Star Chart","● ★ ☀ ☾",["●","★","☀","☾"]),
 P(21,5,"lever","Lamp Levers","L C R — magnetic grapple",["L","C","R"],null,"magnetic-grapple"),
 P(22,5,"dial","Lamp Dial","Turn to 180",180),
 P(23,5,"mirror-beam","Final Beam","Key on string, beam 90°",90,null,"key-on-string"),
 P(24,5,"keypad","Tower Door","The first date again: 1874","1874")];
export const ENDINGS=[
 {id:"light",icon:"🗼",title:"Light the Lamp",text:"The beam sweeps the storm. Ships turn safe."},
 {id:"signal",icon:"📡",title:"Signal the Ship",text:"Three flashes. A horn answers in the dark."},
 {id:"boat",icon:"⛵",title:"Leave by Boat",text:"You row out as dawn breaks over the water."}];
export const TIME_LIMIT=2700; // 45:00
export function createState(){return{solved:[],inventory:[],room:1,secondsLeft:TIME_LIMIT,wrong:0,lockoutUntil:0,hintsUsed:{},ending:null,startedAt:Date.now()};}
export const puzzleById=id=>PUZZLES.find(p=>p.id===id);
export const nextPuzzle=s=>PUZZLES.find(p=>!s.solved.includes(p.id))||null;
export const roomUnlocked=(s,r)=>r===1||PUZZLES.filter(p=>p.room<r).every(p=>s.solved.includes(p.id));
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function attempt(s,id,answer,now=Date.now()){
 const p=puzzleById(id); if(!p)return{ok:false,reason:"no-puzzle"};
 if(s.solved.includes(id))return{ok:false,reason:"already-solved"};
 if(now<s.lockoutUntil)return{ok:false,reason:"locked-out",until:s.lockoutUntil};
 const prev=PUZZLES.filter(q=>q.id<id);
 if(!prev.every(q=>s.solved.includes(q.id)))return{ok:false,reason:"locked"};
 if(p.needs&&!s.inventory.includes(p.needs))return{ok:false,reason:"needs-item",needs:p.needs};
 if(!eq(answer,p.answer)){ // wrong-code escalation
   s.wrong++;
   let penalty=0,lockout=0;
   if(s.wrong===2)penalty=30; else if(s.wrong===3){penalty=30;lockout=10000;}
   else if(s.wrong>=4){penalty=60;lockout=15000;}
   s.secondsLeft=Math.max(0,s.secondsLeft-penalty);
   if(lockout)s.lockoutUntil=now+lockout;
   return{ok:false,reason:"wrong",wrong:s.wrong,penalty,lockoutMs:lockout,
     escalation:s.wrong===1?"⚠️ Buzz!":s.wrong===2?"⚠️⚠️ −0:30":s.wrong===3?"🚨 Alarm! −0:30 · locked 10s":"🚨🚨 −1:00 · locked 15s"};
 }
 s.solved.push(id); s.wrong=0;
 if(p.gives&&!s.inventory.includes(p.gives))s.inventory.push(p.gives);
 const nxt=nextPuzzle(s); if(nxt)s.room=nxt.room;
 return{ok:true,gives:p.gives,complete:s.solved.length===PUZZLES.length};
}
export function combine(s,a,b){
 const c=COMBINES.find(c=>(c.a===a&&c.b===b)||(c.a===b&&c.b===a));
 if(!c)return{ok:false,reason:"no-recipe"};
 if(!s.inventory.includes(c.a)||!s.inventory.includes(c.b))return{ok:false,reason:"missing-ingredient"};
 if(s.inventory.includes(c.result))return{ok:false,reason:"already-have"};
 s.inventory.push(c.result); return{ok:true,result:c.result}; // tools stay assembled, ingredients kept
}
export function useHint(s,id){
 const p=puzzleById(id); const tier=Math.min(3,(s.hintsUsed[id]||0)+1);
 s.hintsUsed[id]=tier; s.secondsLeft=Math.max(0,s.secondsLeft-60);
 return{tier,text:p.hints[tier-1],penalty:60};
}
export function chooseEnding(s,id){
 if(s.solved.length<PUZZLES.length)return{ok:false,reason:"not-finished"};
 const e=ENDINGS.find(e=>e.id===id); if(!e)return{ok:false,reason:"no-ending"};
 s.ending=id; return{ok:true,ending:e};
}
export const serialize=s=>JSON.stringify(s);
export function deserialize(json){try{const s=JSON.parse(json);
 if(!Array.isArray(s.solved)||!Array.isArray(s.inventory))return null; return Object.assign(createState(),s);}catch{return null;}}
