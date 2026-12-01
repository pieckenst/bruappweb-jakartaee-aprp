/* Original Enyo kinds with native accessibility, isolated from JSP/JSF forms. */
(function(){
    // Enyo 1 inherited(arguments) uses arguments.callee; kind methods must be non-strict.
    var M=enyo.LunaMotion;
    function bind(control,setup){
        var node=control.hasNode();if(!node)return;
        if(control._lunaBinding)control._lunaBinding.abort();
        var binding=control._lunaBinding=new AbortController();
        setup(node,function(target,type,handler,options){target.addEventListener(type,handler,Object.assign({},options,{signal:binding.signal}));});
    }
    function dispose(control){if(control._lunaBinding){control._lunaBinding.abort();control._lunaBinding=null;}if(control.hasNode())M.cancel(control.hasNode());clearTimeout(control._lunaScrollTimer);}
    enyo.kind({name:"enyo.LunaBoundControl",kind:"Control",
        teardownRender:function(){dispose(this);this.inherited(arguments);},
        destroy:function(){dispose(this);this.inherited(arguments);}
    });
    function button(text,handler){var n=document.createElement("button");n.type="button";n.textContent=text;n.addEventListener("click",handler);return n;}
    function setText(node,value){node.textContent=String(value==null?"":value);}
    enyo.kind({name:"enyo.LunaSurface",kind:"Control",className:"luna-surface",
        published:{surface:"raised"},
        create:function(){this.inherited(arguments);this.addClass("luna-surface");this.surfaceChanged();},
        surfaceChanged:function(){this.setAttribute("data-surface",["raised","inset","graphite","glass"].indexOf(this.surface)>=0?this.surface:"raised");}
    });
    enyo.kind({name:"enyo.LunaSwitch",kind:"enyo.LunaBoundControl",nodeTag:"button",className:"luna-switch",requiresDomClick:true,requiresDomMousedown:true,
        domAttributes:{type:"button",role:"switch"},published:{value:false,disabled:false,label:"Переключатель"},events:{onChange:""},
        components:[{className:"luna-switch-track",components:[{name:"thumb",className:"luna-switch-thumb"}]}],
        create:function(){this.inherited(arguments);this.valueChanged();this.disabledChanged();this.labelChanged();},
        valueChanged:function(){this.setAttribute("aria-checked",String(!!this.value));},
        disabledChanged:function(){this.setAttribute("disabled",this.disabled?"disabled":null);if(this.hasNode())this.hasNode().disabled=!!this.disabled;},
        labelChanged:function(){this.setAttribute("aria-label",this.label);},
        commit:function(value){value=!!value;if(value!==!!this.value){this.setValue(value);this.doChange(value);}},
        rendered:function(){this.inherited(arguments);var self=this;
            bind(this,function(n,on){var drag=null,skip=false;
                function clear(){drag=null;n.style.removeProperty("--luna-switch-position");n.classList.remove("luna-dragging");}
                on(n,"pointerdown",function(e){if(self.disabled||e.button!==0||drag)return;skip=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY,axis:null,start:self.value?1:0};});
                on(n,"pointermove",function(e){if(!drag||drag.id!==e.pointerId)return;var dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.axis=drag.axis||M.gestureAxis(dx,dy);
                    if(drag.axis==="y"){skip=true;clear();return;}
                    if(drag.axis==="x"){if(!n.hasPointerCapture(e.pointerId))n.setPointerCapture(e.pointerId);n.classList.add("luna-dragging");drag.position=M.clamp(drag.start+dx/30,0,1);n.style.setProperty("--luna-switch-position",drag.position);}});
                on(window,"pointerup",function(e){if(!drag||drag.id!==e.pointerId)return;var d=drag;clear();if(d.axis==="x"){skip=true;self.commit(d.position>=.5);}});
                on(window,"pointercancel",function(e){if(drag&&drag.id===e.pointerId)clear();});
                on(n,"lostpointercapture",function(e){if(drag&&drag.id===e.pointerId)clear();});on(window,"blur",clear);
                on(n,"click",function(e){if(skip&&e.detail!==0){skip=false;return;}skip=false;if(!self.disabled)self.commit(!self.value);});
            });
        },destroy:function(){dispose(this);this.inherited(arguments);}
    });
    enyo.kind({name:"enyo.LunaProgressText",kind:"Control",className:"luna-progress",
        domAttributes:{role:"progressbar","aria-valuemin":"0","aria-valuemax":"100"},
        published:{value:0,label:"Выполнение"},components:[{name:"base",className:"luna-progress-label"},{name:"fill",className:"luna-progress-fill",domAttributes:{"aria-hidden":"true"},components:[{name:"overlay",className:"luna-progress-label"}]}],
        create:function(){this.inherited(arguments);this.refresh();},
        valueChanged:function(){this.refresh();},labelChanged:function(){this.refresh();},
        refresh:function(){var v=M.clamp(Number(this.value)||0,0,100),label=this.label+" · "+Math.round(v)+"%";this.setAttribute("aria-label",this.label);this.setAttribute("aria-valuenow",String(v));this.$.base.setContent(label);this.$.overlay.setContent(label);this.applyStyle("--luna-progress",v+"%");}
    });
    enyo.kind({name:"enyo.LunaSpinner",kind:"Control",className:"luna-spinner",domAttributes:{role:"status"},published:{variant:"arc",running:true,label:"Загрузка"},
        components:[{className:"luna-spinner-ring",domAttributes:{"aria-hidden":"true"}},{className:"luna-spinner-dots",domAttributes:{"aria-hidden":"true"},components:[{nodeTag:"i"},{nodeTag:"i"},{nodeTag:"i"}]}],
        create:function(){this.inherited(arguments);this.addClass("luna-spinner");this.variantChanged();this.runningChanged();this.labelChanged();},
        variantChanged:function(){this.setAttribute("data-variant",["classic","arc","orbit","cycle"].indexOf(this.variant)>=0?this.variant:"arc");},
        runningChanged:function(){this.setAttribute("data-running",String(!!this.running));},labelChanged:function(){this.setAttribute("aria-label",this.label);}
    });
    enyo.kind({name:"enyo.LunaFloatingPanel",kind:"enyo.LunaBoundControl",nodeTag:"dialog",className:"luna-floating luna-surface",requiresDomClick:true,
        domAttributes:{"data-surface":"graphite"},published:{label:"Команды",presentation:"context"},
        events:{onPanelClose:""},create:function(){this.inherited(arguments);this.addClass("luna-floating");this.addClass("luna-surface");this.labelChanged();},
        labelChanged:function(){this.setAttribute("aria-label",this.label);},
        rendered:function(){this.inherited(arguments);var self=this;
            bind(this,function(n,on){
                on(n,"close",function(){self.finishPanel(n);});
                on(n,"click",function(e){if(e.target!==n)return;var r=n.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)self.closePanel();});
                on(window,"resize",function(){if(n.open)self.positionPanel();});
                on(window,"scroll",function(){if(n.open&&self.presentation==="context")self.positionPanel();},{capture:true,passive:true});
            });
        },
        finishPanel:function(n){if(n.open||!this._panelSession)return;this._panelSession=false;this.releaseAnchor();this.doPanelClose(n.returnValue);},
        releaseAnchor:function(){var anchor=this._anchor;this._anchor=null;if(anchor){anchor.setAttribute("aria-expanded","false");anchor.classList.remove("luna-activator-open");if(anchor.isConnected)anchor.focus({preventScroll:true});}},
        positionPanel:function(){var n=this.hasNode(),anchor=this._anchor;if(!n||!n.open)return;
            var sheet=this.presentation==="sheet"||window.innerWidth<600;
            n.dataset.presentation=sheet?"sheet":"context";n.style.removeProperty("left");n.style.removeProperty("top");
            if(!sheet&&anchor&&anchor.isConnected){var r=anchor.getBoundingClientRect(),size=n.getBoundingClientRect();var x=M.clamp(r.left,12,Math.max(12,innerWidth-size.width-12)),y=r.bottom+8;if(y+size.height>innerHeight-12)y=Math.max(12,r.top-size.height-8);n.style.left=x+"px";n.style.top=y+"px";}
        },
        openFor:function(anchor){var n=this.hasNode();if(!n||!n.showModal)return false;
            if(n.open){this.closePanel();return false;}this._anchor=anchor||document.activeElement;n.returnValue="";
            if(this._anchor){this._anchor.setAttribute("aria-expanded","true");this._anchor.classList.add("luna-activator-open");}
            try{n.showModal();this._panelSession=true;}catch(e){this.releaseAnchor();throw e;}this.positionPanel();
            M.animate(n,[{opacity:0,transform:n.dataset.presentation==="sheet"?"translateY(25px)":"translateY(-5px) scale(.97)"},{opacity:1,transform:"none"}],{duration:n.dataset.presentation==="sheet"?250:120,easing:M.easing.standard});
            return true;
        },
        closePanel:function(value){var n=this.hasNode();if(n&&n.open){M.cancel(n);Array.from(n.children).forEach(M.cancel);n.close(value==null?"":String(value));this.finishPanel(n);}},
        teardownRender:function(){this._panelSession=false;this.releaseAnchor();this.inherited(arguments);},
        destroy:function(){this._panelSession=false;this.releaseAnchor();dispose(this);this.inherited(arguments);}
    });
    enyo.kind({name:"enyo.LunaContextualPopup",kind:"enyo.LunaFloatingPanel",published:{placement:"auto",align:"start",gap:8},
        positionPanel:function(){var n=this.hasNode(),anchor=this._anchor;if(!n||!n.open)return;var vv=window.visualViewport,x0=vv?vv.offsetLeft:0,y0=vv?vv.offsetTop:0,w=vv?vv.width:innerWidth,h=vv?vv.height:innerHeight;
            var sheet=this.presentation==="sheet"||w<600;n.dataset.presentation=sheet?"sheet":"context";n.style.removeProperty("left");n.style.removeProperty("top");n.style.maxHeight=Math.max(70,h-24)+"px";
            if(sheet||!anchor||!anchor.isConnected){n.dataset.placement=sheet?"sheet":"center";if(!sheet)n.dataset.presentation="center";return;}var r=anchor.getBoundingClientRect(),size=n.getBoundingClientRect(),below=y0+h-r.bottom,above=r.top-y0,side=this.placement==="above"||this.placement==="auto"&&below<size.height+this.gap&&above>below?"above":"below",y=side==="above"?r.top-size.height-this.gap:r.bottom+this.gap;
            var x=this.align==="end"?r.right-size.width:this.align==="center"?(r.left+r.right-size.width)/2:r.left;
            var left=M.clamp(x,x0+12,Math.max(x0+12,x0+w-size.width-12));n.style.left=left+"px";n.style.top=M.clamp(y,y0+12,Math.max(y0+12,y0+h-size.height-12))+"px";n.style.setProperty("--luna-arrow-x",M.clamp((r.left+r.right)/2-left,15,size.width-15)+"px");n.dataset.placement=side;},
        rendered:function(){this.inherited(arguments);var self=this;if(this._viewportAbort)this._viewportAbort.abort();this._viewportAbort=new AbortController();if(window.visualViewport)["resize","scroll"].forEach(function(type){visualViewport.addEventListener(type,function(){self.positionPanel();},{signal:self._viewportAbort.signal});});},
        teardownRender:function(){if(this._viewportAbort)this._viewportAbort.abort();this.inherited(arguments);},destroy:function(){if(this._viewportAbort)this._viewportAbort.abort();this.inherited(arguments);}
    });
    enyo.kind({name:"enyo.LunaCommandMenu",kind:"enyo.LunaContextualPopup",className:"luna-command-menu",
        published:{commands:null},events:{onCommand:""},
        rendered:function(){this.inherited(arguments);this.commandsChanged();},
        commandsChanged:function(){var n=this.hasNode(),self=this;if(!n)return;
            if(!n._lunaKeys){n._lunaKeys=true;n.addEventListener("keydown",function(e){if(!/^(ArrowDown|ArrowUp|Home|End)$/.test(e.key))return;var buttons=Array.from(n.querySelectorAll("button:not(:disabled)"));if(!buttons.length)return;var i=buttons.indexOf(document.activeElement);i=e.key==="Home"?0:e.key==="End"?buttons.length-1:e.key==="ArrowDown"?(i+1)%buttons.length:(i<=0?buttons.length-1:i-1);e.preventDefault();buttons[i].focus();});}
            // Command descriptors are data, never injected HTML.
            Array.from(n.children).forEach(M.cancel);n.replaceChildren();(this.commands||[]).forEach(function(command){var b=button(command.label,function(){if(command.disabled)return;self.closePanel(command.id);self.doCommand(command.id);});b.disabled=!!command.disabled;if(command.danger)b.className="luna-danger";if(command.icon&&enyo.LunaIcons){var label=document.createElement("span");label.className="luna-command-label";label.textContent=command.label;b.replaceChildren(enyo.LunaIcons.create(command.icon),label);}n.appendChild(b);});
        },
        openFor:function(anchor){if(!this.inherited(arguments))return false;
            M.stagger(this.hasNode().children,[{opacity:0,transform:"translateY(9px)"},{opacity:1,transform:"none"}]);return true;
        }
    });
    enyo.kind({name:"enyo.LunaWheelPicker",kind:"enyo.LunaBoundControl",className:"luna-wheel",published:{items:null,index:0,label:"Выбор"},events:{onChange:""},
        rendered:function(){this.inherited(arguments);var self=this;
            bind(this,function(n,on){on(n,"keydown",function(e){var i=self.index;if(e.key==="ArrowUp")i--;else if(e.key==="ArrowDown")i++;else if(e.key==="Home")i=0;else if(e.key==="End")i=(self.items||[]).length-1;else return;e.preventDefault();self.selectIndex(i,true);});
                function settled(){clearTimeout(self._lunaScrollTimer);if(self._programmatic||!n.isConnected)return;var rows=Array.from(n.children);if(!rows.length)return;var center=n.scrollTop+n.clientHeight/2,best=rows.reduce(function(a,b){return Math.abs(b.offsetTop+b.offsetHeight/2-center)<Math.abs(a.offsetTop+a.offsetHeight/2-center)?b:a;});self.selectIndex(rows.indexOf(best),false);}
                on(n,"scrollend",settled);
                on(n,"scroll",function(){clearTimeout(self._lunaScrollTimer);self._lunaScrollTimer=setTimeout(settled,150);},{passive:true});
            });this.itemsChanged();
        },
        itemsChanged:function(){var n=this.hasNode(),self=this;if(!n)return;
            n.setAttribute("role","listbox");n.setAttribute("aria-label",this.label);n.tabIndex=0;n.replaceChildren();
            (this.items||[]).forEach(function(item,i){var row=document.createElement("div");row.id=n.id+"-option-"+i;row.setAttribute("role","option");setText(row,item);row.addEventListener("click",function(){self.selectIndex(i,true);});n.appendChild(row);});
            this.index=M.clamp(Math.floor(Number(this.index)||0),0,Math.max(0,n.children.length-1));this.indexChanged();
        },
        indexChanged:function(){var n=this.hasNode();if(!n)return;var rows=Array.from(n.children);this.index=M.clamp(Math.floor(Number(this.index)||0),0,Math.max(0,rows.length-1));rows.forEach(function(r,i){r.setAttribute("aria-selected",String(i===this.index));},this);
            var row=rows[this.index];if(row){n.setAttribute("aria-activedescendant",row.id);this._programmatic=true;n.scrollTop=row.offsetTop+row.offsetHeight/2-n.clientHeight/2;this._programmatic=false;}else n.removeAttribute("aria-activedescendant");
        },
        selectIndex:function(i,move){var n=this.hasNode();if(!n||!n.children.length)return;var v=M.clamp(i,0,n.children.length-1),old=this.index;if(v===old){if(move)this.indexChanged();return;}this.setIndex(v);this.doChange({index:v,value:this.items[v]});},
        destroy:function(){dispose(this);this.inherited(arguments);}
    });
    enyo.kind({name:"enyo.LunaSwipeItem",kind:"enyo.LunaBoundControl",className:"luna-swipe",published:{label:"Запись",actionLabel:"Действие"},events:{onAction:""},
        components:[{name:"face",className:"luna-swipe-face",components:[{name:"caption"},{name:"reveal",kind:"enyo.MotionButton",content:"⋯",domAttributes:{type:"button","aria-label":"Показать действия","aria-expanded":"false"},onclick:"toggleActions"}]},{name:"action",kind:"enyo.MotionButton",className:"luna-swipe-action",domAttributes:{type:"button"},onclick:"actionClick"}],
        create:function(){this.inherited(arguments);this.labelChanged();this.actionLabelChanged();},
        labelChanged:function(){this.$.caption.setContent(this.label);},actionLabelChanged:function(){this.$.action.setContent(this.actionLabel);},
        setRevealed:function(value){this._revealed=!!value;var n=this.hasNode();if(n){n.classList.toggle("luna-revealed",this._revealed);this.$.action.hasNode().tabIndex=this._revealed?0:-1;this.$.reveal.setAttribute("aria-expanded",String(this._revealed));}},
        toggleActions:function(){this.setRevealed(!this._revealed);},actionClick:function(){this.setRevealed(false);this.doAction();},
        rendered:function(){this.inherited(arguments);var self=this;this.setRevealed(this._revealed);
            bind(this,function(n,on){var face=self.$.face.hasNode(),drag=null;
                function clear(){drag=null;face.style.removeProperty("transform");face.classList.remove("luna-dragging");}
                on(face,"pointerdown",function(e){if(e.button!==0||drag||e.target.closest("button,a,input"))return;var offset=self._revealed?-96:0;try{var matrix=getComputedStyle(face).transform;if(matrix!=="none")offset=new DOMMatrixReadOnly(matrix).m41;}catch(_){}drag={id:e.pointerId,x:e.clientX,y:e.clientY,axis:null,offset:offset,start:offset>0?M.inverseResistance(offset,24):M.swipeInverse(offset),wasRevealed:self._revealed};});
                on(face,"pointermove",function(e){if(!drag||drag.id!==e.pointerId)return;var dx=e.clientX-drag.x;drag.axis=drag.axis||M.gestureAxis(dx,e.clientY-drag.y,5);if(drag.axis==="y"){clear();return;}if(drag.axis==="x"){face.setPointerCapture(e.pointerId);face.classList.add("luna-dragging");var target=drag.start+dx;drag.raw=target;drag.offset=target>0?M.resistance(target,24):M.swipeTravel(target);face.style.transform="translateX("+drag.offset+"px)";}});
                on(window,"pointerup",function(e){if(!drag||e.pointerId!==drag.id)return;var d=drag;if(d.axis==="x"){var reveal=d.wasRevealed?d.offset<-48&&e.clientX-d.x<50:d.raw<-50;face.style.transitionDuration=M.distanceDuration(d.offset,reveal?-96:0)+"ms";self.setRevealed(reveal);}clear();});
                on(window,"pointercancel",function(e){if(drag&&drag.id===e.pointerId)clear();});on(face,"lostpointercapture",function(e){if(drag&&drag.id===e.pointerId)clear();});on(window,"blur",clear);
            });
        },destroy:function(){dispose(this);this.inherited(arguments);}
    });
    enyo.kind({name:"enyo.LunaQuickIndex",kind:"enyo.LunaBoundControl",className:"luna-quick-index",
        published:{entries:null,label:"Быстрый переход"},events:{onJump:""},
        rendered:function(){this.inherited(arguments);this.entriesChanged();var self=this;
            bind(this,function(n,on){on(n,"keydown",function(e){var a=Array.from(n.querySelectorAll("button:not(:disabled)")),i=a.indexOf(document.activeElement);if(!a.length||i<0)return;
                if(e.key==="ArrowRight"||e.key==="ArrowDown")i=Math.min(a.length-1,i+1);else if(e.key==="ArrowLeft"||e.key==="ArrowUp")i=Math.max(0,i-1);else if(e.key==="Home")i=0;else if(e.key==="End")i=a.length-1;else return;
                e.preventDefault();a.forEach(function(b,j){b.tabIndex=j===i?0:-1;});a[i].focus();});});
        },
        entriesChanged:function(){var n=this.hasNode(),self=this;if(!n)return;n.replaceChildren();n.setAttribute("role","group");n.setAttribute("aria-label",this.label);
            (this.entries||[]).forEach(function(entry,i){var b=button(entry,function(){Array.from(n.children).forEach(function(x){x.tabIndex=x===b?0:-1;});self.doJump(entry);});b.tabIndex=i===0?0:-1;n.appendChild(b);});
        }
    });
    enyo.kind({name:"enyo.LunaPageStack",kind:"Control",className:"luna-page-stack",published:{selected:0},events:{onPageChange:""},
        create:function(){this.inherited(arguments);this._history=[];},
        rendered:function(){this.inherited(arguments);this.applySelection(false);},
        selectedChanged:function(){this.applySelection(true);},
        applySelection:function(animate){var pages=this.children||[],index=M.clamp(Math.floor(Number(this.selected)||0),0,Math.max(0,pages.length-1)),previous=this._activePage,self=this,old=pages[previous],page=pages[index],n=page&&page.hasNode(),out=old&&old.hasNode(),direction=this._direction==="back"?-1:1,token=this._lunaPageRun=(this._lunaPageRun||0)+1;
            this.selected=index;this._activePage=index;
            var incomingTransform=n&&page.showing?getComputedStyle(n).transform:null,oldTransform=out&&old.showing?getComputedStyle(out).transform:null;
            var moving=animate&&n&&out&&previous!==undefined&&previous!==index&&!M.reduced();
            pages.forEach(function(p,i){var node=p.hasNode();if(node){M.cancel(node);node.classList.remove("luna-page-outgoing");}p.setShowing(i===index||moving&&i===previous);p.setAttribute("aria-hidden",String(i!==index));if(node)node.inert=i!==index;});
            if(moving){out.classList.add("luna-page-outgoing");
                var exit=M.animate(out,[{opacity:1,transform:oldTransform&&oldTransform!=="none"?oldTransform:"none"},{opacity:.2,transform:"translateX("+(-direction*33)+"%)"}],{duration:direction<0?270:300,easing:M.easing.standard,fill:"both"});
                var entry=M.animate(n,[{opacity:.35,transform:incomingTransform&&incomingTransform!=="none"?incomingTransform:"translateX("+(direction*32)+"%)"},{opacity:.8,offset:.7},{opacity:1,transform:"none"}],{duration:direction<0?270:300,easing:M.easing.standard});
                function done(){if(self.destroyed||self._lunaPageRun!==token)return;out.classList.remove("luna-page-outgoing");old.setShowing(false);M.cancel(out);}
                if(exit)exit.addEventListener("finish",done,{once:true});else done();
            }
            if(animate&&previous!==undefined&&previous!==index)this.doPageChange({index:index,previous:previous,direction:this._direction||"select"});
        },
        push:function(index){if(!Number.isInteger(index)||index<0||index>=this.children.length||index===this.selected)return false;this._history.push(this.selected);this._direction="forward";this.setSelected(index);this._direction=null;return true;},
        back:function(){if(!this._history.length)return false;this._direction="back";this.setSelected(this._history.pop());this._direction=null;return true;},
        teardownRender:function(){this._lunaPageRun=(this._lunaPageRun||0)+1;(this.children||[]).forEach(function(page){if(page.hasNode())M.cancel(page.hasNode());});this.inherited(arguments);},
        destroy:function(){this._lunaPageRun=(this._lunaPageRun||0)+1;(this.children||[]).forEach(function(page){if(page.hasNode())M.cancel(page.hasNode());});this.inherited(arguments);}
    });
    enyo.kind({name:"enyo.LunaFrameSequence",kind:"Control",className:"luna-frame-sequence",domAttributes:{"aria-hidden":"true"},
        published:{frames:null,progress:0,blend:true},components:[{name:"first",nodeTag:"img",domAttributes:{alt:""}},{name:"second",nodeTag:"img",domAttributes:{alt:""}}],
        create:function(){this.inherited(arguments);this.refreshFrames();},
        progressChanged:function(){this.refreshFrames();},framesChanged:function(){this.refreshFrames();},blendChanged:function(){this.refreshFrames();},
        refreshFrames:function(){var frames=this.frames||[],p=M.frame(Number(this.progress),frames.length);if(!this.$.first||!this.$.second)return;
            var first=frames[p.first]||null,second=frames[p.second]||null;
            if(!this.blend&&p.mix>=.5){first=second;p.mix=0;}
            if(this.$.first.domAttributes.src!==first)this.$.first.setAttribute("src",first);
            if(this.$.second.domAttributes.src!==second)this.$.second.setAttribute("src",second);
            this.$.first.setShowing(!!first);this.$.second.setShowing(!!second&&this.blend&&p.mix>0);
            this.$.second.applyStyle("opacity",this.blend?p.mix:0);
        },
        playTo:function(value,duration){var self=this;if(!this._frameTimeline)this._frameTimeline=M.timeline(function(p){self.setProgress(p);});this._frameTimeline.play(M.clamp(Number(this.progress)||0,0,1),M.clamp(Number(value)||0,0,1),duration,function(x){return x*(2-x);});},
        teardownRender:function(){if(this._frameTimeline)this._frameTimeline.cancel();this.inherited(arguments);},
        destroy:function(){if(this._frameTimeline)this._frameTimeline.cancel();this.inherited(arguments);}
    });
})();