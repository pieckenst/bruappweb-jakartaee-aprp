/* Independent navigation, toolbar and focus primitives for Enyo 1. */
(function(){
    var M=enyo.LunaMotion;
    function element(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=String(text);return n;}
    function actionable(n){return n&&!n.disabled&&n.getAttribute("aria-disabled")!=="true"&&n.tabIndex>=0&&n.getClientRects().length&&getComputedStyle(n).visibility==="visible"&&!n.closest("[inert],[hidden]");}
    function rect(n){var r=n.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};}
    function score(a,b,key){
        var horizontal=key==="ArrowLeft"||key==="ArrowRight",sign=key==="ArrowLeft"||key==="ArrowUp"?-1:1;
        var ac=horizontal?(a.left+a.right)/2:(a.top+a.bottom)/2,bc=horizontal?(b.left+b.right)/2:(b.top+b.bottom)/2,delta=(bc-ac)*sign;
        if(delta<=2)return Infinity;
        var a0=horizontal?a.top:a.left,a1=horizontal?a.bottom:a.right,b0=horizontal?b.top:b.left,b1=horizontal?b.bottom:b.right;
        var gap=Math.max(0,b0-a1,a0-b1),cross=Math.abs((a0+a1-b0-b1)/2),edge=Math.max(0,sign>0?(horizontal?b.left-a.right:b.top-a.bottom):(horizontal?a.left-b.right:a.top-b.bottom));
        return edge+delta*.22+gap*4+cross*.65+(gap>0?40:0);
    }
    var selector="a[href],button,input:not([type=hidden]),select,summary,[tabindex]";
    function scope(){var dialogs=Array.from(document.querySelectorAll("dialog[open]")).reverse(),native=dialogs.find(function(n){return n.matches(":modal");});if(native)return native;var popup=enyo.LunaPopupStack&&enyo.LunaPopupStack.topModal();return popup&&popup.hasNode()||dialogs[0]||document;}
    var installs=new WeakMap();
    enyo.LunaSpatial={score:score,find:function(active,key,root){root=root||scope();var choices=Array.from(root.querySelectorAll(selector)).filter(actionable);if(!active||active===document.body||!root.contains(active))return choices[0]||null;var a=rect(active),best=null,value=Infinity;choices.forEach(function(n){if(n===active)return;var cost=score(a,rect(n),key);if(cost<value){value=cost;best=n;}});return best;},
        install:function(root,enabled){if(installs.has(root))return installs.get(root);var abort=new AbortController(),signal=abort.signal;
            root.addEventListener("keydown",function(e){if(!enabled()||e.defaultPrevented||!/^Arrow(Left|Right|Up|Down)$/.test(e.key)||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;var target=e.target;if(!(target instanceof Element))return;
                if(target.isContentEditable||target.closest("textarea,select,input:not([type=button]):not([type=submit]):not([type=reset]):not([type=checkbox]),[role=listbox],[role=grid],[role=slider],[role=radiogroup],[role=separator]"))return;
                var next=enyo.LunaSpatial.find(document.activeElement,e.key,scope());if(next){e.preventDefault();next.focus({preventScroll:true});next.scrollIntoView({block:"nearest",inline:"nearest",behavior:M.reduced()?"instant":"smooth"});}
            },{signal:signal});
            var dispose=function(){abort.abort();installs.delete(root);};installs.set(root,dispose);return dispose;}
    };
    /* A persistent toolbar has independent clocks for title, back affordance and
       commands. A new request samples the current visual state before cancellation. */
    enyo.kind({name:"enyo.LunaToolbar",kind:"enyo.LunaBoundControl",className:"luna-toolbar luna-surface",
        published:{title:"",subtitle:"",commands:null,canBack:false,label:"Панель инструментов"},events:{onBack:"",onCommand:""},
        components:[{name:"back",nodeTag:"button",className:"luna-toolbar-back",content:"‹",domAttributes:{type:"button","aria-label":"Назад"},requiresDomClick:true},{name:"titles",className:"luna-toolbar-titles",components:[{name:"heading",className:"luna-toolbar-title"},{name:"sub",className:"luna-toolbar-subtitle"}]},{name:"actions",className:"luna-toolbar-actions"}],
        create:function(){this.inherited(arguments);this.addClass("luna-toolbar");this.addClass("luna-surface");},
        rendered:function(){this.inherited(arguments);this.setAttribute("role","toolbar");this.setAttribute("aria-label",this.label);var self=this,n=this.$.back.hasNode();n.onclick=function(){if(self.canBack)self.doBack();};this.syncToolbar(false);},
        titleChanged:function(){this.syncToolbar(false);},subtitleChanged:function(){this.syncToolbar(false);},commandsChanged:function(){this.syncToolbar(false);},canBackChanged:function(){this.syncToolbar(false);},
        syncToolbar:function(animate,direction){var root=this.hasNode();if(!root)return;var title=this.$.titles.hasNode(),back=this.$.back.hasNode(),actions=this.$.actions.hasNode(),self=this,oldTitle=title.cloneNode(true),oldBox=title.getBoundingClientRect(),rootBox=root.getBoundingClientRect(),oldOpacity=getComputedStyle(title).opacity;
            oldTitle.removeAttribute("id");oldTitle.querySelectorAll("[id]").forEach(function(n){n.removeAttribute("id");});oldTitle.setAttribute("aria-hidden","true");oldTitle.classList.add("luna-toolbar-ghost");oldTitle.style.cssText="left:"+(oldBox.left-rootBox.left)+"px;top:"+(oldBox.top-rootBox.top)+"px;width:"+oldBox.width+"px;";
            root.querySelectorAll(".luna-toolbar-ghost").forEach(function(n){M.cancel(n);n.remove();});M.cancel(title);M.cancel(back);Array.from(actions.children).forEach(M.cancel);
            this.$.heading.setContent(String(this.title||""));this.$.sub.setContent(String(this.subtitle||""));back.disabled=!this.canBack;back.setAttribute("aria-hidden",String(!this.canBack));back.tabIndex=this.canBack?0:-1;back.classList.toggle("luna-back-available",!!this.canBack);
            var active=document.activeElement,activeId=active&&active.dataset.command,seen=new Set();actions.replaceChildren();(this.commands||[]).forEach(function(c){var id=String(c.id);if(seen.has(id))throw Error("Duplicate toolbar command "+id);seen.add(id);var b=element("button","luna-toolbar-command",c.label);b.type="button";b.dataset.command=id;b.disabled=!!c.disabled;b.onclick=function(){self.doCommand(c.id);};actions.appendChild(b);if(activeId===id&&!b.disabled)b.focus({preventScroll:true});});
            if(!animate||M.reduced())return;var dir=direction==="back"?-1:1;root.appendChild(oldTitle);
            var a=M.animate(oldTitle,[{opacity:Number(oldOpacity)||1,transform:"none"},{opacity:0,transform:"translateX("+(-dir*20)+"px)"}],{duration:150,easing:M.easing.standard,fill:"both"});if(a)a.addEventListener("finish",function(){oldTitle.remove();},{once:true});else oldTitle.remove();
            M.animate(title,[{opacity:0,transform:"translateX("+(dir*20)+"px)"},{opacity:1,transform:"none"}],{delay:150,duration:150,easing:M.easing.standard,fill:"backwards"});
            M.animate(back,[{opacity:0,transform:"translateX(-12px)"},{opacity:this.canBack?1:0,transform:"none"}],{delay:100,duration:200,easing:M.easing.standard,fill:"backwards"});
            Array.from(actions.children).forEach(function(n,i){M.animate(n,[{opacity:0,transform:"translateY(12px)"},{opacity:1,transform:"none"}],{delay:100+Math.min(i,4)*60,duration:200,easing:M.easing.standard,fill:"backwards"});});
        },
        navigate:function(info,direction){this.title=info.title||"";this.subtitle=info.subtitle||"";this.commands=info.commands||[];this.canBack=!!info.canBack;this.syncToolbar(true,direction);},
        _clearToolbar:function(){var n=this.hasNode();if(n){n.querySelectorAll(".luna-toolbar-ghost").forEach(function(g){M.cancel(g);g.remove();});[this.$.titles.hasNode(),this.$.back.hasNode()].concat(Array.from(this.$.actions.hasNode()?.children||[])).forEach(function(x){if(x)M.cancel(x);});}},
        teardownRender:function(){this._clearToolbar();this.inherited(arguments);},destroy:function(){this._clearToolbar();this.inherited(arguments);}
    });
    /* QuickLaunch preserves real links (including open-in-new-tab, history and
       server navigation). It can also be used with an onNavigate handler. */
    enyo.kind({name:"enyo.LunaQuickLaunch",kind:"enyo.LunaBoundControl",nodeTag:"nav",className:"luna-quick-launch",
        published:{items:null,selected:"",label:"Навигация",heading:""},events:{onNavigate:""},
        create:function(){this.inherited(arguments);this.addClass("luna-quick-launch");this.setAttribute("aria-label",this.label);this.itemsChanged();},
        itemsChanged:function(){this.destroyControls();var self=this;if(this.heading)this.createComponent({className:"bru-nav-title",content:this.heading});(this.items||[]).forEach(function(p){var attrs=p.href?{href:p.href}: {type:"button"};attrs["data-launch-id"]=String(p.id);attrs["aria-current"]=String(p.id)===String(self.selected)?"page":null;
            self.createComponent({nodeTag:p.href?"a":"button",requiresDomClick:!p.href,requiresDomMousedown:!p.href,className:"bru-nav-item luna-launch-item"+(String(p.id)===String(self.selected)?" selected":""),domAttributes:attrs,components:[{className:"bru-nav-icon",content:p.icon||""},{className:"bru-nav-text",components:[{className:"bru-nav-name",content:p.label||p.name},{className:"bru-nav-detail",content:p.detail||""}]}]});});if(this.generated)this.render();},
        selectedChanged:function(){var n=this.hasNode(),self=this;if(n)n.querySelectorAll("[data-launch-id]").forEach(function(a){var selected=a.dataset.launchId===String(self.selected);a.classList.toggle("selected",selected);if(selected)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");});},
        rendered:function(){this.inherited(arguments);var n=this.hasNode(),self=this;if(this._launchAbort)this._launchAbort.abort();this._launchAbort=new AbortController();n.addEventListener("click",function(e){var item=e.target.closest("[data-launch-id]");if(item&&n.contains(item)&&item.tagName==="BUTTON"){self.setSelected(item.dataset.launchId);self.doNavigate(item.dataset.launchId);}},{signal:this._launchAbort.signal});},
        teardownRender:function(){if(this._launchAbort)this._launchAbort.abort();this.inherited(arguments);},destroy:function(){if(this._launchAbort)this._launchAbort.abort();this.inherited(arguments);}
    });
    /* Preserve Pane's lazy creation, history and events. Replace only the stock
       fade with a time-based transition; explicit custom kinds stay untouched. */
    enyo.kind({name:"enyo.transitions.Luna",kind:"enyo.transitions.Simple",duration:300,
        begin:function(){var pane=this.pane,from=pane.transitioneeForView(this.fromView),to=pane.transitioneeForView(this.toView),a=from&&from.hasNode(),b=to&&to.hasNode(),self=this;
            if(!b||!a||M.reduced()){this.done();return;}var dir=pane.indexOfView(this.toView)>=pane.indexOfView(this.fromView)?1:-1;this._nodes=[a,b];this._saved=this._nodes.map(function(n){return {z:n.style.zIndex,inert:n.inert};});to.show();a.style.zIndex="1";b.style.zIndex="2";a.inert=true;b.inert=false;
            M.animate(a,[{opacity:1,transform:"none"},{opacity:.2,transform:"translateX("+(-dir*30)+"%)"}],{duration:this.duration,easing:M.easing.standard,fill:"both"});
            var entry=M.animate(b,[{opacity:.35,transform:"translateX("+(dir*32)+"%)"},{opacity:1,transform:"none"}],{duration:this.duration,easing:M.easing.standard,fill:"both"});
            if(entry){this._running=true;entry.addEventListener("finish",function(){if(self._running)self.done();},{once:true});}else this.done();
        },
        _clean:function(){this._running=false;(this._nodes||[]).forEach(function(n,i){M.cancel(n);n.style.zIndex=this._saved[i].z;n.inert=this._saved[i].inert;},this);this._nodes=null;},
        done:function(){this._clean();var pane=this.pane,from=this.fromView,to=this.toView;this.fromView=this.toView=null;if(pane&&!pane.destroyed)pane.transitionDone(from,to);},
        destroy:function(){this._clean();this.inherited(arguments);}
    });
    var pane=enyo.Pane.prototype,select=pane._selectView,transition=pane.transitionKindChanged;
    pane.transitionKind="enyo.transitions.Luna";
    pane._selectView=function(view){if(!view||view.destroyed)return;if(this._transitioning)this.finishTransition();return select.apply(this,arguments);};
    pane.transitionKindChanged=function(){if(this._transitioning)this.finishTransition();return transition.apply(this,arguments);};
    // Original Toolbar exposes the same staged title/command surface without
    // changing existing child ownership or its default ToolButton kind.
    enyo.Toolbar.prototype.animateCommands=function(){var nodes=this.getControls().map(function(c){return c.hasNode();}).filter(Boolean);return M.stagger(nodes,[{opacity:0,transform:"translateY(12px)"},{opacity:1,transform:"none"}],{duration:200,easing:M.easing.standard,fill:"backwards"});};
})();
