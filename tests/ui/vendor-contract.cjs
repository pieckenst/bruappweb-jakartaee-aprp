const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root='src/main/webapp/enyo/framework/';
const read=p=>fs.readFileSync(root+p,'utf8');
const bundle=read('build/enyo-build.js');
for(const f of ["dependency-loader.js","dom/Control.js","dom/Animation.js","base/controls/CustomButton.js","base/controls/Popup.js","base/controls/BasicPopup.js","dom/Dispatcher.js","palm/containers/SlidingPane.js","dom/util.js","base/containers/BasicDrawer.js","base/containers/Drawer.js","base/scroller/ScrollStrategy.js","base/scroller/Scroller.js","palm/controls/button/ToggleButton.js"]){
 const source=read('source/'+f).trim();
 new vm.Script(source,{filename:f});
 const marker='// '+f+'\n';
 assert(bundle.includes(marker+'\n'+source+'\n'),'Source/bundle mismatch: '+f);
}
new vm.Script(read('enyo.js'));new vm.Script(bundle);
console.log('Patched original Enyo source sections match the shipped bundle.');
