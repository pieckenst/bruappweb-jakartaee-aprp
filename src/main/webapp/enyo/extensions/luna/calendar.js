/* Calendar grid, preserving the native DatePicker Date and change contracts. */
(function(){
 var M=enyo.LunaMotion;
 function date(y,m,d){var v=new Date(0);v.setHours(12,0,0,0);v.setFullYear(y,m,d);return v;}
 function clone(v){return date(v.getFullYear(),v.getMonth(),v.getDate());}
 function key(v){return [v.getFullYear(),v.getMonth()+1,v.getDate()].join("-");}
 function monthLength(y,m){return date(y,m+1,0).getDate();}
 function addDays(v,n){return date(v.getFullYear(),v.getMonth(),v.getDate()+n);}
 function addMonths(v,n){var t=date(v.getFullYear(),v.getMonth()+n,1);return date(t.getFullYear(),t.getMonth(),Math.min(v.getDate(),monthLength(t.getFullYear(),t.getMonth())));}
 function node(tag,cls,content){var n=document.createElement(tag);if(cls)n.className=cls;if(content!=null)n.textContent=content;return n;}
 function button(label,fn,cls){var n=node("button",cls,label);n.type="button";n.onclick=fn;return n;}
 enyo.LunaCalendarMath={date:date,key:key,monthLength:monthLength,addDays:addDays,addMonths:addMonths};
 enyo.kind({name:"enyo.LunaCalendar",kind:"Control",className:"luna-calendar",published:{value:null,minYear:1900,maxYear:2099,locale:"ru-RU",firstDay:1,disabled:false},events:{onChange:"",onAccept:""},
  create:function(){this.inherited(arguments);this._selected=this._bound(this.value instanceof Date&&Number.isFinite(this.value.getTime())?clone(this.value):clone(new Date()));this._cursor=clone(this._selected);},
  _limits:function(){var lo=M.clamp(Math.floor(Number(this.minYear)||1900),1,9999),hi=M.clamp(Math.floor(Number(this.maxYear)||2099),lo,9999);return [date(lo,0,1),date(hi,11,31)];},
  _bound:function(v){var r=this._limits();return v<r[0]?r[0]:v>r[1]?r[1]:v;},
  _allowed:function(v){var r=this._limits();return v>=r[0]&&v<=r[1];},
  valueChanged:function(){if(!(this.value instanceof Date)||!Number.isFinite(this.value.getTime()))return;this._selected=this._bound(clone(this.value));this._cursor=clone(this._selected);this.paint(false);},
  minYearChanged:function(){this._rangeChanged();},maxYearChanged:function(){this._rangeChanged();},_rangeChanged:function(){if(!this._selected)return;this._selected=this._bound(this._selected);this._cursor=this._bound(this._cursor);this.paint(false);},
  disabledChanged:function(){this.paint(false);},firstDayChanged:function(){this.paint(false);},localeChanged:function(){this.paint(false);},
  rendered:function(){this.inherited(arguments);this.paint(false);},
  _format:function(v,options){try{return new Intl.DateTimeFormat(this.locale,options).format(v);}catch(_){return new Intl.DateTimeFormat("ru-RU",options).format(v);}},
  getSelection:function(){return clone(this._selected);},
  _select:function(v,focus){if(this.disabled||!this._allowed(v))return;var changed=key(this._selected)!==key(v);this._selected=clone(v);this._cursor=clone(v);this.value=clone(v);this.paint(focus);if(changed)this.doChange(this.getSelection());},
  _move:function(v,focus){if(this.disabled)return;this._cursor=this._bound(v);this.paint(focus);},
  _key:function(e){if(this.disabled)return;var c=this._cursor,first=((Number(this.firstDay)||0)%7+7)%7,v=null;
   switch(e.key){case "ArrowLeft":v=addDays(c,-1);break;case "ArrowRight":v=addDays(c,1);break;case "ArrowUp":v=addDays(c,-7);break;case "ArrowDown":v=addDays(c,7);break;case "Home":v=addDays(c,-((c.getDay()-first+7)%7));break;case "End":v=addDays(c,6-((c.getDay()-first+7)%7));break;case "PageUp":v=addMonths(c,e.shiftKey?-12:-1);break;case "PageDown":v=addMonths(c,e.shiftKey?12:1);break;case "Enter":case " ":e.preventDefault();e.stopPropagation();this._select(c,true);this.doAccept(this.getSelection());return;default:return;}e.preventDefault();e.stopPropagation();this._move(v,true);
  },
  paint:function(focus){var h=this.hasNode(),self=this;if(!h||!this._cursor||!this._selected)return;var c=this._cursor,y=c.getFullYear(),m=c.getMonth(),first=((Number(this.firstDay)||0)%7+7)%7,month=date(y,m,1),start=addDays(month,-((month.getDay()-first+7)%7)),today=key(new Date()),oldMonth=h.dataset.month,monthKey=y+"-"+m,active=document.activeElement,focusRole=active&&h.contains(active)&&active.dataset.calendarRole;
   h.replaceChildren();h.dataset.month=monthKey;var chrome=node("div","luna-calendar-header"),label=node("div","luna-calendar-month",this._format(month,{month:"long",year:"numeric"}));label.id=this.id+"-month";label.setAttribute("aria-live","polite");
   function nav(text,aria,delta,role){var b=button(text,function(){self._move(addMonths(self._cursor,delta),false);},"luna-calendar-nav");b.setAttribute("aria-label",aria);b.dataset.calendarRole=role;var t=addMonths(c,delta);b.disabled=self.disabled||t.getFullYear()<self._limits()[0].getFullYear()||t.getFullYear()>self._limits()[1].getFullYear();return b;}
   chrome.append(nav("«","Предыдущий год",-12,"prevYear"),nav("‹","Предыдущий месяц",-1,"prevMonth"),label,nav("›","Следующий месяц",1,"nextMonth"),nav("»","Следующий год",12,"nextYear"));h.appendChild(chrome);
   var jump=node("div","luna-calendar-jump"),monthSelect=node("select"),yearInput=node("input"),limits=this._limits();monthSelect.setAttribute("aria-label","Месяц календаря");monthSelect.dataset.calendarRole="month";for(var i=0;i<12;i++){var o=node("option","",this._format(date(y,i,1),{month:"long"}));o.value=i;monthSelect.appendChild(o);}monthSelect.value=m;monthSelect.disabled=this.disabled;monthSelect.onchange=function(){self._move(date(y,Number(this.value),Math.min(c.getDate(),monthLength(y,Number(this.value)))),false);};
   yearInput.type="number";yearInput.min=limits[0].getFullYear();yearInput.max=limits[1].getFullYear();yearInput.value=y;yearInput.setAttribute("aria-label","Год календаря");yearInput.dataset.calendarRole="year";yearInput.disabled=this.disabled;yearInput.onchange=function(){var n=M.clamp(Math.floor(Number(this.value)||y),Number(this.min),Number(this.max));self._move(date(n,m,Math.min(c.getDate(),monthLength(n,m))),false);};jump.append(monthSelect,yearInput);h.appendChild(jump);
   var grid=node("table","luna-calendar-grid");grid.setAttribute("role","grid");grid.setAttribute("aria-labelledby",label.id);grid.setAttribute("aria-disabled",String(this.disabled));var head=node("thead"),hr=node("tr");for(i=0;i<7;i++){var th=node("th","",this._format(addDays(date(2024,0,7),((first+i)%7)),{weekday:"short"}));th.scope="col";hr.appendChild(th);}head.appendChild(hr);grid.appendChild(head);var body=node("tbody"),focused=null;
   for(var r=0;r<6;r++){var tr=node("tr");for(i=0;i<7;i++){var v=addDays(start,r*7+i),k=key(v),cell=node("td"),b=button(String(v.getDate()),(function(day){return function(){self._select(day,true);};})(v),"luna-calendar-day");cell.setAttribute("role","gridcell");cell.setAttribute("aria-selected",String(k===key(this._selected)));b.dataset.date=k;b.tabIndex=k===key(c)?0:-1;b.disabled=this.disabled||!this._allowed(v);b.setAttribute("aria-label",this._format(v,{dateStyle:"full"}));if(k===today)b.setAttribute("aria-current","date");if(v.getMonth()!==m)b.classList.add("luna-calendar-other");if(k===key(c))focused=b;b.onkeydown=function(e){self._key(e);};cell.appendChild(b);tr.appendChild(cell);}body.appendChild(tr);}grid.appendChild(body);h.appendChild(grid);
   var footer=node("div","luna-calendar-footer"),now=button("Сегодня",function(){self._select(clone(new Date()),true);});now.disabled=this.disabled||!this._allowed(clone(new Date()));now.dataset.calendarRole="today";footer.append(now,node("span","luna-calendar-selected",this._format(this._selected,{dateStyle:"long"})));h.appendChild(footer);
   if(oldMonth&&oldMonth!==monthKey)M.animate(body,[{opacity:.35,transform:"translateX(6px)"},{opacity:1,transform:"none"}],{duration:180,easing:M.easing.standard});
   if(focus&&focused&&!focused.disabled)focused.focus({preventScroll:true});else if(focusRole){var target=h.querySelector('[data-calendar-role="'+focusRole+'"]');if(target&&!target.disabled)target.focus({preventScroll:true});else if(focused)focused.focus({preventScroll:true});}
  },
  focusDate:function(){var n=this.hasNode();if(n){var b=n.querySelector(".luna-calendar-day[tabindex='0']");if(b&&!b.disabled)b.focus();}},
  destroy:function(){var n=this.hasNode();if(n){var body=n.querySelector("tbody");if(body)M.cancel(body);}this.inherited(arguments);}
 });
})();
