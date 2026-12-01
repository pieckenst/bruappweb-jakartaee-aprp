const fs=require("node:fs"),path=require("node:path"),http=require("node:http"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const root=path.resolve("src/main/webapp"),mode=process.env.ENYO_MODE||"source";
const server=http.createServer((req,res)=>{const u=new URL(req.url,"http://localhost"),p=path.resolve(root,"."+u.pathname);if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);return res.end();}
 let body=fs.readFileSync(p);if(p.endsWith("showcase.html")&&mode==="build")body=body.toString().replace("debug=true","build=true");res.setHeader("Content-Type",p.endsWith(".svg")?"image/svg+xml":p.endsWith(".js")?"application/javascript":p.endsWith(".css")?"text/css":p.endsWith(".html")?"text/html; charset=utf-8":p.endsWith(".json")?"application/json":"application/octet-stream");res.end(body);});
(async()=>{let browser;try{await new Promise(r=>server.listen(0,"127.0.0.1",r));browser=await chromium.launch();const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:"reduce"}),errors=[];page.on("pageerror",e=>{errors.push(String(e.stack||e));console.error(e.stack||e);});page.on("console",m=>{if(m.type()==="error"){errors.push("Browser: "+m.text());console.error("Browser:",m.text());}});page.on("requestfailed",r=>{if(r.failure()?.errorText!=="net::ERR_ABORTED")errors.push("Request failed: "+r.url()+" "+r.failure()?.errorText);});page.on("response",r=>{if(r.status()>=400){errors.push("HTTP "+r.status()+" "+r.url());console.error("HTTP",r.status(),r.url());}});await page.goto("http://127.0.0.1:"+server.address().port+"/showcase.html");const sw=page.getByRole("switch",{name:"Тестовый переключатель"});await sw.waitFor({timeout:8000});assert(await page.evaluate(()=>!!enyo.LunaMotion&&!!enyo.LunaSwitch));assert.equal(await page.evaluate(()=>!!enyo.isBuild),mode==="build");
 await sw.focus();await page.keyboard.press("Space");assert.equal(await sw.getAttribute("aria-checked"),"true");
 await page.getByRole("button",{name:"+ 10%"}).click();assert.equal(await page.getByRole("progressbar",{name:"Готовность"}).getAttribute("aria-valuenow"),"48");
 const wheel=page.getByRole("listbox",{name:"Месяц"});await wheel.focus();await page.keyboard.press("ArrowDown");assert.equal(await wheel.getByRole("option",{name:"Апрель"}).getAttribute("aria-selected"),"true");
 const menu=page.getByRole("button",{name:"Команды",exact:true});await menu.click();await page.getByRole("dialog",{name:"Команды"}).waitFor();await page.keyboard.press("Escape");await page.waitForFunction(()=>document.querySelector("[aria-haspopup=dialog]").getAttribute("aria-expanded")==="false");assert.equal(await menu.getAttribute("aria-expanded"),"false");assert(await menu.evaluate(n=>document.activeElement===n));
 await page.getByRole("button",{name:"Показать действия"}).click();await page.getByRole("button",{name:"Архив"}).click();
 await page.getByRole("button",{name:"Сменить тему"}).click();assert.equal(await page.locator("html").getAttribute("data-bru-theme"),"dark");
 await page.setViewportSize({width:1920,height:1080});await page.getByRole("button",{name:"Широкая компоновка"}).click();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 const core=await page.evaluate(()=>{
 const child={flex:1,domStyles:{}},explicit={flex:1,domStyles:{width:"0px"}};
 const layout=new enyo.HFlexLayout();layout.flowExtent([child,explicit],"width","w");
 child.flex=0;explicit.flex=0;layout.flowExtent([child,explicit],"width","w");
 const natural=child.domStyles.width===undefined,explicitKept=explicit.domStyles.width==="0px";
 const host=document.createElement("div");document.body.appendChild(host);
 const pane=new enyo.SlidingPane({style:"width:700px;height:220px",canAnimate:false,components:[{name:"one",kind:"SlidingView",width:"240px"},{name:"two",kind:"SlidingView",flex:1}]});
 pane.renderInto(host);pane.removeClass("enyo-fit");pane.setMultiView(true);
 const second=pane.views[1],widthBefore=second.domStyles.width,flexBefore=second.flex;
 pane.setMultiView(false);
 const narrow=pane.views.every(v=>v.flex===0&&v.fixedWidth&&v.domStyles.width==="100.0%")&&(!second.hasNode()||!Number(second.hasNode().style.webkitBoxFlex));
 pane.setMultiView(true);
 const wide=second.flex===flexBefore&&second.domStyles.width===widthBefore;
 pane.destroy();host.remove();return {natural,explicitKept,narrow,wide};
 });
 assert.deepEqual(core,{natural:true,explicitKept:true,narrow:true,wide:true});
 await page.getByRole("button",{name:"Вперёд",exact:true}).click();
 await page.getByText("Второе представление",{exact:true}).waitFor();await page.getByRole("button",{name:"Назад",exact:true}).click();await page.getByText("Первое представление",{exact:true}).waitFor();
 await page.getByRole("button",{name:"Пуск",exact:true}).click();assert.equal(await page.locator(".luna-frame-sequence img").first().getAttribute("src"),"enyo/extensions/luna/assets/frame-2.svg");
 assert(await page.locator(".luna-demo-card.luna-surface").count()>=8);
 await page.getByRole("button",{name:"Настройки интерфейса",exact:true}).click();const settings=page.getByRole("dialog",{name:"Настройки интерфейса"});await settings.getByLabel("Акцент").selectOption("green");await settings.getByRole("button",{name:"Применить"}).click();assert.equal(await page.locator("html").getAttribute("data-luna-accent"),"green");
 const physics=await page.evaluate(()=>{
 const M=enyo.LunaMotion;let maxError=0;
 for(const extent of [250,650,1200])for(const limit of [150,250])for(const d of [-800,-200,-5,0,5,200,800])maxError=Math.max(maxError,Math.abs(M.elasticInverse(M.elastic(d,extent,limit),extent,limit)-d));
 const s=new enyo.ScrollStrategy({vertical:true,horizontal:false});s.bottomBoundary=-1000;s.startDrag({pageX:0,pageY:0});s.drag({pageX:0,pageY:600});const shown=s.uy;s.y=s.y0=shown;s.dragDrop({});const settled=s.y===0&&!s.isScrolling();s.destroy();
 return {maxError,settled,shown,swipe:M.swipeTravel(140)};
 });assert(physics.maxError<1e-6);assert(physics.settled);assert(physics.shown>0&&physics.shown<300);assert.equal(physics.swipe,80);
 const list=await page.evaluate(()=>{
 const host=document.createElement("div");document.body.appendChild(host);
 const records=Array.from({length:5000},(_,i)=>({key:String(i),label:"Запись "+i,detail:"Дополнительные сведения",section:"Раздел "+Math.floor(i/500)}));
 const c=new enyo.LunaSectionList({records:records,multi:true});c.renderInto(host);c.removeClass("enyo-fit");
 const bounded=c.$.spacer.hasNode().children.length<100;c.jumpToSection("Раздел 7");
 const active=c._activeKey;c._choose(active,false);c._choose("3503",true);const selected=c.getSelectionKeys();c._choose("3501",true);const shrunk=c.getSelectionKeys();let rejected=false;try{c.setRecords([{key:"duplicate"},{key:"duplicate"}]);}catch(e){rejected=true;}const preserved=rejected&&c.records===records&&c._keys.has("3500");c.setDisabled(true);const disabled=c.jumpToSection("Раздел 0")===false&&Array.from(c.$.index.hasNode().querySelectorAll("button")).every(b=>b.disabled);
 const h=new enyo.LunaHeightIndex([30,60,90]);h.set(1,80);const math=h.prefix(3)===200&&h.at(109)===1&&h.at(110)===2;
 c.destroy();host.remove();return {bounded,active,selected,math,shrunk,preserved,disabled};
 });assert.equal(list.bounded,true);assert.equal(list.active,"3500");assert.deepEqual(list.selected,["3500","3501","3502","3503"]);assert(list.math);assert.deepEqual(list.shrunk,["3500","3501"]);assert(list.preserved);assert(list.disabled);
 // Exercise the new original Pane, toolbar, notification actions and QuickLaunch.
 await page.getByRole("button",{name:"Переключить Pane",exact:true}).click();
 await page.getByText("Второе окно Pane",{exact:true}).waitFor();
 const toolbar=page.getByRole("toolbar",{name:"Панель инструментов"});
 await toolbar.getByRole("button",{name:"Открыть",exact:true}).click();await toolbar.getByText("Запись",{exact:true}).waitFor();
 await toolbar.getByRole("button",{name:"Назад",exact:true}).click();await toolbar.getByText("Каталог",{exact:true}).waitFor();
 await page.getByRole("button",{name:"Уведомление с действием"}).click();
 await page.getByRole("button",{name:"Подробнее",exact:true}).click();await page.getByText("Открыты сведения уведомления",{exact:true}).waitFor();
 const extra=await page.evaluate(()=>{
 const a={left:0,right:40,top:0,bottom:40},b={left:50,right:100,top:3,bottom:38},c={left:45,right:90,top:90,bottom:140};const spatial=enyo.LunaSpatial.score(a,b,"ArrowRight")<enyo.LunaSpatial.score(a,c,"ArrowRight");
 const host=document.createElement("div");document.body.appendChild(host);const op=new enyo.LunaOperation();op.renderInto(host);op.update({active:true,phase:"receiving",message:"Ответ",progress:null});const unknown=!op.hasNode().hasAttribute("aria-valuenow");op.update({active:true,phase:"transfer",message:"Загрузка",progress:42});const known=op.hasNode().getAttribute("aria-valuenow")==="42";op.destroy();host.remove();return {spatial,unknown,known};});assert.deepEqual(extra,{spatial:true,unknown:true,known:true});
 const picker=await page.evaluate(()=>{
 const host=document.createElement("div");document.body.appendChild(host);const date=new enyo.DatePicker({value:new Date(2024,0,31,9,20),label:"Тест даты"});date.renderInto(host);date.removeClass("enyo-fit");let changes=0;date.doChange=function(){changes++;};
 const press=(dialog,label)=>Array.from(dialog.querySelectorAll("button")).find(b=>b.textContent===label).click();
 const move=(dialog,label,key)=>dialog.querySelector('[aria-label="'+label+'"]').dispatchEvent(new KeyboardEvent("keydown",{key,bubbles:true,cancelable:true}));
 date.$.month.openPopup();let dialog=document.querySelector('dialog[open].luna-multi-picker');const count=dialog.querySelectorAll('[role=listbox]').length;move(dialog,"Месяц","ArrowDown");press(dialog,"Применить");
 const leap=date.value.getMonth()===1&&date.value.getDate()===29&&date.value.getHours()===9&&changes===1;
 date.$.month.openPopup();dialog=document.querySelector('dialog[open].luna-multi-picker');move(dialog,"Месяц","ArrowDown");press(dialog,"Отмена");const canceled=date.value.getMonth()===1&&changes===1;
 date.destroy();const time=new enyo.TimePicker({value:new Date(2026,0,1,12,30),minuteInterval:5,is24HrMode:true,label:"Тест времени"});time.renderInto(host);time.removeClass("enyo-fit");time.$.minute.openPopup();dialog=document.querySelector('dialog[open].luna-multi-picker');const timeCount=dialog.querySelectorAll('[role=listbox]').length;move(dialog,"Минуты","ArrowDown");press(dialog,"Применить");const minutes=time.value.getMinutes()===35&&time.value.getHours()===12;time.setValue(new Date(2026,0,1,12,5));time.$.minute.openPopup();dialog=document.querySelector("dialog[open].luna-multi-picker");press(dialog,"Применить");const padded=time.value.getMinutes()===5;time.destroy();host.remove();return {count,leap,canceled,timeCount,minutes,padded};
 });assert.deepEqual(picker,{count:3,leap:true,canceled:true,timeCount:2,minutes:true,padded:true});
 const search=await page.evaluate(()=>{const host=document.createElement("div");document.body.appendChild(host);const c=new enyo.LunaSearchView({items:[{label:"Автомобили",detail:"Лабораторная работа",category:"Приложения",icon:"car",href:"#cars"},{label:"Сбой",detail:"Ошибка",icon:"error",severity:"error",readOnly:true}]});c.renderInto(host);const n=c.hasNode();const icon=n.querySelector("[data-luna-icon=car]")?.getAttribute("aria-hidden")==="true",severity=!!n.querySelector("[data-severity=error] [data-luna-icon=error]");c.setQuery("Автомобили");const filtered=n.querySelectorAll(".luna-search-result").length===1;c.destroy();host.remove();return {icon,severity,filtered};});assert.deepEqual(search,{icon:true,severity:true,filtered:true});
 assert.deepEqual(errors,[]);console.log("Luna showcase smoke passed in "+mode);
 }finally{if(browser)await browser.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
