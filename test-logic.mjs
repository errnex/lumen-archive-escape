import{ROOMS,PUZZLES,ITEMS,COMBINES,LOCK_TYPES,ENDINGS,createState,attempt,combine,useHint,chooseEnding,serialize,deserialize,roomUnlocked}from"./game/src/logic.js";
import assert from"node:assert";
// counts (honest, countable)
assert.equal(ROOMS.length,5);assert.equal(PUZZLES.length,24);
assert.equal(ITEMS.length,20);assert.equal(COMBINES.length,8);
assert.equal(LOCK_TYPES.length,6);assert.equal(ENDINGS.length,3);
for(const t of LOCK_TYPES)assert.equal(PUZZLES.filter(p=>p.type===t).length,4,t);
assert.equal(new Set(ITEMS.map(i=>i.id)).size,20);
for(const p of PUZZLES){assert.equal(p.hints.length,3);assert.ok(p.clue&&p.title);}
for(const c of COMBINES)for(const id of[c.a,c.b,c.result])assert.ok(ITEMS.some(i=>i.id===id),id);
// wrong-code escalation: buzz -> -30 -> alarm+lockout -> -60
let s=createState();let t0=s.secondsLeft;
let r=attempt(s,1,["●","●","●","●"],1000);assert.equal(r.escalation,"⚠️ Buzz!");assert.equal(s.secondsLeft,t0);
r=attempt(s,1,["●"],2000);assert.equal(r.penalty,30);
r=attempt(s,1,["●"],3000);assert.equal(r.lockoutMs,10000);
r=attempt(s,1,PUZZLES[0].answer,4000);assert.equal(r.reason,"locked-out");
r=attempt(s,1,["●"],20000);assert.equal(r.penalty,60);assert.equal(r.lockoutMs,15000);
// locked / needs-item gates
s=createState();assert.equal(attempt(s,2,"1874").reason,"locked");
// full solution path, combining whenever a recipe becomes available
let combinesDone=0;
for(const p of PUZZLES){
  for(const c of COMBINES)if(combine(s,c.a,c.b).ok)combinesDone++;
  if(p.needs)assert.ok(s.inventory.includes(p.needs),`puzzle ${p.id} needs ${p.needs}, have ${s.inventory}`);
  const res=attempt(s,p.id,p.answer,Date.now()+999999);
  assert.ok(res.ok,`puzzle ${p.id} ${JSON.stringify(res)}`);
  assert.ok(roomUnlocked(s,p.room));
}
for(const c of COMBINES)if(combine(s,c.a,c.b).ok)combinesDone++;
assert.equal(combinesDone,8);assert.equal(s.solved.length,24);
assert.equal(s.inventory.length,20,`all 20 items reachable, got ${s.inventory.length}`);
// tiered hints
s=createState();const h1=useHint(s,1),h2=useHint(s,1),h3=useHint(s,1),h4=useHint(s,1);
assert.deepEqual([h1.tier,h2.tier,h3.tier,h4.tier],[1,2,3,3]);assert.notEqual(h1.text,h3.text);
// endings: gated, all 3 selectable
assert.equal(chooseEnding(createState(),"light").ok,false);
for(const e of ENDINGS){const st=createState();st.solved=PUZZLES.map(p=>p.id);
  assert.ok(chooseEnding(st,e.id).ok);assert.equal(st.ending,e.id);}
// save round-trip
s=createState();attempt(s,1,PUZZLES[0].answer);const back=deserialize(serialize(s));
assert.deepEqual(back.solved,[1]);assert.ok(back.inventory.includes("brass-key"));
assert.equal(deserialize("junk"),null);
console.log("PASS counts 5 rooms / 24 puzzles (6 lock types x4) / 20 items / 8 combines / 3 endings");
console.log("PASS full solution path, combines, hint tiers, wrong-code escalation, save round-trip");
