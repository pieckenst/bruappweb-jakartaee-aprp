// Dependency-free syntax/contract smoke test, run from repository root with Node.js.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root='src/main/webapp/';
const read=p=>fs.readFileSync(root+p,'utf8');
for(const p of ['depends.js','ui/bru-ui.js','ui/bru-motion.js','app.js','lab6.js','lab7.js','lab8.js'])new vm.Script(read(p),{filename:p});
const deps=read('depends.js'),css=read('ui/bru-motion.css'),js=read('ui/bru-motion.js');
const ordered=['ui/bru-ui.js','ui/bru-motion.js','lab8.js'].map(p=>deps.indexOf(p));
assert(ordered.every(i=>i>=0),'Required dependencies missing');
assert(ordered[0]<ordered[1]&&ordered[1]<ordered[2],'Invalid Enyo dependency order');
assert(css.includes('@view-transition')&&css.includes('prefers-reduced-motion'));
assert(css.includes('bru-auto-cards')&&css.includes('white-space:nowrap'));
assert(js.includes('ResizeObserver')&&js.includes("name:'BruMotionOverlay'"));
console.log('Syntax and motion integration contract OK (not a browser or server test).');
