/* Browser smoke: original Enyo build + real UI scripts + local HTTP fixtures.
   Install Playwright separately; it is not a runtime dependency. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve('src/main/webapp'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const scripts=['ui/bru-ui.js','ui/bru-motion.js','app.js','lab6.js','lab7.js','lab8.js'];
const mode=process.env.ENYO_MODE||'source';
const head='<meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><script src="/enyo/framework/enyo.js" launch="'+(mode==='source'?'debug=true':'build=true')+'"></script>';
const carTable='<table class="lab6-car-table"><thead><tr><th>ID</th><th>Модель</th><th>Цена</th></tr></thead><tbody><tr><td>1</td><td>KIA</td><td class="lab6-price">15000</td></tr></tbody></table>';
const row='<tr><td>1</td><td>Иванов Иван Иванович</td><td>Отдел информационных технологий</td><td>г. Могилёв, ул. Ленинская, 10</td><td>18,50</td><td><input type="submit" class="bru-danger" value="Удалить"></td></tr>';
const empTable='<table class="lab8-table"><thead><tr><th>ID</th><th>ФИО</th><th>Отдел</th><th>Адрес</th><th>Оклад</th><th>Действие</th></tr></thead><tbody>'+row+'</tbody></table>';
const pages={
 '/index.jsp':'<div id="app"></div><script>new ServerInformationApp().renderInto(document.getElementById("app"));enyo.ready();</script>',
 '/my.htm':'<div id="lab6-app" data-base="/"></div><template id="lab6-initial-cars">'+carTable+'</template><script>new Lab6CarApp().renderInto(document.getElementById("lab6-app"));enyo.ready();</script>',
 '/lab7.jsp':'<div id="lab7-app"></div><script>new Lab7App().renderInto(document.getElementById("lab7-app"));enyo.ready();</script>',
 '/lab8.xhtml':'<div class="bru-shell"><div id="lab8-header" class="bru-header-slot"></div><div id="lab8-nav" class="bru-nav-slot"></div><main class="bru-main"><div class="bru-faces-page">'+
 '<section class="bru-hero"><h1>Справочник сотрудников</h1></section><div class="bru-workspace"><div class="bru-stack"><section class="bru-panel"><h2>Список сотрудников</h2><div class="bru-panel-body"><form id="recordsForm" class="bru-faces-form"><div id="records"><div class="bru-record-tools"><span>Найдено: 1</span><div class="bru-segment"><button type=button data-record-mode=auto>Авто</button><button type=button data-record-mode=table>Таблица</button><button type=button data-record-mode=cards>Карточки</button></div></div>'+empTable+'</div></form></div></section></div><div class="bru-stack bru-tools"><section class="bru-panel"><h2>Добавление сотрудника</h2><div class="bru-panel-body"><label for="name">ФИО</label><input id="name"><button type=button>Добавить сотрудника</button></div></section></div></div><details class="bru-panel bru-theory"><summary>Jakarta Faces</summary><div class="bru-panel-body">Теория</div></details></div></main><div id="lab8-toolbar" class="bru-footer-slot"></div></div><script>BruFacesMount();enyo.ready();</script>'
};
function send(res,body,type='text/html; charset=utf-8'){res.writeHead(200,{'Content-Type':type});res.end(body);}
let slow=false,students=[{fio:"Иванов Иван Иванович",age:20},{fio:"Петров Пётр",age:21}],postLog=[],failDelete=null;
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost'),p=u.pathname;
 if(p==='/lab7/api'&&req.method==='POST'){let body='';req.on('data',chunk=>body+=chunk);req.on('end',()=>{let q=new URLSearchParams(body),fio=q.get('fio'),action=q.get('action');postLog.push({action,fio});if(action==='delete'&&fio===failDelete){res.writeHead(400,{'Content-Type':'application/json'});return res.end(JSON.stringify({success:false,error:'Тестовый отказ сервера'}));}if(action==='delete'){students=students.filter(s=>s.fio!==fio);return send(res,JSON.stringify({success:true}),'application/json');}res.writeHead(400,{'Content-Type':'application/json'});res.end(JSON.stringify({success:false,error:'Unsupported fixture action'}));});return;}
 if(p==='/lab7/api'||p==='/lab7/api/search'){const q=(u.searchParams.get('fio')||'').toLocaleLowerCase();return send(res,JSON.stringify(students.filter(s=>s.fio.toLocaleLowerCase().includes(q))),'application/json');}
 if(p.startsWith('/lab6/'))return send(res,JSON.stringify([{id:1,model:'KIA',price:15000}]),'application/json');
 if(pages[p]){const html='<!doctype html><html lang="ru"><head>'+head+'</head><body>'+pages[p]+'</body></html>';return slow&&p==='/lab7.jsp'?setTimeout(()=>send(res,html),750):send(res,html);}
 const file=path.resolve(root,'.'+p);
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
 send(res,fs.readFileSync(file),p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':p.endsWith('.png')?'image/png':'application/octet-stream');
});
(async()=>{
 assert(fs.existsSync(path.join(root,'enyo/framework/build/enyo-build.js')),'Restore Enyo first');
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1920,height:1080}});
  const errors=[];page.on('pageerror',e=>errors.push(e.stack||String(e)));
  const base='http://127.0.0.1:'+server.address().port;
  await page.goto(base+'/index.jsp');await page.locator('.luna-workspace-card').first().waitFor();assert.equal(await page.locator('.luna-workspace-card[href]').count(),3);assert.equal(await page.locator('.luna-dashboard-fact').count(),6);
  await page.goto(base+'/lab8.xhtml?app=unexpected.js&enyoPath=/bad');await page.locator('.bru-nav-item').last().waitFor();
  assert.equal(await page.evaluate(()=>!!enyo.isBuild),mode==='build');
  const core=await page.evaluate(async()=>{
    const host=document.createElement('div');document.body.appendChild(host);
    const button=new enyo.MotionButton({content:'Test'});button.renderInto(host);
    const node=button.hasNode();button.setBusy(true);
    const disabled=node.disabled&&node.getAttribute('aria-busy')==='true';
    button.setBusy(false);const enabled=!node.disabled;
    const animation=button.animateNode([{opacity:0},{opacity:1}],{duration:1000});
    button.destroy();const canceled=!animation||animation.playState==='idle';host.remove();
    let steps=0,stops=0,ends=0;
    const a=new enyo.Animation({duration:1000,onAnimate:function(){steps++;this.stop();},onStop:function(){stops++;},onEnd:function(){ends++;}});
    a.play();await new Promise(r=>setTimeout(r,80));
    let zero;
    new enyo.Animation({duration:0,start:1,end:3,onAnimate:function(v){zero=v;}}).play();
    const d=enyo.dispatcher, first={},second={};d.capture(first);d.capture(second);d.release(first);const capture=d.captureTarget===second;d.release(second);
    return {disabled,enabled,canceled,steps,stops,ends,zero,capture};
  });
  assert.deepEqual(core,{disabled:true,enabled:true,canceled:true,steps:1,stops:1,ends:0,zero:3,capture:true});
  const more=await page.evaluate(async()=>{
    const wait=ms=>new Promise(r=>setTimeout(r,ms));
    const host=document.createElement('div');document.body.appendChild(host);
    const scroller=new enyo.NativeScroller({style:'height:70px;width:180px;',allowHtml:true,content:'<div style="height:600px">Test</div>'});
    scroller.renderInto(host);scroller.removeClass('enyo-fit');scroller.setScrollTop(120);
    const scroll=scroller.getScrollTop()===120;scroller.destroy();
    const drawer=new enyo.BasicDrawer({components:[{style:'height:70px;',content:'Drawer content'}]});
    drawer.renderInto(host);drawer.removeClass('enyo-fit');
    drawer.setOpen(false);await wait(45);drawer.setOpen(true);await wait(310);
    const reopened=drawer.open&&getComputedStyle(drawer.hasNode()).display!=='none'&&drawer.hasNode().style.height==='auto';
    drawer.setOpen(false);await wait(240);
    const closed=!drawer.open&&getComputedStyle(drawer.hasNode()).display==='none';drawer.destroy();
    const toggle=new enyo.ToggleButton({state:false});toggle.renderInto(host);toggle.removeClass('enyo-fit');
    toggle.setState(true);const checked=toggle.hasNode().getAttribute('aria-checked')==='true';
    toggle.setDisabled(true);const disabled=toggle.hasNode().getAttribute('aria-disabled')==='true';toggle.destroy();
    const strategy=new enyo.ScrollStrategy();
    strategy.y=-50;strategy.y0=-40;strategy.bottomBoundary=-500;
    let scrollEvents=0;strategy.scroll=function(){scrollEvents++;this.stop();};strategy.start();await wait(110);
    const strategyStopped=!strategy.isScrolling()&&scrollEvents===1;strategy.destroy();
    host.remove();
    return {scroll,reopened,closed,checked,disabled,strategyStopped};
  });
  assert.deepEqual(more,{scroll:true,reopened:true,closed:true,checked:true,disabled:true,strategyStopped:true});
  const controls=await page.evaluate(()=>{
    const host=document.createElement('div');document.body.appendChild(host);
    const make=(ctor,props)=>{const c=new ctor(props||{});c.renderInto(host);c.removeClass('enyo-fit');return c;};
    const progress=make(enyo.ProgressBar,{minimum:3,maximum:12,snap:5,position:11,animatePosition:false});
    progress.setPosition(12);const endpoint=progress.position===12&&progress.hasNode().getAttribute('aria-valuenow')==='12';
    progress.setMaximum(3);const zeroRange=progress.position===3&&progress.calcPercent(3)===0;progress.destroy();
    const slider=make(enyo.Slider,{position:20,snap:5,animatePosition:false});
    let changed=0;slider.doChange=function(){changed++;};
    slider.keydownHandler(slider,{key:'ArrowRight',preventDefault(){}});
    const sliderKey=slider.position===25&&changed===1;
    slider.clickHandler(slider,{pageX:100,dispatchTarget:slider});
    const sliderTap=changed===2&&!slider._clicked;
    slider.setDisabled(true);slider.keydownHandler(slider,{key:'End',preventDefault(){}});
    const sliderDisabled=changed===2&&slider.hasNode().getAttribute('aria-disabled')==='true';slider.destroy();
    const selector=make(enyo.ListSelector,{items:['', {caption:'Zero',value:0},{caption:'One',value:1}],value:1});
    selector.setItems([{caption:'Zero',value:0}]);
    const replace=selector.value===0;
    selector.setItems([]);const empty=selector.value===undefined&&!selector.item.showing;selector.destroy();
    host.remove();return {endpoint,zeroRange,sliderKey,sliderTap,sliderDisabled,replace,empty};
  });
  assert.deepEqual(controls,{endpoint:true,zeroRange:true,sliderKey:true,sliderTap:true,sliderDisabled:true,replace:true,empty:true});
  const extra=await page.evaluate(()=>{
    const host=document.createElement('div');document.body.appendChild(host);
    const make=(ctor,props)=>{const c=new ctor(props||{});c.renderInto(host);c.removeClass('enyo-fit');return c;};
    const checkbox=make(enyo.CheckBox,{checked:false});
    checkbox.keydownHandler(checkbox,{key:' ',preventDefault(){}});
    const check=checkbox.checked&&checkbox.hasNode().getAttribute('aria-checked')==='true';checkbox.destroy();
    const radio=make(enyo.RadioGroup,{value:0,components:[{caption:'A',value:1},{caption:'B',value:0}]});
    const zero=radio.getControls()[1].getValue()===0&&radio.getControls()[1].depressed;
    radio.moveRadioFocus(radio.getControls()[1],1);
    const radioKey=radio.value===1;radio.destroy();
    const spinner=make(enyo.Spinner);
    spinner.show();spinner.stop();const stopped=!spinner.hasNode().classList.contains('enyo-rotating-image');
    spinner.start();const spinning=spinner.hasNode().classList.contains('enyo-rotating-image');spinner.destroy();
    host.remove();return {check,zero,radioKey,stopped,spinning};
  });
  assert.deepEqual(extra,{check:true,zero:true,radioKey:true,stopped:true,spinning:true});
  const interrupted=await page.evaluate(async()=>{
    const host=document.createElement('div');document.body.appendChild(host);
    const drawer=new enyo.BasicDrawer({components:[{style:'height:70px;',content:'Redraw'}]});
    drawer.renderInto(host);drawer.removeClass('enyo-fit');
    drawer.setOpen(false);drawer.render();
    const closed=drawer.hasNode().style.display==='none'&&drawer.hasNode().style.height==='0px';
    drawer.setOpen(true);drawer.render();
    const opened=drawer.hasNode().style.display!=='none'&&drawer.hasNode().style.height==='auto';
    drawer.destroy();
    const a=new enyo.Animator({duration:1000});
    a.play(0,1);a.doStop=function(){a.doStop=function(){};a.play(8,9);};
    a.play(2,3);const newest=a._animation.start===8&&a._animation.end===9;
    a.destroy();host.remove();return {closed,opened,newest};
  });
  assert.deepEqual(interrupted,{closed:true,opened:true,newest:true});
  const keyboardSelection=await page.evaluate(()=>{
    const host=document.createElement('div');document.body.appendChild(host);
    const selector=new enyo.ListSelector({items:[{caption:'Empty',value:''},{caption:'Zero',value:0},{caption:'Disabled',value:1,disabled:true},{caption:'Two',value:2}],value:0});
    selector.renderInto(host);selector.removeClass('enyo-fit');
    const exact=selector.value===0&&selector.popup.selected===1;
    const event=key=>({key,type:'keydown',preventDefault(){}});
    selector.keydownHandler(selector,event('Enter'));
    const opened=selector.popup.isOpen&&selector.hasNode().getAttribute('aria-expanded')==='true';
    selector.popup.keydownHandler(selector.popup,event('ArrowDown'));
    const skipped=selector.popup.selected===3&&selector.value===0;
    selector.popup.keydownHandler(selector.popup,event('Enter'));
    const chosen=selector.value===2&&!selector.popup.isOpen;
    selector.destroy();host.remove();
    const g=enyo.gesture;g.targetEvent=null;g.mouseup({button:0,synthetic:false});
    g.didDrag=true;const keyboardClick=!g.click({detail:0,dispatchTarget:null})&&!g.didDrag;
    return {exact,opened,skipped,chosen,keyboardClick};
  });
  assert.deepEqual(keyboardSelection,{exact:true,opened:true,skipped:true,chosen:true,keyboardClick:true});
  await page.evaluate(async()=>{
    const host=document.createElement('div');document.body.appendChild(host);
    const scroller=new enyo.BasicScroller({components:[{content:'Temporary'}]});
    scroller.renderInto(host);
    const strategy=scroller.$.scroll;
    scroller.scheduleScrollStart();scroller.destroy();
    await new Promise(r=>setTimeout(r,45));
    strategy.start();
    if(strategy.isScrolling())throw Error('Destroyed scroller restarted');
    host.remove();
  });
  // Regression: native cancel follows motion, but cannot undo accepted confirmation.
  const dialogs=await page.evaluate(async()=>{
    function wait(ms){return new Promise(r=>setTimeout(r,ms));}
    let first=BruUI.confirm('Accept then Escape'),d=document.querySelector('dialog[open]');
    d.querySelector('.bru-confirm-delete').click();d.dispatchEvent(new Event('cancel',{cancelable:true}));
    let accepted=await first;
    let second=BruUI.confirm('Escape');d=document.querySelector('dialog[open]');
    let canceledEvent=new Event('cancel',{cancelable:true});d.dispatchEvent(canceledEvent);
    let canceled=!(await second)&&canceledEvent.defaultPrevented;
    const host=document.createElement('div');document.body.appendChild(host);
    const reusable=new BruConfirmDialog({message:'Old WAAPI'});reusable.renderInto(host);
    const node=reusable.hasNode();
    reusable.animateNode=function(){return {onfinish:null,oncancel:null};};
    node.showModal();reusable.acceptDialog();await wait(300);
    let oldWAAPI=!node.open&&node.returnValue==='yes'&&!reusable.bruClosing;
    node.showModal();reusable.cancelDialog();await wait(300);
    let reuse=!node.open&&node.returnValue==='no'&&!reusable.bruClosing;
    reusable.destroy();host.remove();return {accepted,canceled,oldWAAPI,reuse};
  });
  assert.deepEqual(dialogs,{accepted:true,canceled:true,oldWAAPI:true,reuse:true});
  const press=await page.evaluate(async()=>{
    let a=document.querySelector('.bru-header-actions button'),b=document.querySelectorAll('.bru-header-actions button')[1];
    const emit=(node,type,id)=>node.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:id,button:0,pointerType:'touch'}));
    emit(a,'pointerdown',21);emit(b,'pointerdown',22);emit(a,'pointerup',21);
    const pulse=a.classList.contains('luna-pressed')&&b.classList.contains('luna-pressed');await new Promise(r=>setTimeout(r,85));const concurrent=pulse&&!a.classList.contains('luna-pressed')&&b.classList.contains('luna-pressed');
    emit(b,'pointercancel',22);return concurrent&&!b.classList.contains('luna-pressed');
  });
  assert(press,'Independent pointer states');
  const sameNode=await page.evaluate(async()=>{const n=document.querySelector('.bru-header-actions button');const emit=(type,id)=>n.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:id,button:0,pointerType:'touch'}));emit('pointerdown',31);emit('pointerup',31);emit('pointerdown',32);emit('pointercancel',32);const retained=n.classList.contains('luna-pressed');await new Promise(r=>setTimeout(r,85));return retained&&!n.classList.contains('luna-pressed');});assert(sameNode,'Cancellation must not remove a different pointer pulse');
  await page.getByRole('button',{name:'Режим большого экрана'}).click();
  await page.locator('[data-record-mode=table]').click();
  await page.waitForTimeout(360);
  assert.equal(await page.locator('html').getAttribute('data-bru-layout'),'tv');
  for(const n of [1,5,6])assert.equal(await page.locator('.lab8-table th:nth-child('+n+')').evaluate(el=>getComputedStyle(el).whiteSpace),'nowrap');
  assert.equal(await page.locator('.lab8-table td:nth-child(5)').evaluate(el=>getComputedStyle(el).whiteSpace),'nowrap');
  await page.locator('#name').fill('Незавершённый ввод');
  await page.locator('[data-record-mode=cards]').click();
  assert.equal(await page.locator('.lab8-table').evaluate(el=>getComputedStyle(el).display),'block');
  assert.equal(await page.locator('#name').inputValue(),'Незавершённый ввод');
  await page.getByRole('button',{name:'Режим большого экрана'}).click();
  await page.locator('[data-record-mode=auto]').click();
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(350);
  assert.equal(await page.locator('.lab8-table').evaluate(el=>getComputedStyle(el).display),'block');
  assert(await page.locator('.bru-nav').evaluate(el=>parseFloat(getComputedStyle(el).borderTopLeftRadius)>=20));
  assert(await page.locator('.bru-main').evaluate(el=>el.scrollWidth<=el.clientWidth+2));
  if(await page.locator('[data-workspace-mode=tools]').count()){await page.locator('[data-workspace-mode=tools]').click();assert.equal(await page.locator('.bru-adaptive-workspace').getAttribute('data-pane-mode'),'tools');await page.locator('[data-workspace-mode=records]').click();assert.equal(await page.locator('.bru-adaptive-workspace').getAttribute('data-pane-mode'),'records');await page.locator('[data-workspace-mode=auto]').click();}
  await page.locator('[data-record-mode=table]').click();await page.waitForTimeout(350);
  assert.equal(await page.locator('.lab8-table').evaluate(el=>getComputedStyle(el).display),'table');
  assert(await page.locator('.bru-table-wrap').evaluate(el=>el.scrollWidth>el.clientWidth&&['auto','scroll'].includes(getComputedStyle(el).overflowX)));
  await page.locator('[data-record-mode=auto]').click();
  assert(await page.locator('.bru-table-wrap').evaluate(el=>{el.classList.remove('bru-auto-cards');const table=el.querySelector('table'),ok=getComputedStyle(table).display==='table';el.classList.add('bru-auto-cards');return ok;}),'Auto follows wrapper class even at phone width');
  await page.locator('[data-record-mode=table]').click();
  // Simulate a Faces partial update: actual form stays in the document.
  await page.evaluate(()=>{let table=document.querySelector('.lab8-table');table.parentElement.parentElement.insertAdjacentHTML('beforeend',table.outerHTML);table.parentElement.remove();});
  await page.waitForTimeout(150);
  assert.equal(await page.locator('.bru-table-wrap .lab8-table').count(),1);
  await page.locator('[data-record-mode=auto]').click();
  await page.setViewportSize({width:1650,height:900});await page.waitForTimeout(350);
  const widths=await page.locator('.bru-table-wrap').evaluate(el=>({width:el.clientWidth,cards:el.classList.contains('bru-auto-cards')}));
  assert.equal(widths.cards,widths.width<760);
  slow=true;
  const nav=page.locator('.bru-nav-item[href$="lab7.jsp"]');
  await Promise.all([page.waitForURL('**/lab7.jsp'),nav.click()]);
  await page.locator('#lab7-students tbody tr').first().waitFor();
  const search=page.locator('#lab7-search');await search.fill('Иванов');await page.getByRole('button',{name:'Очистить поиск',exact:true}).click();assert.equal(await search.inputValue(),'');
  await page.getByRole('button',{name:'Показать или скрыть поиск',exact:true}).click();assert.equal(await page.locator('.luna-search').getAttribute('data-expanded'),'false');await page.getByRole('button',{name:'Показать или скрыть поиск',exact:true}).click();assert.equal(await page.locator('.luna-search').getAttribute('data-expanded'),'true');
  assert.equal(await page.locator('.bru-nav-item').count(),4);
  const student=await page.locator('#lab7-students tbody tr').first().locator('td').first().innerText();
  await page.locator('#lab7-grouped').click();await page.locator('.luna-list-record').first().waitFor();
  await page.locator('.luna-list-record').filter({hasText:student}).locator('.luna-list-command').click();
  await page.getByText('Редактировать возраст',{exact:true}).click();assert.equal(await page.locator('#lab7-edit-fio').inputValue(),student);
  // Selection uses real fixture records; one acknowledged delete and a server rejection.
  await page.locator('#lab7-multi').click();await page.getByRole('button',{name:'Выбрать все',exact:true}).click();
  await page.getByRole('button',{name:'Удалить выбранные (2)',exact:true}).click();
  await page.getByRole('dialog',{name:'Подтверждение действия'}).getByRole('button',{name:'Отмена',exact:true}).click();
  assert.equal(postLog.length,0);
  failDelete='Петров Пётр';await page.getByRole('button',{name:'Удалить выбранные (2)',exact:true}).click();
  await page.getByRole('dialog',{name:'Подтверждение действия'}).getByRole('button',{name:'Удалить',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('.bru-live-status')?.textContent.includes('Подтверждено удалений: 1 из 2'));
  assert.deepEqual(postLog,[{action:'delete',fio:'Иванов Иван Иванович'},{action:'delete',fio:'Петров Пётр'}]);
  assert.equal(await page.locator('.luna-list-record').count(),1);assert(await page.locator('.luna-list-record').first().innerText().then(s=>s.includes('Петров')));
  await page.locator('#lab7-grouped').click();await page.locator('#lab7-students tbody tr').first().waitFor();
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(base+'/my.htm');await page.locator('.lab6-car-table').first().waitFor();
  assert(await page.locator('.bru-main button').first().evaluate(el=>parseFloat(getComputedStyle(el).transitionDuration)<.01));
  assert(await page.locator('.bru-main button').first().evaluate(el=>{el.dataset.bruWorking='true';const ok=getComputedStyle(el).animationName==='none';delete el.dataset.bruWorking;return ok;}));
  // Actual application scripts, with HTTP fixtures rather than live DB.
  const output=path.resolve('ui-visuals',mode,'applications');fs.mkdirSync(output,{recursive:true});slow=false;
  for(const device of [{name:'phone',width:390,height:844},{name:'desktop',width:1440,height:900},{name:'tv',width:1920,height:1080}]){
   await page.setViewportSize({width:device.width,height:device.height});
   for(const [name,url] of [['home','/index.jsp'],['lab6','/my.htm'],['lab7','/lab7.jsp'],['lab8','/lab8.xhtml']]){
    await page.goto(base+url);await page.locator('.bru-nav-item').last().waitFor();
    if(name==='lab7')await page.locator('#lab7-students tbody tr').first().waitFor();
    assert.equal(await page.locator('.bru-nav-item[aria-current=page]').count(),1);assert.equal(await page.locator('.bru-nav-item[aria-current=page]').getAttribute('data-launch-id'),name);assert.equal(await page.locator('.bru-actionbar-commands [data-command]').first().getAttribute('data-command'),name==='home'?'refresh':'find');
    for(const theme of ['light','dark']){await page.evaluate(({theme,device})=>{BruUI.setTheme(theme);BruUI.setLayout(device==='tv'?'tv':'auto');BruUI.decorate();},{theme,device:device.name});await page.waitForTimeout(100);
      await page.screenshot({path:path.join(output,device.name+'-'+name+'-'+theme+'.png'),animations:'disabled'});
    }
   }
  }
  assert.deepEqual(errors,[]);
  console.log('Enyo browser motion smoke passed (mock backend, '+mode+')');
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
