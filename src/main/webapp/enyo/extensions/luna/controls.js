/* Original Enyo kinds with native accessibility, isolated from JSP/JSF forms. */
(function(){
    "use strict";
    var M=enyo.LunaMotion;
    function bind(control,setup){
        var node=control.hasNode();if(!node)return;
        if(control._lunaBinding)control._lunaBinding.abort();
        var binding=control._lunaBinding=new AbortController();
        setup(node,function(target,type,handler,options){target.addEventListener(type,handler,Object.assign({},options,{signal:binding.signal}));});
    }
    function dispose(control){if(control._lunaBinding)control._lunaBinding.abort();if(control.hasNode())M.cancel(control.hasNode());}
    function button(text,handler){var n=document.createElement("button");n.type="button";n.textContent=text;n.addEventListener("click",handler);return n;}
    function setText(node,value){node.textContent=String(value==null?"":value);}
    enyo.kind({name:"enyo.LunaSurface",kind:"Control",className:"luna-surface",
        published:{surface:"raised"},
        create:function(){this.inherited(arguments);this.surfaceChanged();},
        surfaceChanged:function(){this.setAttribute("data-surface",["raised","inset","graphite","glass"].indexOf(this.surface)>=0?this.surface:"raised");}
    });
    enyo.kind({name:"enyo.LunaSwitch",kind:"Control",nodeTag:"button",className:"luna-switch",requiresDomClick:true,requiresDomMousedown:true,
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
                    if(drag.axis==="y"){clear();return;}
                    if(drag.axis==="x"){if(!n.hasPointerCapture(e.pointerId))n.setPointerCapture(e.pointerId);n.classList.add("luna-dragging");drag.position=M.clamp(drag.start+dx/26,0,1);n.style.setProperty("--luna-switch-position",drag.position);}});
                on(window,"pointerup",function(e){if(!drag||drag.id!==e.pointerId)return;var d=drag;clear();if(d.axis==="x"){skip=true;self.commit(d.position>=.5);}});
                on(window,"pointercancel",function(e){if(drag&&drag.id===e.pointerId)clear();});
                on(n,"lostpointercapture",clear);on(window,"blur",clear);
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
        create:function(){this.inherited(arguments);this.variantChanged();this.runningChanged();this.labelChanged();},
        variantChanged:function(){this.setAttribute("data-variant",["classic","arc","orbit","cycle"].indexOf(this.variant)>=0?this.variant:"arc");},
        runningChanged:function(){this.setAttribute("data-running",String(!!this.running));},labelChanged:function(){this.setAttribute("aria-label",this.label);}
    });
    enyo.kind({name:"enyo.LunaFloatingPanel",kind:"Control",nodeTag:"dialog",className:"luna-floating luna-surface",requiresDomClick:true,
        domAttributes:{"data-surface":"graphite"},published:{label:"Команды",presentation:"context"},
        events:{onPanelClose:""},create:function(){this.inherited(arguments);this.labelChanged();},
        labelChanged:function(){this.setAttribute("aria-label",this.label);},
        rendered:function(){this.inherited(arguments);var self=this;
            bind(this,function(n,on){
                on(n,"close",function(){self.releaseAnchor();self.doPanelClose(n.returnValue);});
                on(n,"click",function(e){if(e.target!==n)return;var r=n.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)self.closePanel();});
                on(window,"resize",function(){if(n.open)self.positionPanel();});
                on(window,"scroll",function(){if(n.open&&self.presentation==="context")self.positionPanel();},{capture:true,passive:true});
            });
        },
        releaseAnchor:function(){var anchor=this._anchor;this._anchor=null;if(anchor){anchor.setAttribute("aria-expanded","false");if(anchor.isConnected)anchor.focus({preventScroll:true});}},
        positionPanel:function(){var n=this.hasNode(),anchor=this._anchor;if(!n||!n.open)return;
            var sheet=this.presentation==="sheet"||window.innerWidth<600;
            n.dataset.presentation=sheet?"sheet":"context";n.style.removeProperty("left");n.style.removeProperty("top");
            if(!sheet&&anchor&&anchor.isConnected){var r=anchor.getBoundingClientRect(),size=n.getBoundingClientRect();var x=M.clamp(r.left,12,Math.max(12,innerWidth-size.width-12)),y=r.bottom+8;if(y+size.height>innerHeight-12)y=Math.max(12,r.top-size.height-8);n.style.left=x+"px";n.style.top=y+"px";}
        },
        openFor:function(anchor){var n=this.hasNode();if(!n||!n.showModal)return false;
            if(n.open){this.closePanel();return false;}this._anchor=anchor||document.activeElement;n.returnValue="";
            if(this._anchor)this._anchor.setAttribute("aria-expanded","true");
            try{n.showModal();}catch(e){this.releaseAnchor();throw e;}this.positionPanel();
            M.animate(n,[{opacity:0,transform:n.dataset.presentation==="sheet"?"translateY(25px)":"translateY(-5px) scale(.97)"},{opacity:1,transform:"none"}],{duration:200,easing:M.easing.standard});
            return true;
        },
        closePanel:function(value){var n=this.hasNode();if(n&&n.open){M.cancel(n);n.close(value==null?"":String(value));}},
        destroy:function(){this.releaseAnchor();dispose(this);this.inherited(arguments);}
    });
    enyo.kind({name:"enyo.LunaCommandMenu",kind:"enyo.LunaFloatingPanel",className:"luna-command-menu",
        published:{commands:null},events:{onCommand:""},
        rendered:function(){this.inherited(arguments);this.commandsChanged();},
        commandsChanged:function(){var n=this.hasNode(),self=this;if(!n)return;
            // Command descriptors are data, never injected HTML.
            n.replaceChildren();(this.commands||[]).forEach(function(command){var b=button(command.label,function(){if(command.disabled)return;self.closePanel(command.id);self.doCommand(command.id);});b.disabled=!!command.disabled;if(command.danger)b.className="luna-danger";n.appendChild(b);});
        },
        openFor:function(anchor){if(!this.inherited(arguments))return false;
            M.stagger(this.hasNode().children,[{opacity:0,transform:"translateY(9px)"},{opacity:1,transform:"none"}]);return true;
        }
    });
    enyo.kind({name:"enyo.LunaWheelPicker",kind:"Control",className:"luna-wheel",published:{items:null,index:0,label:"Выбор"},events:{onChange:""},
        rendered:function(){this.inherited(arguments);var self=this;
            bind(this,function(n,on){on(n,"keydown",function(e){var i=self.index;if(e.key==="ArrowUp")i--;else if(e.key==="ArrowDown")i++;else if(e.key==="Home")i=0;else if(e.key==="End")i=(self.items||[]).length-1;else return;e.preventDefault();self.selectIndex(i,true);});
                on(n,"scrollend",function(){if(self._programmatic)return;var rows=Array.from(n.children);if(!rows.length)return;var center=n.scrollTop+n.clientHeight/2,best=rows.reduce(function(a,b){return Math.abs(b.offsetTop+b.offsetHeight/2-center)<Math.abs(a.offsetTop+a.offsetHeight/2-center)?b:a;});self.selectIndex(rows.indexOf(best),false);});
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
    enyo.kind({name:"enyo.LunaSwipeItem",kind:"Control",className:"luna-swipe",published:{label:"Запись",actionLabel:"Действие"},events:{onAction:""},
        components:[{name:"face",className:"luna-swipe-face",components:[{name:"caption"},{name:"reveal",kind:"enyo.MotionButton",content:"⋯",domAttributes:{type:"button","aria-label":"Показать действия","aria-expanded":"false"},onclick:"toggleActions"}]},{name:"action",kind:"enyo.MotionButton",className:"luna-swipe-action",domAttributes:{type:"button"},onclick:"actionClick"}],
        create:function(){this.inherited(arguments);this.labelChanged();this.actionLabelChanged();},
        labelChanged:function(){this.$.caption.setContent(this.label);},actionLabelChanged:function(){this.$.action.setContent(this.actionLabel);},
        setRevealed:function(value){this._revealed=!!value;var n=this.hasNode();if(n){n.classList.toggle("luna-revealed",this._revealed);this.$.action.hasNode().tabIndex=this._revealed?0:-1;this.$.reveal.setAttribute("aria-expanded",String(this._revealed));}},
        toggleActions:function(){this.setRevealed(!this._revealed);},actionClick:function(){this.setRevealed(false);this.doAction();},
        rendered:function(){this.inherited(arguments);var self=this;this.setRevealed(this._revealed);
            bind(this,function(n,on){var face=self.$.face.hasNode(),drag=null;
                function clear(){drag=null;face.style.removeProperty("transform");face.classList.remove("luna-dragging");}
                on(face,"pointerdown",function(e){if(e.button!==0||drag||e.target.closest("button,a,input"))return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,axis:null,offset:self._revealed?-96:0};});
                on(face,"pointermove",function(e){if(!drag||drag.id!==e.pointerId)return;var dx=e.clientX-drag.x;drag.axis=drag.axis||M.gestureAxis(dx,e.clientY-drag.y);if(drag.axis==="y"){clear();return;}if(drag.axis==="x"){face.setPointerCapture(e.pointerId);face.classList.add("luna-dragging");drag.offset=M.clamp((self._revealed?-96:0)+dx,-120,0);face.style.transform="translateX("+drag.offset+"px)";}});
                on(window,"pointerup",function(e){if(!drag||e.pointerId!==drag.id)return;var d=drag;if(d.axis==="x")self.setRevealed(d.offset<-48);clear();});
                on(window,"pointercancel",clear);on(face,"lostpointercapture",clear);on(window,"blur",clear);
            });
        },destroy:function(){dispose(this);this.inherited(arguments);}
    });
})();
