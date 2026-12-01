/* Real-time motion + responsive/DPR test. All components are actual Enyo kinds. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve('src/main/webapp'),mode=process.env.ENYO_MODE||'source';
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+u.pathname);if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);return res.end();}let data=fs.readFileSync(p);if(p.endsWith('showcase.html')&&mode==='build')data=data.toString().replace('debug=true','build=true');res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'})[path.extname(p)]||'application/octet-stream');res.end(data);});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await chromium.launch();
 for(const device of [{width:390,height:844,dpr:3,touch:true},{width:820,height:1180,dpr:2,touch:true},{width:1440,height:900,dpr:1,touch:false},{width:1920,height:1080,dpr:1.5,touch:false}]){
 const page=await browser.newPage({viewport:{width:device.width,height:device.height},deviceScaleFactor:device.dpr,hasTouch:device.touch,reducedMotion:'no-preference'});const errors=[];page.on('pageerror',e=>{errors.push(String(e.stack||e));console.error(e.stack||e);});await page.goto('http://127.0.0.1:'+server.address().port+'/showcase.html');await page.getByRole('switch',{name:'Тестовый переключатель'}).waitFor();
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow at '+device.width);
 const assets=await page.evaluate(()=>{const h=document.createElement('div');document.body.appendChild(h);const c=new enyo.Spinner({showing:true});c.renderInto(h);c.removeClass('enyo-fit');const css=getComputedStyle(c.hasNode()),out={image:css.backgroundImage,size:css.backgroundSize,dpr:devicePixelRatio};c.destroy();h.remove();return out;});
 if(device.dpr>=1.5){assert(assets.image.includes('images-1.5/spinner.png'),JSON.stringify(assets));assert.equal(assets.size,'32px 32px');}
 const motion=await page.evaluate(async()=>{
 const wait=t=>new Promise(r=>setTimeout(r,t));const host=document.createElement('div');document.body.appendChild(host);const make=(ctor,props)=>{const c=new ctor(props);c.renderInto(host);c.removeClass('enyo-fit');return c;};
 const toolbar=make(enyo.LunaToolbar,{title:'A',commands:[{id:'one',label:'One'}]});
 toolbar.navigate({title:'B',canBack:true,commands:[{id:'two',label:'Two'}]},'forward');await wait(70);toolbar.navigate({title:'C',commands:[{id:'three',label:'Three'}]},'back');await wait(380);const staged=toolbar.$.heading.content==='C'&&toolbar.hasNode().querySelectorAll('.luna-toolbar-ghost').length===0&&toolbar.$.actions.hasNode().textContent==='Three';
 const pane=make(enyo.Pane,{style:'height:100px;position:relative',components:[{content:'A'},{content:'B'},{content:'C'}]});pane.selectViewByIndex(1,true);await wait(45);pane.selectViewByIndex(2,true);await wait(380);const paneOk=pane.getViewIndex()===2&&pane.getViewList().filter(v=>v.showing).length===1&&!pane._transitioning;
 const wheel=make(enyo.LunaWheelPicker,{items:['0','1','2','3','4','5','6'],index:1,cyclic:true});wheel.settle(5,350);await wait(60);wheel.settle(2,180);await wait(260);const wheelOk=wheel.index===2&&wheel.hasNode().children[2].getAttribute('aria-selected')==='true';
 const s=new enyo.ScrollStrategy({vertical:true,horizontal:false});s.bottomBoundary=-1000;s.startDrag({pageX:0,pageY:0});s.drag({pageX:0,pageY:600});s.y=s.y0=s.uy;s.dragDrop({});await wait(65);const current=s.y;s.startDrag({pageX:0,pageY:0});s.drag({pageX:0,pageY:0});const regrab=Math.abs(s.uy-current)<.01;s.dragDrop({});await wait(330);const returned=Math.abs(s.y)<.01&&!s.isScrolling();s.destroy();
 const id=enyo.LunaNotifications.show({message:'Queued',duration:0}),id2=enyo.LunaNotifications.show({message:'Second',duration:0});enyo.LunaNotifications.dismiss(id);await wait(220);const toast=enyo.LunaNotifications.count()===1;enyo.LunaNotifications.clear();await wait(220);
 const popups=[new enyo.Popup(),new enyo.Popup(),new enyo.Popup()];popups[0].open();popups[1].open();const z=popups[1]._zIndex;popups[0].close();popups[2].open();const stack=popups[2]._zIndex>z;popups.forEach(p=>p.destroy());
 toolbar.destroy();pane.destroy();wheel.destroy();host.remove();return {staged,paneOk,wheelOk,regrab,returned,toast,stack};});
 assert.deepEqual(motion,{staged:true,paneOk:true,wheelOk:true,regrab:true,returned:true,toast:true,stack:true},JSON.stringify(device));
 await page.setViewportSize({width:device.height,height:device.width});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'rotation overflow');
 assert.deepEqual(errors,[]);await page.close();console.log('Advanced motion/layout passed',device);
 }
 }finally{if(browser)await browser.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
