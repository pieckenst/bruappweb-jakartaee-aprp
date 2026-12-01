/* Upgrade existing kinds without changing published properties, event contracts or vendor loader. */
(function(){
    var M=enyo.LunaMotion,T=enyo.LunaTheme;
    function wrap(proto,key,fn){var original=proto[key];proto[key]=function(){return fn.call(this,original,arguments);};}
    var toggle=enyo.ToggleButton.prototype;
    toggle.dragstartHandler=function(sender,e){this._lunaToggleDrag={start:this.state?1:0,x:e.dx||0,axis:null,position:this.state?1:0};};
    toggle.dragHandler=function(sender,e){var d=this._lunaToggleDrag,n=this.hasNode();if(!d||this.disabled||!n)return;var dx=(e.dx||0)-d.x;d.axis=d.axis||M.gestureAxis(dx,e.dy||0,5);if(d.axis!=="x")return;d.position=M.clamp(d.start+dx/60,0,1);n.classList.add("luna-dragging");n.style.setProperty("--luna-toggle-pos",d.position);return true;};
    toggle.dragfinishHandler=function(sender,e){var d=this._lunaToggleDrag,n=this.hasNode();this._lunaToggleDrag=null;if(d&&d.axis==="x"){this.updateState(d.position>=.5);e.preventClick();}if(n){n.classList.remove("luna-dragging");n.style.removeProperty("--luna-toggle-pos");}};
    toggle.flickHandler=function(sender,e){if(!this._lunaToggleDrag&&Math.abs(e.xVel)>Math.abs(e.yVel))this.updateState(e.xVel>0);};
    wrap(toggle,"disabledChanged",function(old,args){old.apply(this,args);if(this.disabled){this._lunaToggleDrag=null;var n=this.hasNode();if(n){n.classList.remove("luna-dragging");n.style.removeProperty("--luna-toggle-pos");}}});
    wrap(toggle,"rendered",function(old,args){old.apply(this,args);var self=this,n=this.hasNode();if(!n||n._lunaToggleCancel)return;n._lunaToggleCancel=true;n.addEventListener("pointercancel",function(){self._lunaToggleDrag=null;n.classList.remove("luna-dragging");n.style.removeProperty("--luna-toggle-pos");});});
    // Native dialog host remains separate from server forms; select is transactional.
    function dialog(label,cls){var n=document.createElement("dialog");n.className="luna-surface luna-floating "+cls;n.dataset.surface="graphite";n.setAttribute("aria-label",label);document.body.appendChild(n);return n;}
    function actions(n,cancel,accept){var row=document.createElement("div");row.className="luna-dialog-actions";[["Отмена",cancel],["Применить",accept]].forEach(function(item){var b=document.createElement("button");b.type="button";b.textContent=item[0];b.onclick=item[1];row.appendChild(b);});n.appendChild(row);}
    function title(n,label){var h=document.createElement("h2");h.textContent=label;h.style.cssText="font-size:18px;margin:0 0 12px";n.appendChild(h);}
    function open(n,anchor,cleanup){var closed=false;
        function done(){if(closed)return;closed=true;M.cancel(n);try{cleanup();}finally{n.remove();if(anchor&&anchor.isConnected){anchor.setAttribute("aria-expanded","false");anchor.focus({preventScroll:true});}}}
        n.addEventListener("close",done,{once:true});n.addEventListener("click",function(e){var r=n.getBoundingClientRect();if(e.target===n&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))n.close();});
        if(anchor)anchor.setAttribute("aria-expanded","true");try{n.showModal();M.animate(n,[{opacity:0,transform:"scale(.88)"},{opacity:1,transform:"none"}],{duration:120,easing:M.easing.standard});}catch(e){done();throw e;}
        return function(){if(n.open)n.close();done();};
    }
    var picker=enyo.Picker.prototype,activePicker=null;
    wrap(picker,"openPopup",function(old,args){
        var parent=this.container,group=parent;while(group&&!(group instanceof enyo.DatePicker)&&!(group instanceof enyo.TimePicker))group=group.container;
        if(!group||group.lunaWheel===false||!this.hasNode()||!this.items||!this.items.length||typeof HTMLDialogElement==="undefined")return old.apply(this,args);
        if(this.disabled)return;if(activePicker)activePicker();
        var self=this,n=dialog(this.caption||group.label,"luna-picker-dialog"),host=document.createElement("div"),items=this.items.slice(),index=this.popup.fetchIndexByValue(this.value);title(n,group.label||this.caption);n.appendChild(host);
        var wheel=new enyo.LunaWheelPicker({items:items.map(function(v){return typeof v==="string"?v:v.caption;}),index:Number.isInteger(index)?index:0,label:this.caption||group.label,cyclic:this!==group.$.year});wheel.renderInto(host);wheel.removeClass("enyo-fit");
        var close=null;actions(n,function(){close();},function(){wheel.finishSelection();var selected=wheel.index;close();if(!self.destroyed&&selected>=0&&selected<items.length)self.popupSelect(self.popup,selected,index);});
        this.setFocus(true);close=open(n,this.hasNode(),function(){wheel.destroy();if(!self.destroyed)self.setFocus(false);if(self._lunaPickerClose===close)self._lunaPickerClose=null;if(activePicker===close)activePicker=null;});this._lunaPickerClose=activePicker=close;wheel.hasNode().focus();
    });
    wrap(picker,"closePopup",function(old,args){if(this._lunaPickerClose){this._lunaPickerClose();return;}return old.apply(this,args);});
    wrap(picker,"destroy",function(old,args){if(this._lunaPickerClose)this._lunaPickerClose();return old.apply(this,args);});
    // Existing date/time APIs accept invalid ranges/intervals; prevent unbounded loops.
    wrap(enyo.TimePicker.prototype,"minuteIntervalChanged",function(old,args){this.minuteInterval=M.clamp(Math.floor(Number(this.minuteInterval)||1),1,60);old.apply(this,args);});
    // Shared settings surface, with changes applied only on confirmation.
    var activeSettings=null;
    T.open=function(anchor){if(activeSettings){activeSettings();return;}
        var n=dialog("Настройки интерфейса","luna-settings-dialog"),fields={};title(n,"Настройки интерфейса");
        var options={accent:["Акцент",["Синий","Зелёный","Янтарный","Красный"]],density:["Плотность",["Компактная","Обычная","Сенсорная"]],surface:["Плавающие поверхности",["Графит","Полупрозрачные"]],motion:["Движение",["Обычное","Замедленное","Без анимаций"]]};
        Object.keys(options).forEach(function(k){var l=document.createElement("label"),s=document.createElement("select"),d=options[k];l.append(document.createTextNode(d[0]));T.choices[k].forEach(function(v,i){var o=document.createElement("option");o.value=v;o.textContent=d[1][i];s.appendChild(o);});s.value=T.get(k);l.appendChild(s);n.appendChild(l);fields[k]=s;});
        actions(n,function(){activeSettings();},function(){Object.keys(fields).forEach(function(k){T.set(k,fields[k].value);});activeSettings();});activeSettings=open(n,anchor,function(){activeSettings=null;});
    };
})();
