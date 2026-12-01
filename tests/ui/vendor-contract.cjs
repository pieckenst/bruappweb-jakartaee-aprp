const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root='src/main/webapp/enyo/framework/';
const read=p=>fs.readFileSync(root+p,'utf8');
const bundle=read('build/enyo-build.js');
for(const f of ["dependency-loader.js","dom/Control.js","dom/Animation.js","base/controls/CustomButton.js","base/controls/Popup.js","base/controls/BasicPopup.js","dom/Dispatcher.js","palm/containers/SlidingPane.js","base/layout/FlexLayout.js","dom/util.js","base/containers/BasicDrawer.js","base/containers/Drawer.js","base/scroller/ScrollStrategy.js","base/scroller/Scroller.js","palm/controls/button/ToggleButton.js","base/controls/Progress.js","palm/controls/progress/ProgressBar.js","palm/controls/progress/Slider.js","palm/controls/progress/ProgressSlider.js","palm/controls/progress/ProgressButton.js","palm/controls/CustomListSelector.js","palm/controls/ListSelector.js","palm/controls/popup/PopupList.js","palm/controls/popup/PopupSelect.js","palm/controls/Toolbar.js","palm/controls/button/CheckBox.js","palm/controls/button/RadioButton.js","palm/controls/button/RadioGroup.js","palm/controls/image/RotatingImage.js","palm/controls/Carousel.js","palm/list/VirtualList.js","palm/containers/SlidingView.js","dom/Gesture.js","palm/controls/menu/Menu.js","palm/controls/menu/MenuItem.js","base/scroller/BasicScroller.js"]){
 const source=read('source/'+f).trim();
 new vm.Script(source,{filename:f});
 const marker='// '+f+'\n';
 assert(bundle.includes(marker+'\n'+source+'\n'),'Source/bundle mismatch: '+f);
}
const touch=read('source/compatibility/webkitGesture.js');new vm.Script(touch);const selector='button,a[href],input,textarea,select,label,summary,[contenteditable=true],.luna-wheel,.luna-section-list,.luna-swipe,.bru-workspace-divider';assert(touch.includes(selector)&&bundle.includes(selector),'Native touch selector source/build mismatch');
assert.equal(read('source/palm/themes/Heritage/css/Spinner.css'),read('build/palm/themes/Heritage/css/Spinner.css'),'Heritage spinner source/build mismatch');
new vm.Script(read('enyo.js'));new vm.Script(bundle);
console.log('Patched original Enyo source sections match the shipped bundle.');

const checkbox=read('source/palm/themes/Onyx/css/CheckBox.css').trim().replaceAll('../images','palm/themes/Onyx/images');assert(read('build/enyo-build.css').includes('/* palm/themes/Onyx/css/CheckBox.css */\n\n'+checkbox+'\n'),'Checkbox CSS source/bundle mismatch');

// The index mirrors the actual vendor JSON tree; fallback probes must not hide missing files.
function walk(dir,base=dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(dir+'/'+e.name,base):e.name.endsWith('.json')&&e.name!=='resource-index.json'?[dir.slice(base.length+1)+'/'+e.name].map(p=>p.replace(/^\//,'')):[]).sort();}
for(const mode of ['source','build']){const dir=root+mode+'/g11n';assert.deepEqual(JSON.parse(read(mode+'/g11n/resource-index.json')),walk(dir),mode+' locale index');}
assert.equal(read('source/g11n/resource-index.json'),read('build/g11n/resource-index.json'));
