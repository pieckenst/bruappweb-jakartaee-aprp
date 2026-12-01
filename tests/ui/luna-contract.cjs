const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const root="src/main/webapp/",ext=root+"enyo/extensions/luna/";
const M=require("../../"+ext+"motion.js");
for(const path of ["depends.js","motion.js","controls.js","interaction.js","wheel.js","legacy.js","physics.js","lists.js","navigation.js","surfaces.js","operations.js"])new vm.Script(fs.readFileSync(ext+path,"utf8"),{filename:path});
for(const f of ["ui/luna-showcase.js","ui/bru-workspace.js","ui/bru-operations.js"])new vm.Script(fs.readFileSync(root+f,"utf8"));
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
const deps=fs.readFileSync(root+"depends.js","utf8");assert(deps.indexOf("enyo/extensions/luna")<deps.indexOf("ui/bru-ui.js")&&deps.includes("enyo/extensions/luna")&&deps.includes("ui/bru-unified.css"));
console.log("Luna motion math, cancellation, syntax and dependency contracts OK.");
