/* Search and operation UI: real request phases, never simulated percentages. */
(function(){
    var M=enyo.LunaMotion;
    enyo.kind({name:"enyo.LunaOperation",kind:"Control",className:"luna-operation",published:{phase:"idle",message:"",progress:null,active:false},
        components:[{name:"track",className:"luna-operation-track",components:[{name:"fill",className:"luna-operation-fill"}]},{name:"text",className:"luna-operation-label"}],
        create:function(){this.inherited(arguments);this.addClass("luna-operation");this.syncOperation();},
        phaseChanged:function(){this.syncOperation();},messageChanged:function(){this.syncOperation();},progressChanged:function(){this.syncOperation();},activeChanged:function(){this.syncOperation();},
        syncOperation:function(){if(!this.$.track)return;var active=!!this.active,p=this.progress,known=typeof p==="number"&&Number.isFinite(p);this.setAttribute("data-active",String(active));this.setAttribute("data-phase",this.phase);this.setAttribute("data-known",String(known));this.setAttribute("role","progressbar");this.setAttribute("aria-label",this.message||"Выполнение");this.setAttribute("aria-valuemin","0");this.setAttribute("aria-valuemax","100");this.setAttribute("aria-valuenow",known?String(M.clamp(p,0,100)):null);this.setAttribute("aria-hidden",String(!active));this.$.text.setContent(this.message||"");this.$.fill.applyStyle("width",known?M.clamp(p,0,100)+"%":null);},
        update:function(state){this.active=!!state.active;this.message=state.message||"";this.phase=state.phase||"idle";this.progress=state.progress==null?null:state.progress;this.syncOperation();}
    });
    function node(tag,cls,label){var n=document.createElement(tag);n.className=cls;if(label!=null)n.textContent=label;return n;}
    var searches=new WeakMap();
    enyo.LunaSearch={attach:function(input,options){if(searches.has(input))return searches.get(input);options=options||{};var parent=input.parentNode,wrapper=node("div","luna-search"),toggle=node("button","luna-search-toggle","⌕"),area=node("div","luna-search-area"),clear=node("button","luna-search-clear","×"),abort=new AbortController(),signal=abort.signal,expanded=true,serial=0;
        toggle.type=clear.type="button";toggle.setAttribute("aria-label","Показать или скрыть поиск");toggle.setAttribute("aria-expanded","true");clear.setAttribute("aria-label","Очистить поиск");
        parent.insertBefore(wrapper,input);wrapper.append(toggle,area);area.append(input,clear);wrapper.dataset.expanded="true";if(input.id){area.id=input.id+"-search-area";toggle.setAttribute("aria-controls",area.id);}
        function sync(){clear.hidden=!input.value;clear.disabled=input.disabled;wrapper.dataset.hasValue=String(!!input.value);}
        function setOpen(value,focus){value=!!value;if(expanded===value){if(focus&&value)input.focus();return;}expanded=value;var run=++serial,from=area.getBoundingClientRect().width,opacity=getComputedStyle(area).opacity;M.cancel(area);
            wrapper.dataset.expanded=String(value);toggle.setAttribute("aria-expanded",String(value));area.inert=!value;area.setAttribute("aria-hidden",String(!value));if(!value&&area.contains(document.activeElement))toggle.focus({preventScroll:true});
            var to=area.getBoundingClientRect().width,animation=M.animate(area,[{width:from+"px",opacity:Number(opacity)||0},{width:to+"px",opacity:value?1:0}],{duration:250,easing:M.easing.standard});
            if(value&&focus){if(animation)animation.addEventListener("finish",function(){if(serial===run&&input.isConnected)input.focus({preventScroll:true});},{once:true});else input.focus({preventScroll:true});}}
        function on(n,type,fn){n.addEventListener(type,fn,{signal:signal});}
        on(toggle,"click",function(){setOpen(!expanded,true);});on(clear,"click",function(){input.value="";input.dispatchEvent(new Event("input",{bubbles:true}));input.focus();});on(input,"input",sync);on(input,"change",sync);on(input,"focus",sync);
        on(input,"keydown",function(e){if(e.key==="Escape"&&!e.defaultPrevented){e.preventDefault();e.stopPropagation();if(input.value){input.value="";input.dispatchEvent(new Event("input",{bubbles:true}));}else setOpen(false,false);}});
        var api={open:function(){setOpen(true,false);sync();},close:function(){setOpen(false,false);},sync:sync,destroy:function(){abort.abort();M.cancel(area);if(wrapper.parentNode&&input.parentNode===area){wrapper.parentNode.insertBefore(input,wrapper);wrapper.remove();}searches.delete(input);}};
        searches.set(input,api);sync();return api;},get:function(input){return searches.get(input);}};
    // ProgressButton's text is rendered twice only when a label is requested;
    // the original cancel button/children retain their ownership.
    var p=enyo.ProgressButton.prototype,create=p.create,position=p.renderPosition,direct=p.renderPositionDirect;
    p.create=function(){create.apply(this,arguments);if(this.progressText)this.setProgressText(this.progressText);};
    p.renderPosition=function(value){position.apply(this,arguments);if(this.progressText)this.applyStyle("--luna-button-progress",value+"%");};
    p.renderPositionDirect=function(style,value){direct.apply(this,arguments);var n=this.hasNode();if(n&&this.progressText)n.style.setProperty("--luna-button-progress",value+"%");};
    p.setProgressText=function(text){this.progressText=String(text||"");this.addRemoveClass("luna-progress-button-text",!!text);this.setAttribute("data-progress-text",text?this.progressText:null);if(this.progressText){if(!this._lunaProgressLabelActive){this._lunaProgressLabelActive=true;this._lunaPreviousLabel=(this.domAttributes||{})["aria-label"];}this.setAttribute("aria-label",this.progressText);}else if(this._lunaProgressLabelActive){if((this.domAttributes||{})["aria-label"]===this._lunaAppliedLabel)this.setAttribute("aria-label",this._lunaPreviousLabel==null?null:this._lunaPreviousLabel);this._lunaProgressLabelActive=false;}this._lunaAppliedLabel=this.progressText;this.applyStyle("--luna-button-progress",this.calcPercent(this.position)+"%");};
    // SearchInput already owns an icon and change/cancel events; preserve them.
    var search=enyo.SearchInput.prototype,icon=search.updateIconClass;
    search.updateIconClass=function(){var old=this.lastEmpty;icon.apply(this,arguments);var n=this.$.icon&&this.$.icon.hasNode();if(n&&old!==this.lastEmpty)M.animate(n,[{opacity:.35,transform:"scale(.75)"},{opacity:1,transform:"none"}],{duration:160,easing:M.easing.standard});};
})();
