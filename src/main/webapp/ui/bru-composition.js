/* BRU shell composition: all actions address existing native forms/routes. */
(function(){
 var ui=window.BruUI,M=enyo.LunaMotion,history=[],workspaces=new Map(),activeDialog=null,serial=0;
 function el(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}
 function btn(text,fn,cls){var n=el("button",cls||"bru-button bru-compact",text);n.type="button";n.onclick=fn;return n;}
 function get(id){return document.getElementById(id);}
 function page(){var current=document.querySelector(".bru-nav-item[aria-current=page]");return current&&current.dataset.launchId||"home";}
 function call(id){var n=get(id);if(n&&!n.disabled)n.click();}
 function reveal(n){if(!n)return;var workspace=n.closest(".bru-workspace"),state=workspaces.get(workspace);if(state){var tools=n.closest(".bru-tools");if((tools&&state.mode==="records")||(!tools&&state.mode==="tools")||state.mode==="auto"&&state.narrow&&tools)state.set(tools?"tools":"records");}}
 ui.revealControl=function(n){reveal(n);return n;};
 function focus(id){var n=get(id);if(n){reveal(n);if(ui.openSearch)ui.openSearch(n);n.focus({preventScroll:true});n.scrollIntoView({block:"nearest",inline:"nearest"});}}
 function commands(){var p=page();if(p==="lab6")return [{id:"find",label:"Поиск цены",icon:"search",run:function(){focus("lab6-model-search");}},{id:"add",label:"Добавить автомобиль",icon:"plus",run:function(){focus("lab6-new-model");}},{id:"filter",icon:"filter",label:"Фильтрация",run:function(){focus("lab6-max-price");}},{id:"reset",icon:"reset",label:"Сброс фильтра",run:function(){reveal(get("lab6-reset-filter"));call("lab6-reset-filter");}}];
 if(p==="lab7")return [{id:"find",label:"Поиск студентов",icon:"search",run:function(){focus("lab7-search");}},{id:"add",label:"Добавить студента",icon:"plus",run:function(){focus("lab7-add-fio");}},{id:"edit",icon:"edit",label:"Редактирование",run:function(){focus("lab7-edit-fio");}},{id:"refresh",icon:"refresh",label:"Обновить список",run:function(){reveal(get("lab7-refresh"));call("lab7-refresh");}}];
 if(p==="lab8")return [{id:"find",label:"Поиск сотрудников",icon:"search",run:function(){focus("searchForm:searchName");}},{id:"add",label:"Добавить сотрудника",icon:"plus",run:function(){focus("addForm:fio");}},{id:"records",icon:"records",label:"Список сотрудников",run:function(){var n=document.querySelector(".bru-workspace .bru-stack:not(.bru-tools)");if(n){reveal(n);n.scrollIntoView({block:"nearest"});}}}];
 return [{id:"refresh",icon:"refresh",label:"Обновить сведения",run:function(){call("bru-reload");}},{id:"showcase",icon:"catalog",label:"Каталог компонентов",run:function(){location.href=ui.base()+"showcase.html";}}];}
 function openPanel(anchor,label,kind,properties,configure){if(activeDialog)activeDialog.closePanel();var host=el("div","bru-composition-host");document.body.appendChild(host);var dialog=new enyo.LunaContextualPopup({label:label,presentation:"context",align:"end",components:[Object.assign({name:"content",kind:kind},properties||{})]}),closed=false;
  function dispose(){if(closed)return;closed=true;if(activeDialog===dialog)activeDialog=null;dialog.destroy();host.remove();}
  dialog.doPanelClose=function(){queueMicrotask(dispose);};
  try{dialog.renderInto(host);dialog.removeClass("enyo-fit");activeDialog=dialog;configure&&configure(dialog.$.content,dialog);if(!dialog.openFor(anchor))dispose();}catch(e){dispose();throw e;}
 }
 function search(anchor){var local=commands(),items=ui.pages.map(function(p){return {label:p.name+" · "+p.detail,detail:p.id==="home"?"Главная страница":"Лабораторная работа",category:"Приложения",icon:p.iconName,href:ui.base()+p.url};});
  items.push({label:"Каталог Enyo",detail:"Оригинальные и расширенные компоненты",category:"Инструменты",icon:"catalog",href:ui.base()+"showcase.html"});
  local.forEach(function(c){items.push({label:c.label,detail:"Команда текущего представления",category:"Действия",icon:c.icon,command:c});});
  openPanel(anchor,"Поиск по практикуму","enyo.LunaSearchView",{items:items,placeholder:"Лабораторные, команды, компоненты"},function(c,d){c.doChoose=function(item){d.closePanel();if(item.command)item.command.run();};});
 }
 function menu(anchor){ui.openCommands(anchor,[{id:"theme",icon:"theme",label:"Переключить тему"},{id:"layout",icon:"layout",label:"Режим большого экрана"},{id:"settings",icon:"settings",label:"Быстрые настройки"},{id:"overview",icon:"overview",label:"Обзор рабочих областей"},{id:"home",icon:"home",label:"Главная страница"},{id:"catalog",icon:"catalog",label:"Каталог Enyo"}],function(id){if(id==="theme"){var n=document.querySelector('[aria-label="Переключить тему"]');if(n)n.click();}else if(id==="layout"){var n=document.querySelector('[aria-label="Режим большого экрана"]');if(n)n.click();}else if(id==="settings")enyo.LunaTheme.open(anchor);else if(id==="overview"){openPanel(anchor,"Рабочие области","enyo.LunaWorkspaceOverview",{selected:page(),items:ui.pages.map(function(p){return {id:p.id,label:p.name,detail:p.detail,icon:p.iconName,href:ui.base()+p.url};})});}else location.href=ui.base()+(id==="home"?"index.jsp":"showcase.html");},"Меню приложения");}
 function notifications(anchor){var items=history.slice().reverse().map(function(x){return {label:x.message,detail:new Date(x.time).toLocaleTimeString("ru-RU")+" · "+({success:"Успешно",error:"Ошибка",warning:"Предупреждение",info:"Информация"}[x.severity]||"Информация"),category:"В этой вкладке",severity:x.severity,icon:({success:"check",error:"error",warning:"warning",info:"info"}[x.severity]||"info"),readOnly:true};});
  openPanel(anchor,"История уведомлений","enyo.LunaSearchView",{items:items,placeholder:"Фильтр уведомлений"},function(c,d){var input=c.$.input.hasNode();input.setAttribute("aria-label","Фильтр уведомлений");var clear=btn("Очистить историю",function(){history.length=0;updateCount();c.setItems([]);});d.hasNode().appendChild(clear);});}
 function updateCount(){var b=document.querySelector("[data-bru-notifications]");if(b){b.replaceChildren(enyo.LunaIcons.create("bell"),el("span","bru-notification-label","Уведомления"+(history.length?" · "+history.length:"")));b.setAttribute("aria-label","История уведомлений ("+history.length+")");}}
 document.addEventListener("luna-notification",function(e){history.push({message:e.detail.message,severity:e.detail.severity,time:Date.now()});if(history.length>30)history.shift();updateCount();});
 function setupChrome(){var header=document.querySelector(".bru-header-actions"),footer=document.querySelector(".bru-footer"),main=document.querySelector(".bru-main");if(!header||!main)return;
  if(!header.querySelector("[data-bru-app-menu]")){var b=btn("Меню",function(){menu(b);});var menuLabel=el("span","bru-app-menu-label","Меню");b.replaceChildren(enyo.LunaIcons.create("menu"),menuLabel);b.dataset.bruAppMenu="";b.setAttribute("aria-haspopup","dialog");b.setAttribute("aria-label","Меню приложения");header.appendChild(b);}
  if(footer&&!footer.querySelector("[data-bru-notifications]")){var n=btn("Уведомления",function(){notifications(n);});n.dataset.bruNotifications="";n.setAttribute("aria-haspopup","dialog");footer.insertBefore(n,footer.querySelector(".bru-live-status"));updateCount();}
  var content=main.firstElementChild;if(!content)return;
  if(!content.querySelector(":scope > .bru-actionbar")){var bar=el("div","bru-actionbar"),actions=el("div","bru-actionbar-commands"),find=btn("Поиск по разделам",function(){search(find);});find.prepend(enyo.LunaIcons.create("search"));find.setAttribute("aria-haspopup","dialog");bar.append(find,actions);
   var view=btn("Вид",function(){ui.openCommands(view,[{id:"auto",icon:"auto",label:"Автоматически"},{id:"table",icon:"table",label:"Таблица"},{id:"cards",icon:"cards",label:"Карточки"}],function(id){ui.records(id);},"Меню представления");});view.prepend(enyo.LunaIcons.create("overview"));view.setAttribute("aria-haspopup","dialog");if(page()!=="home")bar.appendChild(view);
   var hero=content.querySelector(":scope > .bru-hero");if(hero)hero.after(bar);else content.prepend(bar);
   var list=commands();M.replaceCommands(actions,list,function(id){var c=list.find(function(x){return x.id===id;});if(c)c.run();},false);
  }
 }
 function setupWorkspace(w){if(workspaces.has(w))return;var records=w.querySelector(":scope > .bru-stack:not(.bru-tools)"),tools=w.querySelector(":scope > .bru-tools");if(!records||!tools)return;
  var tabs=el("div","bru-workspace-tabs"),labels={auto:"Авто",records:"Записи",tools:"Операции",both:"Обе панели"},buttons={},state={mode:"auto",narrow:false,ro:null};
  tabs.setAttribute("role","group");tabs.setAttribute("aria-label","Рабочие панели");var key="bru.workspace.mode."+location.pathname;try{var v=sessionStorage.getItem(key);if(labels[v])state.mode=v;}catch(_){}
  Object.keys(labels).forEach(function(k){var b=btn(labels[k],function(){state.set(k);});b.dataset.workspaceMode=k;tabs.appendChild(b);buttons[k]=b;});
  w.before(tabs);w.classList.add("bru-adaptive-workspace");records.dataset.workspacePane="records";tools.dataset.workspacePane="tools";
  function paint(animated){var was=records.hidden,oldTools=tools.hidden;state.narrow=w.clientWidth<700;var mode=state.mode==="auto"?(state.narrow?"records":"both"):state.mode;var active=document.activeElement;if((mode==="tools"&&records.contains(active))||(mode==="records"&&tools.contains(active)))buttons[state.mode].focus({preventScroll:true});w.dataset.paneMode=mode;records.hidden=mode==="tools";tools.hidden=mode==="records";records.inert=records.hidden;tools.inert=tools.hidden;
   Object.keys(buttons).forEach(function(k){buttons[k].setAttribute("aria-pressed",String(k===state.mode));});if(animated){var shown=was&&!records.hidden?records:oldTools&&!tools.hidden?tools:null;if(shown)M.animate(shown,[{opacity:.35,transform:"translateY(12px)"},{opacity:1,transform:"none"}],{duration:280,easing:M.easing.standard});}
  }
  state.set=function(mode){if(!labels[mode])return;state.mode=mode;try{sessionStorage.setItem(key,mode);}catch(_){}paint(true);if(ui.motion)ui.motion.refresh();};
  if(window.ResizeObserver){state.ro=new ResizeObserver(function(){paint(false);});state.ro.observe(w);}
  state.destroy=function(){if(state.ro)state.ro.disconnect();tabs.remove();};workspaces.set(w,state);paint(false);
 }
 function decorate(){setupChrome();workspaces.forEach(function(s,w){if(!w.isConnected){s.destroy();workspaces.delete(w);}});document.querySelectorAll(".bru-main .bru-workspace").forEach(setupWorkspace);
  document.querySelectorAll(".bru-main .bru-panel>h2:not([data-luna-header])").forEach(function(h){h.dataset.lunaHeader="";h.classList.add("bru-enhanced-panel-header");h.prepend(enyo.LunaIcons.create(h.textContent.includes("Поиск")?"search":h.textContent.includes("Добав")?"plus":"folder"));});
  document.querySelectorAll(".bru-main :is(.bru-empty,.lab6-empty):not([data-luna-empty])").forEach(function(n){n.dataset.lunaEmpty="";n.classList.add("luna-empty-inline");n.prepend(enyo.LunaIcons.create("empty"));});
 }
 var old=ui.decorate;ui.decorate=function(){var result=old.apply(this,arguments);decorate();return result;};
 window.addEventListener("pagehide",function(){if(activeDialog)activeDialog.closePanel();});
})();
