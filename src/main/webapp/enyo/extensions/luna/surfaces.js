/* Popup stacking and notification service, independent of server pages. */
(function(){
    var M=enyo.LunaMotion;
    function btn(label,cls,fn){var b=document.createElement("button");b.type="button";b.className=cls;b.textContent=label;b.onclick=fn;return b;}
    enyo.kind({name:"enyo.LunaToast",kind:"enyo.LunaBoundControl",className:"luna-toast luna-surface",published:{message:"",severity:"success",actionLabel:""},events:{onDismiss:"",onAction:""},
        components:[{name:"symbol",className:"luna-toast-symbol",domAttributes:{"aria-hidden":"true"}},{name:"message",className:"luna-toast-message"},{name:"actions",className:"luna-toast-actions"}],
        create:function(){this.inherited(arguments);this.addClass("luna-toast");this.addClass("luna-surface");this.setAttribute("data-surface","graphite");},
        rendered:function(){this.inherited(arguments);this.syncToast();},
        messageChanged:function(){this.syncToast();},severityChanged:function(){this.syncToast();},actionLabelChanged:function(){this.syncToast();},
        syncToast:function(){var n=this.hasNode();if(!n)return;var self=this,a=this.$.actions.hasNode();n.dataset.severity=this.severity;var symbol=this.$.symbol.hasNode();if(symbol&&enyo.LunaIcons){var glyph={success:"check",error:"error",warning:"warning",info:"info"}[this.severity]||"info";symbol.replaceChildren(enyo.LunaIcons.create(glyph));}n.setAttribute("role",this.severity==="error"?"alert":"status");this.$.message.setContent(String(this.message||""));a.replaceChildren();if(this.actionLabel)a.appendChild(btn(this.actionLabel,"luna-toast-action",function(){self.doAction();}));var dismiss=btn("×","luna-toast-dismiss",function(){self.doDismiss();});dismiss.setAttribute("aria-label","Закрыть уведомление");if(enyo.LunaIcons)dismiss.replaceChildren(enyo.LunaIcons.create("close"));a.appendChild(dismiss);}
    });
    var queue=[],active=new Map(),host=null,serial=0;
    function root(){if(host&&host.isConnected)return host;host=document.createElement("div");host.className="luna-toast-stack";host.setAttribute("aria-label","Уведомления");document.body.appendChild(host);return host;}
    function pause(item){if(item.timer!=null){clearTimeout(item.timer);item.timer=null;item.remaining=Math.max(0,item.deadline-performance.now());}}
    function resume(item){if(item.closing||item.timer!=null||item.persistent||item.hold.size||document.hidden)return;item.deadline=performance.now()+item.remaining;item.timer=setTimeout(function(){item.timer=null;dismiss(item.id);},item.remaining);}
    function pump(){while(active.size<3&&queue.length){var item=queue.shift(),slot=document.createElement("div");slot.className="luna-toast-slot";root().appendChild(slot);var c=new enyo.LunaToast({message:item.message,severity:item.severity,actionLabel:item.actionLabel});item.component=c;item.slot=slot;item.hold=new Set();active.set(item.id,item);c.doDismiss=function(){dismiss(item.id);};c.doAction=function(){if(item.closing)return;dismiss(item.id);if(item.action)item.action();};c.renderInto(slot);c.removeClass("enyo-fit");var n=c.hasNode();
        n.addEventListener("pointerenter",function(){item.hold.add("pointer");pause(item);});n.addEventListener("pointerleave",function(){item.hold.delete("pointer");resume(item);});n.addEventListener("focusin",function(){item.hold.add("focus");pause(item);});n.addEventListener("focusout",function(e){if(!n.contains(e.relatedTarget)){item.hold.delete("focus");resume(item);}});
        M.animate(n,[{opacity:0,transform:"translateY(12px) scale(.97)"},{opacity:1,transform:"none"}],{duration:200,easing:M.easing.standard});resume(item);}}
    function dismiss(id){var q=queue.findIndex(function(i){return i.id===id;});if(q>=0){queue.splice(q,1);return true;}var item=active.get(id);if(!item||item.closing)return false;item.closing=true;pause(item);var n=item.component.hasNode(),finished=false;function done(){if(finished)return;finished=true;M.cancel(n);item.component.destroy();item.slot.remove();active.delete(id);pump();}
        var a=M.animate(n,[{opacity:Number(getComputedStyle(n).opacity)||1,transform:"none"},{opacity:0,transform:"translateY(10px) scale(.97)"}],{duration:150,easing:M.easing.standard,fill:"both"});if(a){a.addEventListener("finish",done,{once:true});a.addEventListener("cancel",done,{once:true});}else done();return true;}
    enyo.LunaNotifications={show:function(options){if(typeof options==="string")options={message:options};var msg=String(options.message||""),severity=["success","error","warning","info"].includes(options.severity)?options.severity:"info";var id=++serial,persistent=options.duration===0,remaining=persistent?0:Math.max(1000,Number(options.duration)||4500);
        queue.push({id:id,message:msg,severity:severity,persistent:persistent,remaining:remaining,action:typeof options.action==="function"?options.action:null,actionLabel:options.actionLabel||""});document.dispatchEvent(new CustomEvent("luna-notification",{detail:{id:id,message:msg,severity:severity}}));pump();return id;},dismiss:dismiss,clear:function(){queue.length=0;Array.from(active.keys()).forEach(dismiss);},count:function(){return active.size+queue.length;}};
    document.addEventListener("visibilitychange",function(){active.forEach(function(item){if(document.hidden)pause(item);else resume(item);});});
    // Native Enyo's popup-layer stack must not reuse a z-index while a higher
    // sibling remains open after a non-LIFO close.
    var pop=enyo.BasicPopup.prototype,oldZ=pop.applyZIndex,oldClose=pop.prepareClose,live=new Set(),top=120;
    pop.applyZIndex=function(){oldZ.apply(this,arguments);top=Math.max(top+2,Number(this._zIndex)||0);this._zIndex=top;this.applyStyle("z-index",top);live.add(this);};
    pop.prepareClose=function(){try{return oldClose.apply(this,arguments);}finally{live.delete(this);if(!live.size)top=120;}};
    enyo.LunaPopupStack={topModal:function(){return Array.from(live).filter(function(p){return p.isOpen&&p.modal&&p.hasNode()&&p.showing;}).sort(function(a,b){return b._zIndex-a._zIndex;})[0]||null;}};
    // Upgrade original Toaster while keeping Animator and all public events.
    var toaster=enyo.Toaster.prototype,start=toaster.startAnimate,animate=toaster.animate,finish=toaster.finishAnimate;
    toaster.startAnimate=function(from,to){var a=this.getAnimator(),current=a.isAnimating()&&Number.isFinite(this._lunaPercent)?this._lunaPercent:from;a.setDuration(M.reduced()?0:Math.max(70,Math.abs(to-current)*2.5)*M.timeScale());return start.call(this,current,to);};
    toaster.animate=function(sender,value){this._lunaPercent=value;animate.apply(this,arguments);var n=this.hasNode();if(n){n.style.transform=n.style.webkitTransform;this.domStyles.transform=n.style.transform;}};
    toaster.finishAnimate=function(sender,value){this._lunaPercent=value;if(this.isOpen){this.$.animator.setNode(null);}else{this.hide();this.$.animator.setNode(null);}};
    var oldDrag=toaster.dragstartHandler;toaster.dragstartHandler=function(sender,e){if(this.isDraggableEvent(e)){this.getAnimator().stop();this._lunaPercent=null;}return oldDrag.apply(this,arguments);};
})();
