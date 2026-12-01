const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const root="src/main/webapp/",ext=root+"enyo/extensions/luna/";
const M=require("../../"+ext+"motion.js");
for(const path of ["depends.js","motion.js","controls.js","interaction.js","wheel.js","calendar.js","legacy.js","physics.js","lists.js","navigation.js","surfaces.js","operations.js","materials.js","composition.js","record-motion.js","layout.js"])new vm.Script(fs.readFileSync(ext+path,"utf8"),{filename:path});
for(const f of ["ui/luna-showcase.js","ui/luna-catalog.js","ui/bru-workspace.js","ui/bru-operations.js","ui/bru-composition.js"])new vm.Script(fs.readFileSync(root+f,"utf8"));
for(const x of [-500,-100,-10,0,10,100,500])assert(Math.abs(M.inverseResistance(M.resistance(x,250),250)-x)<1e-7);
assert.equal(M.distanceDuration(0,20),60);assert.equal(M.distanceDuration(0,100),200);
assert.equal(M.gestureAxis(3,3),null);assert.equal(M.gestureAxis(10,3),"x");assert.equal(M.gestureAxis(3,10),"y");
assert.deepEqual(M.frame(.5,4),{first:1,second:2,mix:.5});
assert.equal(M.spring(0),0);assert(M.spring(500)>M.spring(100));assert(M.spring(500)<1);
let frames=[],id=0;global.requestAnimationFrame=fn=>{frames.push([++id,fn]);return id;};global.cancelAnimationFrame=n=>{frames=frames.filter(x=>x[0]!==n);};
function tick(t){const current=frames;frames=[];current.forEach(x=>x[1](t));}
let values=[],finished=0;const timeline=M.timeline(v=>values.push(v),()=>finished++);
timeline.play(0,10,100);tick(0);tick(50);assert.equal(values.at(-1),5);timeline.cancel();tick(100);assert.equal(finished,0);
timeline.play(5,15,100);tick(150);tick(250);assert.equal(values.at(-1),15);assert.equal(finished,1);
// Deterministic high-refresh simulation: the same elapsed-time motion on
// 60/90/120/144 Hz and a jittered scheduler must end at the exact value.
for(const hz of [60,90,120,144]){
 let complete=0,value=-1;const t=M.timeline(v=>{value=v;},()=>complete++);t.play(0,100,300);let now=0;tick(now);
 while(!complete&&now<500){now+=1000/hz;tick(now);}
 assert.equal(value,100);assert.equal(complete,1);assert(now>=300-1e-6&&now<=300+1000/hz+1e-6);
}
let value=0,ended=0;const irregular=M.timeline(v=>{value=v;},()=>ended++);irregular.play(0,1,300);[0,8,17,45,57,90,170,260,307].forEach(tick);assert.equal(value,1);assert.equal(ended,1);
const deps=fs.readFileSync(root+"depends.js","utf8");assert(deps.indexOf("enyo/extensions/luna")<deps.indexOf("ui/bru-ui.js")&&deps.includes("enyo/extensions/luna")&&deps.includes("ui/bru-unified.css"));
console.log("Luna motion math, cancellation, syntax and dependency contracts OK.");
