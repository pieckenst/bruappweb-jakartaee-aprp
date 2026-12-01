/* Enyo 1 extension: page motion, panel-size layout and interaction feedback.
   Uses native browser capabilities progressively; no changes to server routes or Faces forms. */
(function(){
    'use strict';
    var ui=window.BruUI, root=document.documentElement;
    if(!ui||!window.enyo)return;
    var sharedMotion=enyo.LunaMotion;
    var reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    var observed=new Set(), widths=new WeakMap(), seenRows=new WeakSet(), animations=new WeakMap();
    var observer, installed=false, initial=true, transitioning=false, navTimer, navTimeout, navHost, navOverlay, working, scrollFrame=0;
    var layoutNodes='.bru-header,.bru-nav,.bru-footer,.bru-hero,.bru-panel,.bru-launch';
    var recordNodes='.bru-table-wrap tbody tr';
    var controlSelector='button,input[type=button],input[type=submit],a.bru-nav-item,a.bru-launch,summary,[role=button],.enyo-button';
    function animate(node,frames,options){
        if(reduced.matches||!node||!node.animate)return;
        var previous=animations.get(node);if(previous)previous.cancel();
        try{var a=node.animate(frames,options);animations.set(node,a);
            a.onfinish=a.oncancel=function(){if(animations.get(node)===a)animations.delete(node);};
        }catch(_){}
    }
    function snapshot(selector,scope){
        var positions=new Map();
        if(reduced.matches)return positions;
        Array.from((scope||document).querySelectorAll(selector)).slice(0,140).forEach(function(n){
            var r=n.getBoundingClientRect();if(r.width&&r.height)positions.set(n,r);
        });
        return positions;
    }
    function flip(before){
        // Read all final positions before writing any transforms.
        var finalPositions=new Map();
        before.forEach(function(r,n){if(n.isConnected)finalPositions.set(n,n.getBoundingClientRect());});
        before.forEach(function(r,n){
            var t=finalPositions.get(n);if(!t||!t.width||!t.height)return;
            var dx=r.left-t.left,dy=r.top-t.top;
            if(Math.abs(dx)+Math.abs(dy)>2){
                animate(n,[{transform:'translate('+dx+'px,'+dy+'px)',opacity:.78},{transform:'translate(0,0)',opacity:1}],{duration:280,easing:sharedMotion?sharedMotion.easing.standard:'cubic-bezier(.22,.75,.22,1)'});
            }else if(Math.abs(r.width-t.width)>12||Math.abs(r.height-t.height)>12){
                animate(n,[{opacity:.72},{opacity:1}],{duration:210,easing:'ease-out'});
            }
        });
    }
    function widthFor(table){
        var tv=root.dataset.bruLayout==='tv', font=parseFloat(getComputedStyle(table).fontSize)||15;
        if(table.classList.contains('lab8-table'))return Math.max(tv?900:760,Math.ceil(font*48));
        if(table.classList.contains('lab7-table'))return tv?480:400;
        return tv?380:330;
    }
    function measure(wrap){
        if(!wrap.isConnected)return;
        var table=wrap.querySelector('table');if(!table)return;
        var width=wrap.clientWidth, limit=widthFor(table);
        if(!width)return;
        var previous=widths.get(wrap);
        // Hysteresis avoids repeatedly switching close to a breakpoint.
        var cards=previous===undefined?width<limit:previous?width<limit+20:width<limit-10;
        if(previous===cards&&wrap.classList.contains('bru-auto-cards')===cards)return;
        var before=(!initial&&!transitioning&&root.dataset.bruRecords==='auto'&&previous!==undefined)?snapshot('tbody tr',wrap):null;
        widths.set(wrap,cards);
        wrap.classList.toggle('bru-auto-cards',cards);
        if(before)flip(before);
    }
    function updateScroll(){
        if(scrollFrame)return;
        scrollFrame=requestAnimationFrame(function(){
            scrollFrame=0;var main=document.querySelector('.bru-main');
            if(!main)return;
            var max=Math.max(0,main.scrollHeight-main.clientHeight);
            root.style.setProperty('--bru-scroll-progress',String(max?Math.max(0,Math.min(1,main.scrollTop/max)):0));
            root.classList.toggle('bru-scrolled',main.scrollTop>160);
        });
    }
    function refresh(){
        var wrappers=Array.from(document.querySelectorAll('.bru-main .bru-table-wrap'));
        observed.forEach(function(w){if(!w.isConnected){if(observer)observer.unobserve(w);observed.delete(w);}});
        wrappers.forEach(function(w){if(!observed.has(w)){observed.add(w);if(observer)observer.observe(w);}measure(w);});
        document.querySelectorAll('.bru-table-wrap tbody tr').forEach(function(row,i){
            if(seenRows.has(row))return;seenRows.add(row);
            if(!initial&&i<16)animate(row,[{opacity:.35,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:200,delay:Math.min(i*15,120),easing:'ease-out'});
        });
        initial=false;updateScroll();
    }
    var oldDecorate=ui.decorate;
    ui.decorate=function(){var result=oldDecorate.apply(this,arguments);refresh();return result;};
    ['toggleLayout','records'].forEach(function(name){
        var original=ui[name];
        ui[name]=function(){
            var before=snapshot(name==='records'?recordNodes:layoutNodes), value;
            transitioning=true;
            try{value=original.apply(this,arguments);refresh();}
            finally{transitioning=false;}
            flip(before);return value;
        };
    });
    var oldBusy=ui.busy;
    ui.busy=function(active,message){
        if(working){working.removeAttribute('data-bru-working');working=null;}
        if(active&&document.activeElement&&document.activeElement.matches(controlSelector)){
            working=document.activeElement;working.setAttribute('data-bru-working','true');
        }
        return oldBusy.apply(this,arguments);
    };
    enyo.kind({name:'BruMotionOverlay',kind:'Control',className:'bru-navigation-overlay',components:[
        {kind:'enyo.LunaSpinner',className:'bru-navigation-spinner',variant:'cycle',domAttributes:{'aria-hidden':'true'}},
        {components:[{name:'heading',nodeTag:'strong',content:'Открытие страницы…'},{name:'detail',nodeTag:'small',content:'Загрузка представления с сервера'},{name:'dismiss',kind:'enyo.MotionButton',className:'bru-button bru-navigation-dismiss',content:'Скрыть',showing:false,onclick:'dismissOverlay'}]}
    ],setDestination:function(title){this.$.heading.setContent(title||'Открытие страницы…');this.$.detail.setContent('Загрузка представления с сервера');this.$.dismiss.setShowing(false);},slow:function(){this.$.detail.setContent('Сервер отвечает дольше обычного. Можно скрыть индикатор или продолжить ожидание.');this.$.dismiss.setShowing(true);},dismissOverlay:function(){hideNavigation();}});
    function hideNavigation(){
        clearTimeout(navTimer);clearTimeout(navTimeout);
        if(navHost)navHost.hidden=true;
    }
    function showNavigation(title){
        if(!navHost){
            navHost=document.createElement('div');navHost.className='bru-navigation-overlay-host';navHost.hidden=true;
            navHost.setAttribute('role','status');navHost.setAttribute('aria-live','polite');document.body.appendChild(navHost);
            navOverlay=new BruMotionOverlay();navOverlay.renderInto(navHost);navOverlay.removeClass('enyo-fit');
        }
        navOverlay.setDestination(title);
        navHost.hidden=false;
    }
    function navigationClick(e){
        if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
        var a=e.target.closest('a.bru-nav-item[href],a.bru-launch[href]');
        if(!a||a.hasAttribute('download')||(a.target&&a.target!=='_self'))return;
        var url;try{url=new URL(a.href,location.href);}catch(_){return;}
        if(url.origin!==location.origin||url.href===location.href||url.pathname===location.pathname&&url.search===location.search)return;
        hideNavigation();
        var label=a.querySelector('.bru-nav-name,strong');
        var title=label?label.textContent.trim():'Открытие страницы';
        // Never delay or intercept the real navigation. Slow responses get a loader.
        navTimer=setTimeout(function(){showNavigation(title);},130);
        navTimeout=setTimeout(function(){if(navOverlay&&navHost&&!navHost.hidden)navOverlay.slow();},20000);
    }
    function closeWithMotion(component,value){
        var n=component.hasNode();
        if(!n||!n.open||component.bruClosing)return;
        // The first decision wins, including Escape during the exit animation.
        component.bruClosing=true;
        var completed=false, timer, animation;
        function done(){
            if(completed)return;
            completed=true;clearTimeout(timer);component.bruClosing=false;
            if(n.open&&n.isConnected&&component.hasNode()===n)n.close(value);
            component.cancelNodeMotion();
        }
        if(reduced.matches||!n.animate){done();return;}
        try{
            animation=component.animateNode([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(9px) scale(.98)'}],{duration:135,easing:'ease-in'});
            if(!animation){done();return;}
            // Older WAAPI implementations expose events but not finished promises.
            if(animation.finished&&typeof animation.finished.then==='function')animation.finished.then(done,done);
            else if(animation.addEventListener){animation.addEventListener('finish',done);animation.addEventListener('cancel',done);}
            else{animation.onfinish=done;animation.oncancel=done;}
            timer=setTimeout(done,240);
        }catch(_){done();}
    }
    if(window.BruConfirmDialog){
        var previousRendered=BruConfirmDialog.prototype.rendered;
        BruConfirmDialog.prototype.rendered=function(){
            previousRendered.apply(this,arguments);
            var n=this.hasNode(),self=this;
            if(n&&!n.bruCancelBound){n.bruCancelBound=true;n.addEventListener('cancel',function(e){e.preventDefault();if(!self.bruClosing)closeWithMotion(self,'no');});}
        };
        BruConfirmDialog.prototype.cancelDialog=function(){closeWithMotion(this,'no');};
        BruConfirmDialog.prototype.acceptDialog=function(){closeWithMotion(this,'yes');};
    }
    function install(){
        if(installed)return;installed=true;
        if(window.ResizeObserver){
            observer=new ResizeObserver(function(entries){entries.forEach(function(e){measure(e.target);});});
            // decorate() can have discovered tables before mount() installed the observer.
            observed.forEach(function(w){if(w.isConnected)observer.observe(w);});
        }
        refresh();
        window.addEventListener('resize',function(){refresh();},{passive:true});
        var scrollMain=document.querySelector('.bru-main');
        if(scrollMain)scrollMain.addEventListener('scroll',updateScroll,{passive:true});
        updateScroll();
        document.addEventListener('click',navigationClick);
        window.addEventListener('pagehide',hideNavigation);
        window.addEventListener('pageshow',hideNavigation);
        window.addEventListener('pageswap',hideNavigation);
        // A browser can implement same-document transitions but not cross-document ones.
        // On unsupported browsers keep an ordinary entrance animation.
        if(!('onpagereveal' in window)||!('onpageswap' in window))root.classList.add('bru-page-fallback');
        // Pointer state is cleaned up even if the pointer leaves or is cancelled.
        var pressed=new Map();
        function releasePointer(id){
            var n=pressed.get(id);pressed.delete(id);
            if(n&&!Array.from(pressed.values()).includes(n))n.classList.remove('bru-pressed');
        }
        function releaseAll(){pressed.forEach(function(n){n.classList.remove('bru-pressed');});pressed.clear();}
        document.addEventListener('pointerdown',function(e){
            releasePointer(e.pointerId);if(e.button!==0)return;
            var n=e.target.closest(controlSelector);if(n&&!n.disabled){pressed.set(e.pointerId,n);n.classList.add('bru-pressed');}
        },{passive:true});
        ['pointerup','pointercancel','lostpointercapture'].forEach(function(type){window.addEventListener(type,function(e){releasePointer(e.pointerId);},{passive:true});});
        window.addEventListener('blur',releaseAll);
        window.addEventListener('pagehide',releaseAll);
    }
    var oldMount=ui.mount;
    ui.mount=function(){var result=oldMount.apply(this,arguments);install();return result;};
    ui.motion={refresh:refresh,animate:animate,showNavigation:showNavigation,hideNavigation:hideNavigation};
})();
