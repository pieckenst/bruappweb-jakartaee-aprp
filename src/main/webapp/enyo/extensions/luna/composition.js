/* Stateful composition primitives. Native form nodes are never cloned or moved. */
(function(){
 var M=enyo.LunaMotion;
 function button(label,fn,cls){var n=document.createElement("button");n.type="button";n.className=cls||"luna-chrome-button";n.textContent=label;n.onclick=fn;return n;}
 function element(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}
 function sample(n){var s=getComputedStyle(n);return {opacity:Number(s.opacity),transform:s.transform==="none"?"none":s.transform};}
 function waitAnimations(animations,done){var pending=animations.filter(Boolean);if(!pending.length){done();return;}var count=pending.length;pending.forEach(function(a){var completed=false;function end(){if(completed)return;completed=true;if(--count===0)done();}a.addEventListener("finish",end,{once:true});a.addEventListener("cancel",end,{once:true});});}
 // The old action set leaves before the new set enters. The host is persistent.
 var commandRuns=new WeakMap();
 M.replaceCommands=function(host,commands,activate,animated){var descriptors=(commands||[]).slice(),ids=new Set();descriptors.forEach(function(c){var id=String(c.id);if(ids.has(id))throw Error("Duplicate command "+id);ids.add(id);});
  var run={};commandRuns.set(host,run);var old=Array.from(host.children),states=old.map(sample),focus=document.activeElement,focusId=focus&&host.contains(focus)&&focus.dataset.command;old.forEach(M.cancel);
  function install(){if(commandRuns.get(host)!==run||!host.isConnected)return;var active=document.activeElement,restoreFocus=focusId&&(active===focus||active===document.body||host.contains(active));host.replaceChildren();descriptors.forEach(function(c){var n=button(String(c.label),function(){if(!n.disabled)activate(c.id);},"luna-toolbar-command");n.dataset.command=String(c.id);n.disabled=!!c.disabled;if(c.danger)n.classList.add("luna-danger");if(c.icon){var label=document.createElement("span");label.className="luna-command-label";label.textContent=String(c.label);n.replaceChildren(enyo.LunaIcons.create(c.icon),label);}host.appendChild(n);if(restoreFocus&&focusId===n.dataset.command&&!n.disabled)n.focus({preventScroll:true});});
   host.removeAttribute("aria-busy");if(animated&&!M.reduced())M.stagger(host.children,[{opacity:0,transform:"translateY(12px)"},{opacity:1,transform:"none"}],{duration:200,easing:M.easing.standard,fill:"backwards"});
  }
  if(!animated||M.reduced()||!old.length){install();return;}
  host.setAttribute("aria-busy","true");old.forEach(function(n){n.inert=true;});waitAnimations(old.map(function(n,i){return M.animate(n,[states[i],{opacity:0,transform:"translateY(12px)"}],{duration:200,easing:M.easing.standard,fill:"both"});}),install);
 };
 M.cancelCommands=function(host){if(!host)return;commandRuns.delete(host);Array.from(host.children).forEach(function(n){M.cancel(n);n.inert=false;});host.removeAttribute("aria-busy");};
 enyo.kind({name:"enyo.LunaComponentSwap",kind:"Control",className:"luna-component-swap",published:{selected:0},events:{onSwap:""},
  rendered:function(){this.inherited(arguments);this._applySwap(false);},selectedChanged:function(){this._applySwap(true);},
  _applySwap:function(animate){var pages=this.getControls(),index=M.clamp(Math.floor(Number(this.selected)||0),0,Math.max(0,pages.length-1)),old=pages[this._shown],next=pages[index],self=this,token=this._swapToken=(this._swapToken||0)+1;this.selected=index;
   if(!next)return;pages.forEach(function(p){var n=p.hasNode();if(n){M.cancel(n);Array.from(n.querySelectorAll("[data-luna-part]")).forEach(M.cancel);n.inert=p!==next;}});
   function enter(){if(self.destroyed||token!==self._swapToken)return;self._shown=index;pages.forEach(function(p){p.setShowing(p===next);});var n=next.hasNode();if(n){n.inert=false;var parts=Array.from(n.querySelectorAll("[data-luna-part]"));if(animate)M.stagger(parts.length?parts:[n],[{opacity:0,transform:"translateY(10px)"},{opacity:1,transform:"none"}],{duration:200,easing:M.easing.standard});}if(animate)self.doSwap(index);}
   if(!animate||!old||old===next||M.reduced()||!old.hasNode()){enter();return;}
   var out=old.hasNode(),parts=Array.from(out.querySelectorAll("[data-luna-part]"));waitAnimations((parts.length?parts:[out]).map(function(n){return M.animate(n,[sample(n),{opacity:0,transform:"translateY(-8px)"}],{duration:300,easing:M.easing.standard,fill:"both"});}),enter);
  },
  _clearSwap:function(){this._swapToken=(this._swapToken||0)+1;this.getControls().forEach(function(c){var n=c.hasNode();if(n){M.cancel(n);Array.from(n.querySelectorAll("[data-luna-part]")).forEach(M.cancel);}});},
  teardownRender:function(){this._clearSwap();this.inherited(arguments);},destroy:function(){this._clearSwap();this.inherited(arguments);}
 });
 enyo.kind({name:"enyo.LunaPanelHeader",kind:"Control",className:"luna-panel-header",published:{title:"",detail:"",count:null,icon:"folder"},components:[{name:"symbol",className:"luna-panel-symbol"},{className:"luna-panel-labels",components:[{name:"heading",nodeTag:"h2"},{name:"detail",className:"luna-panel-detail"}]},{name:"count",className:"luna-panel-count"},{name:"client",className:"luna-panel-actions"}],
  create:function(){this.inherited(arguments);this.titleChanged();this.detailChanged();this.countChanged();},rendered:function(){this.inherited(arguments);this.iconChanged();},
  titleChanged:function(){this.$.heading.setContent(this.title);},detailChanged:function(){this.$.detail.setContent(this.detail);this.$.detail.setShowing(!!this.detail);},countChanged:function(){this.$.count.setContent(this.count==null?"":String(this.count));this.$.count.setShowing(this.count!=null);},
  iconChanged:function(){var n=this.$.symbol.hasNode();if(n)n.replaceChildren(enyo.LunaIcons.create(this.icon));}
 });
 enyo.kind({name:"enyo.LunaEmptyState",kind:"Control",className:"luna-empty-state",published:{title:"Нет записей",detail:"",icon:"empty",actionLabel:""},events:{onAction:""},
  components:[{name:"symbol",className:"luna-empty-symbol"},{name:"heading",nodeTag:"strong"},{name:"description",className:"luna-empty-detail"},{name:"action",kind:"enyo.MotionButton",onclick:"doAction"}],
  create:function(){this.inherited(arguments);this.syncEmpty();},rendered:function(){this.inherited(arguments);this.syncEmpty();},titleChanged:function(){this.syncEmpty();},detailChanged:function(){this.syncEmpty();},iconChanged:function(){this.syncEmpty();},actionLabelChanged:function(){this.syncEmpty();},
  syncEmpty:function(){if(!this.$.symbol)return;var n=this.$.symbol.hasNode();if(n)n.replaceChildren(enyo.LunaIcons.create(this.icon));this.$.heading.setContent(this.title);this.$.description.setContent(this.detail);this.$.description.setShowing(!!this.detail);this.$.action.setContent(this.actionLabel);this.$.action.setShowing(!!this.actionLabel);}
 });
 // Decorator owns the activator relationship; popup retains its own lifecycle.
 enyo.kind({name:"enyo.LunaContextualPopupDecorator",kind:"enyo.LunaBoundControl",className:"luna-context-decorator",published:{caption:"Команды",commands:null},events:{onCommand:""},
  components:[{name:"activator",kind:"enyo.MotionButton",domAttributes:{type:"button","aria-haspopup":"dialog","aria-expanded":"false"},onclick:"togglePopup"},{name:"popup",kind:"enyo.LunaCommandMenu",onPanelClose:"closed",onCommand:"command"}],
  create:function(){this.inherited(arguments);this.captionChanged();this.commandsChanged();},
  captionChanged:function(){this.$.activator.setContent(this.caption);},commandsChanged:function(){this.$.popup.setCommands(this.commands);},
  togglePopup:function(){var n=this.$.popup.hasNode();if(n&&n.open){this.$.popup.closePanel();return;}this.$.popup.setLabel(this.caption);if(this.$.popup.openFor(this.$.activator.hasNode()))this.$.activator.addClass("luna-activator-open");},
  closed:function(){this.$.activator.removeClass("luna-activator-open");},command:function(sender,id){this.doCommand(id);},
  destroy:function(){this.$.popup.closePanel();this.inherited(arguments);}
 });
 // Universal categorized search over supplied real records/actions; no implied backend.
 enyo.kind({name:"enyo.LunaSearchView",kind:"enyo.LunaBoundControl",className:"luna-search-view",published:{items:null,placeholder:"Поиск",query:""},events:{onChoose:""},
  components:[{name:"input",nodeTag:"input",domAttributes:{type:"search","aria-label":"Поиск по разделам",autocomplete:"off"},className:"luna-search-view-input"},{name:"results",className:"luna-search-results"}],
  rendered:function(){this.inherited(arguments);var n=this.$.input.hasNode(),self=this;n.placeholder=this.placeholder;n.value=this.query;n.oninput=function(){self.setQuery(n.value);};n.onkeydown=function(e){if(e.key==="ArrowDown"){var first=self.$.results.hasNode().querySelector("button,a");if(first){e.preventDefault();first.focus();}}};this.paintResults();},
  itemsChanged:function(){this.paintResults();},queryChanged:function(){var n=this.$.input.hasNode();if(n&&n.value!==this.query)n.value=this.query;this.paintResults();},
  paintResults:function(){var host=this.$.results&&this.$.results.hasNode();if(!host)return;var self=this,q=String(this.query||"").trim().toLocaleLowerCase(),tokens=q.split(/\s+/).filter(Boolean),groups=new Map();
   (this.items||[]).forEach(function(item){var hay=[item.label,item.detail,item.category,item.keywords].join(" ").toLocaleLowerCase();if(!tokens.every(function(t){return hay.includes(t);}))return;var group=item.category||"Результаты";if(!groups.has(group))groups.set(group,[]);groups.get(group).push(item);});
   host.replaceChildren();groups.forEach(function(items,label){var h=element("h3","luna-section-title",label);host.appendChild(h);items.forEach(function(item){var n=item.href?element("a","luna-search-result"):item.readOnly?element("div","luna-search-result luna-search-readonly"):button("",function(){self.doChoose(item);},"luna-search-result");if(item.href)n.href=item.href;var symbol=element("span","luna-search-symbol"),copy=element("span","luna-search-copy");symbol.appendChild(enyo.LunaIcons.create(item.icon||(item.href?"folder":item.readOnly?"info":"search")));if(item.severity)symbol.dataset.severity=item.severity;copy.appendChild(element("strong","",item.label));if(item.detail)copy.appendChild(element("small","",item.detail));n.append(symbol,copy);host.appendChild(n);});});
   if(!groups.size){var e=element("div","luna-empty-inline","Ничего не найдено");e.prepend(enyo.LunaIcons.create("empty"));host.appendChild(e);}
  }
 });
 // Pullout uses original Toaster and its draggable child contract, not an
 // independent fabricated navigation layer.
 enyo.kind({name:"enyo.LunaPullout",kind:"enyo.Toaster",className:"enyo-toaster luna-pullout",published:{title:"Панель"},chrome:[{name:"animator",kind:"enyo.Animator",onAnimate:"animate",onEnd:"finishAnimate"},{name:"handle",kind:"enyo.MotionButton",className:"luna-pullout-grab",slidingHandler:true,content:"",domAttributes:{type:"button","aria-label":"Закрыть панель"},onclick:"close"},{name:"heading",className:"luna-pullout-heading"},{name:"client",className:"luna-pullout-content"}],
  componentsReady:function(){this.inherited(arguments);this.titleChanged();},titleChanged:function(){if(this.$.heading)this.$.heading.setContent(this.title);}
 });
 // A workspace overview has real destinations or an explicit local selection callback.
 enyo.kind({name:"enyo.LunaWorkspaceOverview",kind:"enyo.LunaBoundControl",className:"luna-workspace-overview",published:{items:null,selected:null},events:{onChoose:""},
  rendered:function(){this.inherited(arguments);this.paintOverview();},itemsChanged:function(){this.paintOverview();},selectedChanged:function(){this.paintOverview();},
  paintOverview:function(){var host=this.hasNode();if(!host)return;var self=this,focused=document.activeElement,key=focused&&host.contains(focused)&&focused.dataset.workspaceKey;host.replaceChildren();
   (this.items||[]).forEach(function(item){var n=item.href?element("a","luna-workspace-card bru-launch"):button("",function(){self.doChoose(item);},"luna-workspace-card bru-launch");n.dataset.workspaceKey=String(item.id);if(item.href)n.href=item.href;if(item.id===self.selected){if(item.href)n.setAttribute("aria-current","page");else n.setAttribute("aria-pressed","true");}else if(!item.href)n.setAttribute("aria-pressed","false");
    var badge=element("span","bru-emblem",item.emblem||"");if(!item.emblem)badge.appendChild(enyo.LunaIcons.create(item.icon||"folder"));n.append(badge,element("strong","",item.label),element("span","",item.detail||""));host.appendChild(n);if(key===n.dataset.workspaceKey)n.focus({preventScroll:true});});
  }
 });
 enyo.kind({name:"enyo.LunaDashboard",kind:"enyo.LunaBoundControl",className:"luna-dashboard",published:{facts:null,workspaces:null},
  components:[{name:"overview",kind:"enyo.LunaWorkspaceOverview"},{name:"factsHost",nodeTag:"dl",className:"luna-dashboard-facts"}],
  rendered:function(){this.inherited(arguments);this.workspacesChanged();this.factsChanged();},workspacesChanged:function(){if(this.$.overview)this.$.overview.setItems(this.workspaces);},
  factsChanged:function(){var host=this.$.factsHost&&this.$.factsHost.hasNode();if(!host)return;host.replaceChildren();(this.facts||[]).forEach(function(f){var n=element("div","luna-dashboard-fact");n.append(element("dt","",f.label),element("dd","",f.value==null?"Недоступно":String(f.value)));host.appendChild(n);});}
 });
})();
