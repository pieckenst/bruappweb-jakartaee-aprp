/* Shared Enyo 1 components. Native controls inside the content keep JSP/JSF semantics. */
(function () {
    var pages = [
        {id:'home', icon:'⌂', name:'Обзор', detail:'Среда выполнения', url:'index.jsp'},
        {id:'lab6', icon:'06', name:'ЛР № 6', detail:'Spring MVC', url:'my.htm'},
        {id:'lab7', icon:'07', name:'ЛР № 7', detail:'Hibernate / SQL', url:'lab7.jsp'},
        {id:'lab8', icon:'08', name:'ЛР № 8', detail:'Jakarta Faces', url:'lab8.xhtml'}
    ];
    function store(key, value) { try { if (value !== undefined) localStorage.setItem('bru.'+key,value); else return localStorage.getItem('bru.'+key); } catch (_) {} }
    function setting(key, allowed, fallback) { var v=store(key); return allowed.indexOf(v)>=0?v:fallback; }
    function base() { var e=document.querySelector('[data-base]'); return e ? e.getAttribute('data-base') : './'; }
    function safe(value) { return String(value == null ? '' : value).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
    var ui=window.BruUI={
        pages:pages, escape:safe, base:base,
        init:function(){
            var root=document.documentElement;
            root.dataset.bruTheme=setting('theme',['light','dark'],'light');
            root.dataset.bruLayout=setting('layout',['auto','tv'],'auto');
            root.dataset.bruRecords=setting('records',['auto','table','cards'],'auto');
        },
        toggleTheme:function(){var r=document.documentElement;r.dataset.bruTheme=r.dataset.bruTheme==='dark'?'light':'dark';store('theme',r.dataset.bruTheme);},
        toggleLayout:function(){var r=document.documentElement;r.dataset.bruLayout=r.dataset.bruLayout==='tv'?'auto':'tv';store('layout',r.dataset.bruLayout);},
        records:function(mode){document.documentElement.dataset.bruRecords=mode;store('records',mode);ui.decorate();},
        status:function(message, type){var node=document.querySelector('.bru-live-status');if(node){node.textContent=message;node.dataset.state=type||'idle';}},
        busy:function(active, message){var main=document.querySelector('.bru-main');if(main){main.setAttribute('aria-busy',String(active));main.classList.toggle('bru-busy',active);} if(active)ui.status(message||'Выполняется запрос…','busy');else{var status=document.querySelector('.bru-live-status');if(status&&status.dataset.state==='busy')ui.status('Готово','idle');}},
        notify:function(message,type){var el=document.querySelector('.bru-toast');if(!el){el=document.createElement('div');el.className='bru-toast';el.setAttribute('role','status');document.body.appendChild(el);}el.textContent=message;el.dataset.state=type||'success';el.classList.add('visible');clearTimeout(ui.toastTimer);ui.toastTimer=setTimeout(function(){el.classList.remove('visible');},4500);ui.status(message,type||'success');},
        decorate:function(){
            document.querySelectorAll('.bru-main table.lab6-car-table,.bru-main table.lab7-table,.bru-main table.lab8-table').forEach(function(table){
                var labels=Array.from(table.querySelectorAll('thead th')).map(function(th){return th.textContent.trim();});
                table.querySelectorAll('tbody tr').forEach(function(tr){Array.from(tr.cells).forEach(function(td,i){if(td.dataset.label!==labels[i])td.dataset.label=labels[i]||'';});});
                if(!table.parentElement.classList.contains('bru-table-wrap')){var wrap=document.createElement('div');wrap.className='bru-table-wrap';wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','Таблица данных');table.parentNode.insertBefore(wrap,table);wrap.appendChild(table);}
            });
            document.querySelectorAll('[data-count-target]').forEach(function(el){var target=document.getElementById(el.dataset.countTarget);if(target){var n=target.dataset.lunaCount!==undefined?Number(target.dataset.lunaCount):target.querySelectorAll('tbody tr').length; if(el.textContent!==String(n))el.textContent=n;}});
            document.querySelectorAll('input[placeholder]').forEach(function(input){if(!input.getAttribute('aria-label')&&!input.labels?.length)input.setAttribute('aria-label',input.placeholder);});
            document.querySelectorAll('[data-record-mode]').forEach(function(b){var active=b.dataset.recordMode===document.documentElement.dataset.bruRecords;b.setAttribute('aria-pressed',String(active));});
        },
        mount:function(){
            ui.decorate(); if(ui.observer) return;
            var main=document.querySelector('.bru-main');if(main){ui.observer=new MutationObserver(function(){if(!ui.pending){ui.pending=true;requestAnimationFrame(function(){ui.pending=false;ui.decorate();});}});ui.observer.observe(main,{childList:true,subtree:true});}
            document.addEventListener('click',function(e){var button=e.target.closest('[data-record-mode]');if(button)ui.records(button.dataset.recordMode);});
            document.addEventListener('keydown',function(e){
                if(e.defaultPrevented||document.documentElement.dataset.bruLayout!=='tv'||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('textarea,select,input:not([type=button]):not([type=submit]):not([type=reset]):not([type=checkbox]):not([type=radio])')||e.target.isContentEditable)return;
                var active=document.activeElement, rect=active.getBoundingClientRect();var x=rect.left+rect.width/2,y=rect.top+rect.height/2;
                var scope=document.querySelector('dialog[open]')||document;var nodes=Array.from(scope.querySelectorAll('a[href],button,input:not([type=hidden]),select,summary,[tabindex="0"]')).filter(function(n){return !n.disabled&&n.getAttribute('aria-disabled')!=='true'&&n.tabIndex>=0&&n.getClientRects().length&&getComputedStyle(n).visibility==='visible'&&!n.closest('[inert],[hidden]')&&n!==active;});
                if(active===document.body||!scope.contains(active)){if(nodes[0]){e.preventDefault();nodes[0].focus();}return;}
                var best=null, score=Infinity;
                nodes.forEach(function(n){var r=n.getBoundingClientRect(),dx=r.left+r.width/2-x,dy=r.top+r.height/2-y;var h=e.key==='ArrowLeft'||e.key==='ArrowRight',primary=h?dx:dy,secondary=h?dy:dx;if((e.key==='ArrowLeft'||e.key==='ArrowUp')?primary>=-2:primary<=2)return;var cost=Math.abs(primary)+Math.abs(secondary)*3;if(cost<score){score=cost;best=n;}});
                if(best){e.preventDefault();best.focus();best.scrollIntoView({block:'nearest',inline:'nearest'});}
            });
        },
        confirm:function(message){
            if(typeof HTMLDialogElement==='undefined'||!HTMLDialogElement.prototype.showModal)return Promise.resolve(window.confirm(message));
            if(ui.confirmPending)return Promise.resolve(false);
            ui.confirmPending=true;
            return new Promise(function(resolve){
                var previous=document.activeElement, host=document.createElement('div'), dialog;
                document.body.appendChild(host);
                function finish(value){ui.confirmPending=false;if(dialog)dialog.destroy();host.remove();if(previous&&previous.isConnected)previous.focus();resolve(value);}
                try{
                    dialog=new BruConfirmDialog({message:message});dialog.renderInto(host);
                    var node=dialog.hasNode();node.addEventListener('close',function(){finish(node.returnValue==='yes');},{once:true});
                    node.showModal();dialog.$.cancel.hasNode().focus();
                }catch(e){finish(window.confirm(message));}
            });
        },
        recordSwitcher:function(){return '<div class="bru-segment" role="group" aria-label="Вид записей"><button type="button" data-record-mode="auto">Авто</button><button type="button" data-record-mode="table">Таблица</button><button type="button" data-record-mode="cards">Карточки</button></div>';},
        hero:function(number,title,subtitle){return '<section class="bru-hero"><div class="bru-emblem">'+safe(number)+'</div><div><div class="bru-kicker">Лабораторная работа</div><h1>'+safe(title)+'</h1><p>'+safe(subtitle)+'</p></div></section>';},
        panel:function(title,body,extra){return '<section class="bru-panel '+(extra||'')+'"><h2>'+safe(title)+'</h2><div class="bru-panel-body">'+body+'</div></section>';},
        theory:function(body){return '<details class="bru-panel bru-theory"><summary>Теоретическая справка</summary><div class="bru-panel-body">'+body+'</div></details>';}
    };
    ui.init();
    enyo.kind({name:'BruHeader',kind:'Control',className:'bru-header',published:{page:'home'},components:[
        {className:'bru-brand',components:[{className:'bru-brand-icon',content:'BRU'},{components:[{className:'bru-brand-title',content:'Распределённые приложения'},{className:'bru-brand-sub',content:'Практикум · Jakarta EE'}]}]},
        {className:'bru-header-actions',components:[{name:'theme',kind:'enyo.MotionButton',nodeTag:'button',domAttributes:{type:'button','aria-label':'Переключить тему'},className:'bru-button bru-compact',content:'Тема',onclick:'changeTheme'}, {name:'layout',kind:'enyo.MotionButton',nodeTag:'button',domAttributes:{type:'button','aria-label':'Режим большого экрана'},className:'bru-button bru-compact',content:'TV',onclick:'changeLayout'},{name:'settings',kind:'enyo.MotionButton',className:'bru-button bru-compact',content:'Настройки',domAttributes:{type:'button','aria-haspopup':'dialog','aria-expanded':'false'},onclick:'openSettings'}]}
    ],rendered:function(){this.inherited(arguments);this.sync();},sync:function(){this.$.theme.setContent(document.documentElement.dataset.bruTheme==='dark'?'Светлая':'Тёмная');this.$.layout.setContent(document.documentElement.dataset.bruLayout==='tv'?'Авто':'TV');this.$.layout.setAttribute('aria-pressed',String(document.documentElement.dataset.bruLayout==='tv'));},changeTheme:function(){ui.toggleTheme();this.sync();},changeLayout:function(){ui.toggleLayout();this.sync();},openSettings:function(){enyo.LunaTheme.open(this.$.settings.hasNode());}});
    enyo.kind({name:'BruNavigation',kind:'Control',nodeTag:'nav',className:'bru-nav',published:{page:'home'},domAttributes:{'aria-label':'Лабораторные работы'},create:function(){this.inherited(arguments);this.createComponent({className:'bru-nav-title',content:'РАБОЧАЯ ОБЛАСТЬ'});var self=this;pages.forEach(function(p){self.createComponent({nodeTag:'a',className:'bru-nav-item'+(p.id===self.page?' selected':''),domAttributes:{href:base()+p.url,'aria-current':p.id===self.page?'page':null},components:[{className:'bru-nav-icon',content:p.icon},{className:'bru-nav-text',components:[{className:'bru-nav-name',content:p.name},{className:'bru-nav-detail',content:p.detail}]}]});});}});
    enyo.kind({name:'BruFooter',kind:'Control',nodeTag:'footer',className:'bru-footer',published:{technology:'Jakarta EE'},components:[{className:'bru-footer-tech',name:'tech'},{kind:'enyo.MotionButton',className:'bru-button bru-scroll-top',content:'↑',domAttributes:{type:'button','aria-label':'В начало страницы',title:'В начало страницы'},onclick:'goTop'},{className:'bru-live-status',name:'status',domAttributes:{role:'status','aria-live':'polite'},content:'Готово'}],create:function(){this.inherited(arguments);this.$.tech.setContent(this.technology);},goTop:function(){var main=document.querySelector('.bru-main');if(main)main.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}});
    enyo.kind({name:'BruConfirmDialog',kind:'Control',nodeTag:'dialog',className:'bru-dialog',published:{message:''},domAttributes:{'aria-label':'Подтверждение действия'},components:[
        {className:'bru-dialog-title',content:'Подтверждение'},
        {className:'bru-dialog-body',name:'messageText'},
        {className:'bru-dialog-actions',components:[
            {name:'cancel',kind:'enyo.MotionButton',nodeTag:'button',domAttributes:{type:'button'},className:'bru-button',content:'Отмена',onclick:'cancelDialog'},
            {kind:'enyo.MotionButton',nodeTag:'button',domAttributes:{type:'button'},className:'bru-button bru-confirm-delete',content:'Удалить',onclick:'acceptDialog'}
        ]}
    ],create:function(){this.inherited(arguments);this.$.messageText.setContent(this.message);},cancelDialog:function(){this.hasNode().close('no');},acceptDialog:function(){this.hasNode().close('yes');}});
    enyo.kind({name:'BruShell',kind:'Control',className:'bru-shell',published:{page:'home',technology:'Jakarta EE'},components:[{kind:'BruHeader',name:'header'},{kind:'BruNavigation',name:'navigation'},{kind:'enyo.NativeScroller',nodeTag:'main',name:'content',className:'bru-main',allowHtml:true,domAttributes:{'aria-label':'Содержимое лабораторной работы'}},{kind:'BruFooter',name:'footer'}],create:function(){this.inherited(arguments);this.$.navigation.destroy();this.createComponent({kind:'BruNavigation',name:'navigation',page:this.page});this.$.footer.setTechnology(this.technology);this.$.footer.$.tech.setContent(this.technology);}});
})();
