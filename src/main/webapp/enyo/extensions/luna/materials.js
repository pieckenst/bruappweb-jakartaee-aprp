/* Rendering policy for stock Enyo controls. Original bitmap mode stays available. */
(function(){
 var M=enyo.LunaMotion,T=enyo.LunaTheme,root=document.documentElement;
 var paths={
  car:"M3 16v-5l3-6h12l3 6v5H3zM3 11h18M5 16v3h3v-3M16 16v3h3v-3M6 13h2M16 13h2",
  student:"M2 8l10-5 10 5-10 5zM6 10v6c3 3 9 3 12 0v-6M21 9v7",
  employee:"M4 5h16v15H4zM9 5V3h6v2M12 9a2 2 0 1 0 0 4a2 2 0 0 0 0-4M8 17c0-4 8-4 8 0",
  error:"M12 2a10 10 0 1 0 0 20a10 10 0 0 0 0-20M8 8l8 8M16 8l-8 8",
  home:"M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  filter:"M3 5h18l-7 8v6l-4 2v-8z",
  reset:"M4 10a8 8 0 1 1 1 7M4 4v6h6",
  refresh:"M20 9a8 8 0 0 0-14-4L3 8M3 3v5h5M4 15a8 8 0 0 0 14 4l3-3M21 21v-5h-5",
  edit:"M4 16L16 4l4 4L8 20H4zM13 7l4 4",
  records:"M4 4h16v16H4zM8 9h8M8 13h8M8 17h5",
  copy:"M8 8h12v13H8zM16 8V3H4v13h4",
  delete:"M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7",
  theme:"M12 2a10 10 0 1 0 0 20zM12 2a10 10 0 0 1 0 20",
  layout:"M3 4h18v13H3zM8 21h8M12 17v4",
  settings:"M4 6h16M4 12h16M4 18h16M8 3v6M15 9v6M10 15v6",
  overview:"M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z",
  table:"M3 4h18v16H3zM3 9h18M3 14h18M10 9v11",
  cards:"M3 4h8v16H3zM13 4h8v16h-8zM5 8h4M15 8h4",
  auto:"M4 5h16M4 12h16M4 19h16M7 3v4M17 10v4M10 17v4",
  catalog:"M3 4h8v7H3zM13 4h8v7h-8zM3 13h8v7H3zM13 13h8v7h-8z",
  bell:"M5 17h14l-2-3V9a5 5 0 0 0-10 0v5zM10 20h4",
  search:"M10 3a7 7 0 1 0 0 14a7 7 0 0 0 0-14M15 15l6 6",back:"M15 4l-8 8 8 8",close:"M6 6l12 12M18 6L6 18",check:"M4 12l5 5L20 6",plus:"M12 4v16M4 12h16",menu:"M4 7h16M4 12h16M4 17h16",folder:"M3 6h7l2 3h9v12H3z",empty:"M4 8l3-4h10l3 4v12H4zM4 13h5l2 3h2l2-3h5",warning:"M12 3l10 18H2zM12 9v5M12 17v1",info:"M12 10v8M12 6v1M12 2a10 10 0 1 0 0 20a10 10 0 0 0 0-20"};
 enyo.LunaIcons={create:function(name){var ns="http://www.w3.org/2000/svg",s=document.createElementNS(ns,"svg"),p=document.createElementNS(ns,"path");s.setAttribute("viewBox","0 0 24 24");s.setAttribute("aria-hidden","true");s.setAttribute("focusable","false");s.setAttribute("data-luna-icon",Object.prototype.hasOwnProperty.call(paths,name)?name:"info");s.classList.add("luna-icon");p.setAttribute("d",Object.prototype.hasOwnProperty.call(paths,name)?paths[name]:paths.info);p.setAttribute("fill","none");p.setAttribute("stroke","currentColor");p.setAttribute("stroke-width","2");p.setAttribute("stroke-linecap","round");p.setAttribute("stroke-linejoin","round");s.appendChild(p);return s;}};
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
 radio.rendered=function(){rendered.apply(this,arguments);var self=this;paintSegment(this,false);if(this._lunaRadioResize)this._lunaRadioResize.disconnect();if(window.ResizeObserver){this._lunaRadioResize=new ResizeObserver(function(){paintSegment(self,false);});var host=this.hasNode();if(host){this._lunaRadioResize.observe(host);Array.from(host.children).filter(function(n){return n!==self._lunaIndicator;}).forEach(function(n){self._lunaRadioResize.observe(n);});}}};
 radio.teardownRender=function(){if(this._lunaRadioResize)this._lunaRadioResize.disconnect();if(this._lunaIndicator)M.cancel(this._lunaIndicator);this._lunaIndicator=null;return teardown.apply(this,arguments);};
 var destroy=radio.destroy;radio.destroy=function(){if(this._lunaRadioResize)this._lunaRadioResize.disconnect();if(this._lunaIndicator)M.cancel(this._lunaIndicator);return destroy.apply(this,arguments);};
})();
