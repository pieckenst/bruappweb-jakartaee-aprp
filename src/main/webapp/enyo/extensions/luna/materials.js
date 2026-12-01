/* Rendering policy for stock Enyo controls. Original bitmap mode stays available. */
(function(){
 var M=enyo.LunaMotion,T=enyo.LunaTheme,root=document.documentElement;
 var paths={search:"M10 3a7 7 0 1 0 0 14a7 7 0 0 0 0-14M15 15l6 6",back:"M15 4l-8 8 8 8",close:"M6 6l12 12M18 6L6 18",check:"M4 12l5 5L20 6",plus:"M12 4v16M4 12h16",menu:"M4 7h16M4 12h16M4 17h16",folder:"M3 6h7l2 3h9v12H3z",empty:"M4 8l3-4h10l3 4v12H4zM4 13h5l2 3h2l2-3h5",warning:"M12 3l10 18H2zM12 9v5M12 17v1",info:"M12 10v8M12 6v1M12 2a10 10 0 1 0 0 20a10 10 0 0 0 0-20"};
 enyo.LunaIcons={create:function(name){var ns="http://www.w3.org/2000/svg",s=document.createElementNS(ns,"svg"),p=document.createElementNS(ns,"path");s.setAttribute("viewBox","0 0 24 24");s.setAttribute("aria-hidden","true");s.classList.add("luna-icon");p.setAttribute("d",paths[name]||paths.info);p.setAttribute("fill","none");p.setAttribute("stroke","currentColor");p.setAttribute("stroke-width","1.8");p.setAttribute("stroke-linecap","round");p.setAttribute("stroke-linejoin","round");s.appendChild(p);return s;}};
 function apply(){root.classList.toggle("luna-enhanced",T.get("rendering")!=="original");}
 apply();document.addEventListener("luna-themechange",function(e){if(e.detail.key==="rendering")apply();});
 // Preserve original APIs and actual native states. The renderer never toggles values.
 // A declarative adapter registry maps actual native kind markup to a material recipe.
 // State flags are independent: selected+focused+pressed is a valid combination.
 var recipes=[
  ["checkbox",".enyo-checkbox"],["segment",".enyo-radiobutton,.enyo-tabbutton"],["toggle",".enyo-toggle-button"],["slider",".enyo-slider"],["thumb",".enyo-slider-button"],["progress-button",".enyo-progress-button"],["progress",".enyo-progress-bar"],["cancel",".enyo-progress-button-cancel"],["search-icon",".enyo-search-input-search"],["picker",".enyo-picker-button,.enyo-listselector"],["tool",".enyo-tool-button,.enyo-toolbutton"],["grab",".enyo-grabbutton"],["menu-arrow",".enyo-menuitem-arrow"],["menu-item",".enyo-menuitem"],["field",".enyo-input,.enyo-password-input,.enyo-tool-input"],["row",".enyo-item"],["button",".enyo-custom-button,.enyo-button"],["spinner",".enyo-spinner,.enyo-spinner-large"]
 ];
 var selectors=recipes.map(function(r){return r[1];}).join(",");
 function recipe(n){var r=recipes.find(function(r){return n.matches(r[1]);});return r?r[0]:null;}
 function flags(n){var input=n.matches("input,textarea,select")?n:n.querySelector("input,textarea,select"),disabled=n.matches(":disabled,[aria-disabled=true],.enyo-disabled,.enyo-button-disabled,.enyo-checkbox-disabled")||!!n.closest("[inert]")||!!(input&&input.disabled),
 pressed=n.matches(".luna-pressed,.enyo-button-down,.enyo-checkbox-down"),selected=n.matches("[aria-checked=true],[aria-selected=true],[aria-pressed=true],.enyo-checkbox-checked,.enyo-button-depressed,.enyo-depressed,.enyo-checked"),
 focused=n.matches(":focus-visible,:focus-within"),busy=n.matches("[aria-busy=true],[data-bru-working=true]"),invalid=n.matches("[aria-invalid=true]")||!!(input&&input.getAttribute("aria-invalid")==="true");
 return {disabled:disabled,pressed:pressed,selected:selected,focused:focused,busy:busy,invalid:invalid};}
 function primary(f){return f.disabled?"disabled":f.busy?"busy":f.pressed?"pressed":f.focused?"focused":f.selected?"selected":"normal";}
 function attr(n,k,v){if(n.getAttribute(k)!==v)n.setAttribute(k,v);}
 function refresh(n){var r=recipe(n);if(!r)return;var f=flags(n);attr(n,"data-luna-recipe",r);attr(n,"data-luna-state",primary(f));attr(n,"data-luna-states",Object.keys(f).filter(function(k){return f[k];}).join(" "));}
 enyo.LunaRender={state:function(n){return primary(flags(n));},flags:flags,recipe:recipe,recipes:recipes.map(function(r){return r[0];}),refresh:refresh};
 var pending=new Set(),raf=0;function schedule(n){if(!(n instanceof Element))return;var c=n;while(c){c=c.closest(selectors);if(!c)break;pending.add(c);c=c.parentElement;}if(!raf)raf=requestAnimationFrame(function(){raf=0;pending.forEach(function(el){if(el.isConnected)refresh(el);});pending.clear();});}
 function start(){document.querySelectorAll(selectors).forEach(schedule);new MutationObserver(function(entries){entries.forEach(function(e){if(e.type==="attributes"){schedule(e.target);if(e.attributeName==="inert")e.target.querySelectorAll(selectors).forEach(schedule);}else e.addedNodes.forEach(function(n){if(n instanceof Element){schedule(n);n.querySelectorAll(selectors).forEach(schedule);}});});}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["class","aria-checked","aria-selected","aria-pressed","aria-disabled","disabled","aria-busy","aria-invalid","inert","data-bru-working"]});["focusin","focusout"].forEach(function(t){document.addEventListener(t,function(e){schedule(e.target);});});}
 if(document.body)start();else document.addEventListener("DOMContentLoaded",start,{once:true});
 // Original radio group uses its existing selected button and focus contract.
 var radio=enyo.RadioGroup.prototype,changed=radio.valueChanged,rendered=radio.rendered,teardown=radio.teardownRender;
 function paintSegment(c,animated){var host=c.hasNode(),selected=c.fetchControlByValue(c.value),n=selected&&selected.hasNode();if(!host||!n)return;var rect=n.getBoundingClientRect(),hr=host.getBoundingClientRect(),x=rect.left-hr.left+host.scrollLeft,y=rect.top-hr.top+host.scrollTop;
  var indicator=c._lunaIndicator;if(!indicator||!indicator.isConnected){indicator=c._lunaIndicator=document.createElement("span");indicator.className="luna-segment-indicator";indicator.setAttribute("aria-hidden","true");host.prepend(indicator);}
  var old=indicator.getBoundingClientRect(),previous=indicator.style.width;M.cancel(indicator);indicator.style.cssText="left:"+x+"px;top:"+y+"px;width:"+rect.width+"px;height:"+rect.height+"px;";
  if(animated&&previous)M.animate(indicator,[{transform:"translate("+(old.left-rect.left)+"px,"+(old.top-rect.top)+"px) scaleX("+(old.width/Math.max(1,rect.width))+")"},{transform:"none"}],{duration:220,easing:M.easing.standard});
 }
 radio.valueChanged=function(){changed.apply(this,arguments);paintSegment(this,true);};
 radio.rendered=function(){rendered.apply(this,arguments);var self=this;paintSegment(this,false);if(this._lunaRadioResize)this._lunaRadioResize.disconnect();if(window.ResizeObserver){this._lunaRadioResize=new ResizeObserver(function(){paintSegment(self,false);});this._lunaRadioResize.observe(this.hasNode());}};
 radio.teardownRender=function(){if(this._lunaRadioResize)this._lunaRadioResize.disconnect();if(this._lunaIndicator)M.cancel(this._lunaIndicator);this._lunaIndicator=null;return teardown.apply(this,arguments);};
 var destroy=radio.destroy;radio.destroy=function(){if(this._lunaRadioResize)this._lunaRadioResize.disconnect();if(this._lunaIndicator)M.cancel(this._lunaIndicator);return destroy.apply(this,arguments);};
})();
