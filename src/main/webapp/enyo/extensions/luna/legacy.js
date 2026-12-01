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
        var self=this,isDate=group instanceof enyo.DatePicker,snapshot=new Date(group.value.getTime()),n=dialog(group.label||(isDate?"Дата":"Время"),"luna-picker-dialog luna-multi-picker"),host=document.createElement("div"),fields={},order=[],close=null,updating=false;
        if(isDate&&group.lunaDatePresentation==="calendar"&&!group.hideDay&&!group.hideMonth&&!group.hideYear&&enyo.LunaCalendar){
            title(n,group.label||"Дата");n.classList.add("luna-calendar-dialog");n.appendChild(host);
            var cal=new enyo.LunaCalendar({value:snapshot,minYear:group.minYear,maxYear:group.maxYear,locale:group.lunaLocale||"ru-RU",firstDay:group.lunaFirstDay==null?1:group.lunaFirstDay});
            cal.renderInto(host);cal.removeClass("enyo-fit");actions(n,function(){close();},function(){var chosen=cal.getSelection(),value=new Date(snapshot.getTime());value.setFullYear(chosen.getFullYear(),chosen.getMonth(),chosen.getDate());close();if(!group.destroyed&&value.getTime()!==snapshot.getTime()){group.setValue(value);group.doChange(group.value);}});
            group.applyToPickers("setFocus",[true]);close=open(n,this.hasNode(),function(){cal.destroy();if(!group.destroyed)group.applyToPickers("setFocus",[false]);if(self._lunaPickerClose===close)self._lunaPickerClose=null;if(group._lunaPickerClose===close)group._lunaPickerClose=null;if(activePicker===close)activePicker=null;});
            self._lunaPickerClose=group._lunaPickerClose=activePicker=close;cal.focusDate();return;
        }
        title(n,group.label||(isDate?"Дата":"Время"));host.className="luna-picker-columns";n.appendChild(host);
        var labels={year:"Год",month:"Месяц",day:"День",hour:"Часы",minute:"Минуты",ampm:"Период"};
        var names=isDate?["year","month","day"]:["hour","minute","ampm"];
        function normalize(v){return typeof v==="object"&&v!==null?v:{caption:String(v),value:v};}
        function findIndex(items,value){var index=items.findIndex(function(it){return Number(it.value)===Number(value);});return Math.max(0,index);}
        function read(key,fallback){var f=fields[key],v=f&&f.items[f.wheel.index];return v?Number(v.value):fallback;}
        function makeField(key,control,initial){
            var cell=document.createElement("div"),caption=document.createElement("div"),wheelHost=document.createElement("div"),items=(control.items||[]).map(normalize);if(!items.length)return;
            cell.className="luna-picker-column";caption.className="luna-picker-column-label";caption.textContent=labels[key];cell.append(caption,wheelHost);host.appendChild(cell);
            var wheel=new enyo.LunaWheelPicker({items:items.map(function(v){return v.caption;}),index:findIndex(items,initial),label:labels[key],cyclic:key!=="year"});
            fields[key]={wheel:wheel,items:items};order.push(key);wheel.doChange=function(){if(!updating&&(key==="year"||key==="month"))syncDays();};wheel.renderInto(wheelHost);wheel.removeClass("enyo-fit");
        }
        var initial=isDate?{year:snapshot.getFullYear(),month:snapshot.getMonth(),day:snapshot.getDate()}:{hour:group.is24HrMode?snapshot.getHours():snapshot.getHours()%12||12,minute:Math.floor(snapshot.getMinutes()/group.minuteInterval)*group.minuteInterval,ampm:snapshot.getHours()>=12?12:0};
        // Respect the original locale's field order and hideDay/hideMonth/hideYear.
        group.pickers.filter(function(p){return names.indexOf(p.name)>=0&&p.showing;}).forEach(function(p){makeField(p.name,p,initial[p.name]);});
        if(!order.length){n.remove();return old.apply(this,args);}
        function syncDays(){if(!fields.day)return;var f=fields.day,old=read("day",initial.day),year=read("year",initial.year),month=read("month",initial.month),max=group.monthLength(year,month);if(max===f.items.length)return;updating=true;
            try{f.items=Array.from({length:max},function(_,i){return {caption:String(i+1),value:i+1};});f.wheel.setItems(f.items.map(function(v){return v.caption;}));f.wheel.setIndex(Math.min(max,Math.max(1,old))-1);}finally{updating=false;}}
        syncDays();
        function commit(){if(group.destroyed||self.destroyed){close();return;}var value=new Date(snapshot.getTime());
            // Resolve year/month first; a shorter month may clamp the day wheel.
            if(isDate){["year","month"].forEach(function(k){if(fields[k])fields[k].wheel.finishSelection();});syncDays();if(fields.day)fields.day.wheel.finishSelection();
                var y=read("year",initial.year),m=read("month",initial.month),d=Math.min(group.monthLength(y,m),read("day",initial.day));value.setFullYear(y,m,d);
            }else{order.forEach(function(k){fields[k].wheel.finishSelection();});var h=read("hour",initial.hour),minute=read("minute",initial.minute);if(!group.is24HrMode)h=h%12+read("ampm",initial.ampm);value.setHours(h,minute);}
            close();if(value.getTime()!==snapshot.getTime()&&!group.destroyed){group.setValue(value);group.doChange(group.value);}
        }
        actions(n,function(){close();},commit);group.applyToPickers("setFocus",[true]);
        close=open(n,this.hasNode(),function(){order.forEach(function(k){fields[k].wheel.destroy();});if(!group.destroyed)group.applyToPickers("setFocus",[false]);if(self._lunaPickerClose===close)self._lunaPickerClose=null;if(group._lunaPickerClose===close)group._lunaPickerClose=null;if(activePicker===close)activePicker=null;});
        self._lunaPickerClose=group._lunaPickerClose=activePicker=close;var focused=fields[this.name]||fields[order[0]];focused.wheel.hasNode().focus();

    });
    wrap(picker,"closePopup",function(old,args){if(this._lunaPickerClose){this._lunaPickerClose();return;}return old.apply(this,args);});
    wrap(picker,"destroy",function(old,args){if(this._lunaPickerClose)this._lunaPickerClose();return old.apply(this,args);});
    [enyo.DatePicker.prototype,enyo.TimePicker.prototype].forEach(function(proto){wrap(proto,"destroy",function(old,args){if(this._lunaPickerClose)this._lunaPickerClose();return old.apply(this,args);});});
    // Existing date/time APIs accept invalid ranges/intervals; prevent unbounded loops.
    wrap(enyo.DatePicker.prototype,"yearRangeChanged",function(old,args){this.minYear=M.clamp(Math.floor(Number(this.minYear)||1900),1,9999);this.maxYear=M.clamp(Math.floor(Number(this.maxYear)||2099),this.minYear,9999);return old.apply(this,args);});
    enyo.DatePicker.prototype.monthLength=function(year,month){var d=new Date(0);d.setFullYear(year,month+1,0);return d.getDate();};
    wrap(enyo.TimePicker.prototype,"minuteIntervalChanged",function(old,args){this.minuteInterval=M.clamp(Math.floor(Number(this.minuteInterval)||1),1,60);old.apply(this,args);});
    // Shared settings surface, with changes applied only on confirmation.
    var activeSettings=null;
    T.open=function(anchor){if(activeSettings){activeSettings();return;}
        var n=dialog("Настройки интерфейса","luna-settings-dialog"),fields={};title(n,"Настройки интерфейса");
        var options={accent:["Акцент",["Синий","Зелёный","Янтарный","Красный"]],density:["Плотность",["Компактная","Обычная","Сенсорная","TV"]],surface:["Плавающие поверхности",["Графит","Полупрозрачные"]],motion:["Движение",["Обычное","Замедленное","Без анимаций"]],rendering:["Отрисовка",["Оригинальные ресурсы","Объёмные поверхности","Векторные состояния"]],scale:["Масштаб",["85%","100%","115%","130%"]],texture:["Фактура",["Гладкая","Тонкие полосы"]]};
        Object.keys(options).forEach(function(k){var l=document.createElement("label"),s=document.createElement("select"),d=options[k];l.append(document.createTextNode(d[0]));T.choices[k].forEach(function(v,i){var o=document.createElement("option");o.value=v;o.textContent=d[1][i];s.appendChild(o);});s.value=T.get(k);l.appendChild(s);n.appendChild(l);fields[k]=s;});
        actions(n,function(){activeSettings();},function(){Object.keys(fields).forEach(function(k){T.set(k,fields[k].value);});activeSettings();});activeSettings=open(n,anchor,function(){activeSettings=null;});
    };
})();
