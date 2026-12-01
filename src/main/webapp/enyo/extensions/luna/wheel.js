/* Fractional, interruptible wheel: time-based motion and real Enyo value events. */
(function(){
    var M=enyo.LunaMotion;
    enyo.kind({name:"enyo.LunaInertialWheel",kind:"enyo.LunaBoundControl",className:"luna-wheel luna-inertial-wheel",
        published:{items:null,index:0,label:"Выбор",cyclic:false,disabled:false},events:{onChange:""},
        create:function(){this.inherited(arguments);this._position=Number(this.index)||0;},
        rendered:function(){this.inherited(arguments);var self=this,n=this.hasNode();this.addClass("luna-inertial-wheel");this.addClass("luna-wheel");this._bindWheel(n);this.itemsChanged();},
        _bindWheel:function(n){var self=this;if(this._wheelAbort)this._wheelAbort.abort();var a=this._wheelAbort=new AbortController(),signal=a.signal;
            function on(target,name,fn,opts){target.addEventListener(name,fn,Object.assign({},opts,{signal:signal}));}
            on(n,"keydown",function(e){if(self.disabled)return;var i=Math.round(self._position),count=(self.items||[]).length;if(!count)return;
                if(e.key==="ArrowUp")i--;else if(e.key==="ArrowDown")i++;else if(e.key==="PageUp")i-=5;else if(e.key==="PageDown")i+=5;else if(e.key==="Home")i=0;else if(e.key==="End")i=count-1;else return;e.preventDefault();self.stopWheel();self.settle(i,200);});
            on(n,"pointerdown",function(e){if(self.disabled||e.button!==0||self._drag||!(self.items||[]).length)return;self.stopWheel();self._drag={id:e.pointerId,y:e.clientY,start:self._rawPosition(),samples:[{p:self._position,t:performance.now()}],moved:false};});
            on(window,"pointermove",function(e){var d=self._drag;if(!d||d.id!==e.pointerId)return;var dy=e.clientY-d.y;if(!d.moved&&Math.abs(dy)<5)return;d.moved=true;if(!n.hasPointerCapture(e.pointerId))n.setPointerCapture(e.pointerId);
                var p=d.start-dy/self._rowHeight();self.paintWheel(p);d.samples.push({p:self._position,t:performance.now()});if(d.samples.length>10)d.samples.shift();},{passive:true});
            function finish(e,cancel){var d=self._drag;if(!d||d.id!==e.pointerId)return;self._drag=null;if(!d.moved){if(!cancel){var row=e.target.closest&&e.target.closest("[role=option]");if(row&&n.contains(row)){var target=Number(row.dataset.index);if(self.cyclic){var count=self.items.length;target=self._position+M.mod(target-self._position+count/2,count)-count/2;}self.settle(Math.round(target),200);}else self.settle(Math.round(self._position),200);}else self.settle(Math.round(self._position),200);return;}
                d.samples.push({p:self._position,t:performance.now()});var plan=M.wheelPlan(self._position,cancel?0:M.velocity(d.samples),(self.items||[]).length,self.cyclic);self.settle(plan.target,plan.duration);}
            on(window,"pointerup",function(e){finish(e,false);});on(window,"pointercancel",function(e){finish(e,true);});on(n,"lostpointercapture",function(e){finish(e,true);});on(window,"blur",function(){if(self._drag){self._drag=null;self.settle(Math.round(self._position),200);}});
            on(n,"wheel",function(e){if(self.disabled||!(self.items||[]).length)return;e.preventDefault();if(!self._wheelTimer)self.stopWheel();clearTimeout(self._wheelTimer);var scale=e.deltaMode===1?self._rowHeight():e.deltaMode===2?n.clientHeight:1;
                self.paintWheel(self._rawPosition()+e.deltaY*scale/self._rowHeight());self._wheelTimer=setTimeout(function(){self._wheelTimer=null;self.settle(Math.round(self._position),200);},90);},{passive:false});
            on(n,"click",function(e){if(e.detail!==0||self.disabled)return;var row=e.target.closest("[role=option]");if(row)self.settle(Number(row.dataset.index),200);});
        },
        _rowHeight:function(){var n=this.hasNode();return n?n.clientHeight/5||40:40;},
        labelChanged:function(){this.setAttribute("aria-label",this.label);},
        disabledChanged:function(){this.setAttribute("aria-disabled",String(!!this.disabled));this.setAttribute("tabindex",this.disabled?"-1":"0");if(this.disabled){this._drag=null;this.stopWheel();this.paintWheel(this.index);}},
        itemsChanged:function(){var n=this.hasNode();if(!n)return;this.stopWheel();this._drag=null;n.replaceChildren();n.setAttribute("role","listbox");this.labelChanged();this.disabledChanged();
            var items=this.items||[];items.forEach(function(item,i){var r=document.createElement("div");r.id=n.id+"-option-"+i;r.dataset.index=i;r.setAttribute("role","option");r.textContent=String(item);n.appendChild(r);});this.index=M.clamp(Math.round(Number(this.index)||0),0,Math.max(0,items.length-1));this.paintWheel(this.index);this._syncWheel();},
        cyclicChanged:function(){this.stopWheel();this.paintWheel(this.index);},
        indexChanged:function(){if(this._committing)return;this.stopWheel();this._drag=null;this.index=M.clamp(Math.round(Number(this.index)||0),0,Math.max(0,(this.items||[]).length-1));this.paintWheel(this.index);this._syncWheel();},
        _rawPosition:function(){var count=(this.items||[]).length,p=this._position;if(this.cyclic||!count)return p;return p<0?M.inverseResistance(p,1.1):p>count-1?count-1+M.inverseResistance(p-count+1,1.1):p;},
        paintWheel:function(p,already){var n=this.hasNode(),count=(this.items||[]).length;if(!count){this._position=0;return;}
            if(!this.cyclic&&!already){p=p<0?M.resistance(p,1.1):p>count-1?count-1+M.resistance(p-count+1,1.1):p;}this._position=p;if(!n)return;
            Array.from(n.children).forEach(function(r,i){var d=i-p;if(this.cyclic)d=M.mod(d+count/2,count)-count/2;
                var abs=Math.abs(d);r.style.transform="translateY("+(d*this._rowHeight())+"px) scale("+(1+.125*Math.max(0,1-abs))+")";r.style.opacity=String(Math.max(.12,1-abs*.25));r.style.visibility=abs>2.65?"hidden":"visible";r.classList.toggle("luna-wheel-center",abs<.5);},this);},
        _syncWheel:function(){var n=this.hasNode();if(!n)return;Array.from(n.children).forEach(function(r,i){r.setAttribute("aria-selected",String(i===this.index));},this);var r=n.children[this.index];if(r)n.setAttribute("aria-activedescendant",r.id);else n.removeAttribute("aria-activedescendant");},
        stopWheel:function(){if(this._wheelMotion)this._wheelMotion.cancel();clearTimeout(this._wheelTimer);this._wheelTimer=null;},
        settle:function(target,duration){var self=this,count=(this.items||[]).length;if(!count)return;this.stopWheel();target=Math.round(target);if(!this.cyclic)target=M.clamp(target,0,count-1);var from=this._position;
            // Do not reapply elastic resistance to an already rendered overscroll during the return.
            this._wheelMotion=M.timeline(function(p){self.paintWheel(p,true);},function(){var value=self.cyclic?M.mod(target,count):target,old=self.index;self._committing=true;try{self.setIndex(value);}finally{self._committing=false;}self.paintWheel(value);self._syncWheel();if(old!==value)self.doChange({index:value,value:self.items[value]});});
            this._wheelMotion.play(from,target,duration,function(p){return 1-Math.pow(1-p,3);});},
        finishSelection:function(){var count=(this.items||[]).length;if(!count)return;var target=Math.round(this._position);this.settle(target,0);},
        _releaseWheel:function(){this.stopWheel();this._drag=null;if(this._wheelAbort){this._wheelAbort.abort();this._wheelAbort=null;}},
        teardownRender:function(){this._releaseWheel();this.inherited(arguments);},
        destroy:function(){this._releaseWheel();this.inherited(arguments);}
    });
    // Preserve the published API and kind name used by the first Luna release.
    enyo.LunaWheelPicker=enyo.LunaInertialWheel;
})();
