/* Opt-in modern flex, original pane lifecycle and adaptive native surfaces. */
(function(){
 var M=enyo.LunaMotion,F=enyo.FlexLayout.prototype,flow=F.flow;
 function align(v,pack){return {start:"flex-start",end:"flex-end",center:"center",justify:"space-between",stretch:"stretch",baseline:"baseline"}[v]||(pack?"flex-start":"stretch");}
 // A container owns its own display styles separately from the styles it assigns to children.
 function own(c,slot,k,v){var map=c[slot]||(c[slot]={});if(!(k in map))map[k]={previous:c.domStyles[k],installed:v};else map[k].installed=v;if(v==null)delete c.domStyles[k];else c.domStyles[k]=v;}
 function restore(c,slot){var map=c[slot];if(!map)return;Object.keys(map).forEach(function(k){var s=map[k];if(c.domStyles[k]!==s.installed)return;if(s.previous===undefined)delete c.domStyles[k];else c.domStyles[k]=s.previous;});c[slot]=null;}
 var containerSlot="_lunaContainerStyles",childSlot="_lunaChildStyles";
 F.flow=function(container){var children=container.children||[];restore(container,containerSlot);children.forEach(function(c){restore(c,childSlot);});flow.apply(this,arguments);var mode=container.lunaFlexMode;
  if(mode!=="modern"&&mode!=="legacy-percent")return;
  // Both opt-in modes use a definite flex extent, so percentage descendants resolve against the allocated space.
  var vertical=this.flexClass==="enyo-vflexbox";own(container,containerSlot,"display","flex");own(container,containerSlot,"flex-direction",vertical?"column":"row");own(container,containerSlot,"justify-content",align(container.pack||this.pack,true));own(container,containerSlot,"align-items",align(container.align||this.align,false));
  children.forEach(function(c){var f=Number(c.flex)||0,axis=vertical?"height":"width";own(c,childSlot,"flex-grow",f>0?String(f):"0");own(c,childSlot,"flex-shrink",f>0?"1":"0");own(c,childSlot,"flex-basis",f>0?"0px":"auto");if(f>0){own(c,childSlot,vertical?"min-height":"min-width","0");if(c._enyoAutoFlexExtent&&c._enyoAutoFlexExtent[axis]&&c.domStyles[axis]==="0px")own(c,childSlot,axis,"auto");}});
 };
 enyo.LunaFlex={apply:function(container,mode){if(!["original","modern","legacy-percent"].includes(mode))throw Error("Unknown flex mode");container.lunaFlexMode=mode;container.flow();function sync(c){if(c.hasNode())c.domStylesChanged();(c.children||[]).forEach(sync);}sync(container);container.resized();}};
 var pane=enyo.SlidingPane.prototype,render=pane.rendered,destroy=pane.destroy,teardown=pane.teardownRender,play=pane.playAnimation;
 pane.rendered=function(){render.apply(this,arguments);var self=this,n=this.hasNode();if(this._lunaSlidingObserver)this._lunaSlidingObserver.disconnect();if(n&&window.ResizeObserver){var last=n.clientWidth;this._lunaSlidingObserver=new ResizeObserver(function(){if(self.destroyed||self.dragging||!n.isConnected)return;var w=n.clientWidth;if(w&&w!==last){last=w;self.resize();}});this._lunaSlidingObserver.observe(n);}};
 function cleanup(p){if(p._lunaSlidingObserver)p._lunaSlidingObserver.disconnect();p._lunaSlidingObserver=null;enyo.job.stop(p.id+":resize");}
 pane.teardownRender=function(){cleanup(this);return teardown.apply(this,arguments);};pane.destroy=function(){cleanup(this);return destroy.apply(this,arguments);};
 pane.playAnimation=function(view){var animator=this.getAnimator();var over=view.overSliding;if(animator.isAnimating())animator.stop();view.overSliding=over;var d=Math.abs(view.calcSlide()-view.slidePosition),duration=over?250:Math.min(300,Math.max(100,100+d*.55));animator.setDuration(M.reduced()?0:duration*M.timeScale());return play.apply(this,arguments);};
 var v=enyo.SlidingView.prototype,begin=v.beginDrag,drag=v.drag;
 v.beginDrag=function(e,dx){begin.apply(this,arguments);if(this.overSliding&&!this.dismissible&&this.slidePosition>this.dragMax){var n=this.pane.hasNode(),width=n?n.clientWidth:400;this.dragStart=this.dragMax+M.elasticInverse(this.slidePosition-this.dragMax,width,150)-dx;}};
 v.drag=function(e){if(this.overSliding&&!this.dismissible&&Number.isFinite(this.dragMax)){var raw=e.dx+this.dragStart;if(raw>=this.dragMax){var n=this.pane.hasNode(),width=n?n.clientWidth:400;this.shouldDragSelect=false;this.lastDragDx=e.dx;this._drag(this.dragMax+M.elastic(raw-this.dragMax,width,150));return;}}return drag.apply(this,arguments);};
 // Original scrim remains independent of modal content; hide pointer target
 // immediately only after its stack is empty, while the visual fade runs.
 var scrim=enyo.Scrim.prototype,show=scrim.showAtZIndex,hide=scrim.hideAtZIndex;
 scrim.showAtZIndex=function(){var r=show.apply(this,arguments),n=this.hasNode();if(n)n.style.pointerEvents="auto";return r;};
 scrim.hideAtZIndex=function(){var r=hide.apply(this,arguments),n=this.hasNode();if(n&&!this.zStack.length)n.style.pointerEvents="none";return r;};
 // Adaptive original popup selectors still use PopupList and its virtual repeater.
 var selector=enyo.ListSelector.prototype,open=selector.openPopup;
 selector.openPopup=function(){var result=open.apply(this,arguments),n=this.popup&&this.popup.hasNode();if(n){n.classList.add("luna-native-selector-popup");n.dataset.presentation=innerWidth<600?"sheet":document.documentElement.dataset.bruLayout==="tv"?"tv":"context";}return result;};
})();
