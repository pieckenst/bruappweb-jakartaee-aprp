/* Real record actions, independently resizable workspaces and context menus.
   All mutations use the existing server handlers; no replacement CRUD model. */
(function(){
    var ui=window.BruUI,M=enyo.LunaMotion,activeMenu=null;
    function openCommands(anchor,commands,callback,label){
        if(activeMenu)activeMenu.closePanel();
        var host=document.createElement("div");document.body.appendChild(host);
        var menu=new enyo.LunaCommandMenu({commands:commands,label:label||"Действия с записью"}),closed=false;
        function dispose(){if(closed)return;closed=true;if(activeMenu===menu)activeMenu=null;menu.destroy();host.remove();}
        menu.doCommand=function(id){if(anchor.isConnected)callback(id);};
        menu.doPanelClose=function(){queueMicrotask(dispose);};
        try{menu.renderInto(host);menu.removeClass("enyo-fit");activeMenu=menu;if(!menu.openFor(anchor))dispose();}catch(e){dispose();throw e;}
    }
    function button(label,cls){var b=document.createElement("button");b.type="button";b.className=cls;b.textContent=label;return b;}
    function get(id){return document.getElementById(id);}
    function set(id,value){var n=get(id);if(n){if(ui.revealControl)ui.revealControl(n);n.value=value;if(ui.openSearch)ui.openSearch(n);}return n;}
    function run(id){var n=get(id);if(n&&!n.disabled)n.click();}
    function rowMenu(row,anchor){
        if(!row.isConnected||row.closest("[aria-busy=true]"))return;
        var table=row.closest("table"),actions=[],select,remove,model,price,fio,age;
        if(table.classList.contains("lab6-car-table")){
            model=row.cells[1].textContent.trim();price=Number(row.cells[2].textContent.replace(/[\s\u00a0\u202f]/g,""));
            actions=[{id:"find",icon:"search",label:"Найти цену на сервере"},{id:"filter",icon:"filter",label:"Фильтр до этой цены",disabled:!Number.isSafeInteger(price)||price<0},{id:"copy",icon:"copy",label:"Использовать модель в форме добавления"}];
        }else if(table.classList.contains("lab7-table")){
            select=row.querySelector("[data-select-student]");fio=row.cells[0].textContent.trim();age=row.cells[1].textContent.trim();
            actions=[{id:"edit",icon:"edit",label:"Редактировать возраст",disabled:!select||select.disabled},{id:"search",icon:"search",label:"Найти по ФИО"},{id:"delete",icon:"delete",label:"Удалить запись",danger:true}];
        }else if(table.classList.contains("lab8-table")){
            remove=row.querySelector('input[type=submit].bru-danger,button.bru-danger');fio=row.cells[1]&&row.cells[1].textContent.trim();
            actions=[{id:"search",icon:"search",label:"Подставить ФИО в поиск",disabled:!fio},{id:"delete",icon:"delete",label:"Удалить сотрудника",danger:true,disabled:!remove||remove.disabled}];
        }
        if(!actions.length)return;
        openCommands(anchor,actions,function(id){
            if(!row.isConnected||row.closest("[aria-busy=true]"))return;
            if(table.classList.contains("lab6-car-table")){
                if(id==="find"){set("lab6-model-search",model);run("lab6-find-button");}
                if(id==="filter"){set("lab6-max-price",price);run("lab6-filter-button");}
                if(id==="copy"){var field=set("lab6-new-model",model);if(field)field.focus();}
            }else if(table.classList.contains("lab7-table")){
                if(id==="edit"&&select&&select.isConnected)select.click();
                if(id==="search"){set("lab7-search",fio);run("lab7-search-button");}
                if(id==="delete"){set("lab7-delete-fio",fio);run("lab7-delete");}
            }else{
                if(id==="delete"&&remove&&remove.isConnected&&!remove.disabled)remove.click();
                if(id==="search"){var field=get("searchForm:searchName")||document.querySelector('[id$=":searchName"]');if(field){if(ui.revealControl)ui.revealControl(field);field.value=fio;if(ui.openSearch)ui.openSearch(field);field.focus();}}
            }
        });
    }
    function decorateRows(){
        document.querySelectorAll(".bru-main :is(.lab6-car-table,.lab7-table,.lab8-table) tbody tr").forEach(function(row){
            if(row.cells.length<3||row.querySelector("[data-luna-row-menu]"))return;
            var car=row.closest(".lab6-car-table"),cell=car?row.cells[0]:row.cells[row.cells.length-1],b=button("⋯","bru-context-button");b.dataset.lunaRowMenu="";b.setAttribute("aria-label","Действия с записью");b.setAttribute("aria-haspopup","dialog");b.setAttribute("aria-expanded","false");cell.appendChild(b);
            row.dataset.lunaPress="deferred";
        });
    }
    var splitters=new WeakMap();
    function setupSplit(workspace){
        if(splitters.has(workspace))return;var tools=workspace.querySelector(":scope > .bru-tools"),first=workspace.querySelector(":scope > .bru-stack:not(.bru-tools)");if(!tools||!first)return;
        var bar=document.createElement("div");bar.className="bru-workspace-divider";bar.setAttribute("role","separator");bar.setAttribute("aria-orientation","vertical");bar.setAttribute("aria-label","Ширина панели инструментов");bar.tabIndex=0;
        workspace.insertBefore(bar,tools);workspace.classList.add("bru-resizable-workspace");
        var key="bru.workspace."+location.pathname;function tv(){return document.documentElement.dataset.bruLayout==="tv";}function defaultWidth(){return tv()?480:360;}function storageKey(){return key+(tv()?".tv":"");}function loadWidth(){try{return Number(localStorage.getItem(storageKey()))||defaultWidth();}catch(_){return defaultWidth();}}var preferred=loadWidth();
        var drag=null,ro=null,abort=new AbortController(),signal=abort.signal;
        function bounds(){var w=workspace.clientWidth,min=tv()?350:300;return {min:min,max:Math.max(min,Math.min(w-420,w*.56))};}
        function apply(value,persist){var b=bounds(),v=M.clamp(value,b.min,b.max);workspace.style.setProperty("--bru-tool-width",v+"px");bar.setAttribute("aria-valuemin",b.min);bar.setAttribute("aria-valuemax",Math.round(b.max));bar.setAttribute("aria-valuenow",Math.round(v));bar.setAttribute("aria-valuetext",Math.round(v)+" пикселей");if(persist){preferred=v;try{localStorage.setItem(storageKey(),String(v));}catch(_){}}}
        function current(){return parseFloat(workspace.style.getPropertyValue("--bru-tool-width"))||preferred;}
        function on(target,type,fn){target.addEventListener(type,fn,{signal:signal});}
        function end(e,save){if(!drag||e&&e.pointerId!==drag.id)return;drag=null;workspace.classList.remove("bru-resizing");if(save)apply(current(),true);else apply(preferred,false);}
        on(bar,"pointerdown",function(e){if(e.button!==0||drag)return;e.preventDefault();drag={id:e.pointerId,x:e.clientX,width:current()};bar.setPointerCapture(e.pointerId);workspace.classList.add("bru-resizing");});
        on(bar,"pointermove",function(e){if(drag&&drag.id===e.pointerId)apply(drag.width+drag.x-e.clientX,false);});
        on(bar,"pointerup",function(e){end(e,true);});on(bar,"pointercancel",function(e){end(e,false);});on(bar,"lostpointercapture",function(e){end(e,false);});on(window,"blur",function(){end(null,false);});
        on(bar,"keydown",function(e){var v=current(),b=bounds();if(e.key==="ArrowLeft")v+=20;else if(e.key==="ArrowRight")v-=20;else if(e.key==="Home")v=b.min;else if(e.key==="End")v=b.max;else return;e.preventDefault();apply(v,true);});
        on(bar,"dblclick",function(){apply(defaultWidth(),true);});
        on(document,"bru-displaychange",function(){if(drag)end(null,false);preferred=loadWidth();apply(preferred,false);});
        if(window.ResizeObserver){ro=new ResizeObserver(function(){if(!drag)apply(preferred,false);});ro.observe(workspace);}
        splitters.set(workspace,{destroy:function(){abort.abort();if(ro)ro.disconnect();}});apply(preferred,false);
    }
    var observed=new Set();
    function decorate(){
        decorateRows();observed.forEach(function(w){if(!w.isConnected){var s=splitters.get(w);if(s)s.destroy();observed.delete(w);}});
        document.querySelectorAll(".bru-main .bru-workspace").forEach(function(w){setupSplit(w);observed.add(w);});
        if(activeMenu&&activeMenu._anchor&&!activeMenu._anchor.isConnected)activeMenu.closePanel();
    }
    var old=ui.decorate;ui.decorate=function(){var result=old.apply(this,arguments);decorate();return result;};
    document.addEventListener("click",function(e){var b=e.target.closest("[data-luna-row-menu]");if(b){e.preventDefault();rowMenu(b.closest("tr"),b);}});
    document.addEventListener("contextmenu",function(e){if(e.target.closest("input,button,textarea,a"))return;var row=e.target.closest(".bru-main :is(.lab6-car-table,.lab7-table,.lab8-table) tbody tr"),b=row&&row.querySelector("[data-luna-row-menu]");if(b){e.preventDefault();rowMenu(row,b);}});
    window.addEventListener("pagehide",function(){if(activeMenu)activeMenu.closePanel();});
    ui.openCommands=openCommands;
})();
