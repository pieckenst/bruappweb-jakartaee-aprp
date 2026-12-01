/* Confirmed mutation animation for ordinary table rows. No mutation is inferred. */
(function(){
 var M=enyo.LunaMotion;
 M.collapseConfirmedRows=function(rows){rows=Array.from(rows).filter(function(n){return n.isConnected;});if(M.reduced()){rows.forEach(function(n){n.remove();});return Promise.resolve();}rows=rows.filter(function(n){if(n.getClientRects().length)return true;n.remove();return false;});if(!rows.length)return Promise.resolve();
  return Promise.all(rows.map(function(row){return new Promise(function(resolve){
   var ended=false,timeline=null,wrappers=[],cells=Array.from(row.cells||[]),a=M.animate(row,[{opacity:1,transform:"none"},{opacity:0,transform:"translateX(-100%)"}],{duration:200,easing:M.easing.standard,fill:"both"});row.inert=true;
   function finish(){if(ended)return;ended=true;if(timeline)timeline.cancel();M.cancel(row);if(row.isConnected)row.remove();resolve();}
   function collapse(){if(ended)return;if(!row.isConnected){finish();return;}cells.forEach(function(cell){var cs=getComputedStyle(cell),padTop=parseFloat(cs.paddingTop)||0,padBottom=parseFloat(cs.paddingBottom)||0,h=cell.getBoundingClientRect().height-padTop-padBottom,wrap=document.createElement("div");while(cell.firstChild)wrap.appendChild(cell.firstChild);cell.appendChild(wrap);wrap.style.overflow="hidden";wrap.style.height=Math.max(0,h)+"px";wrappers.push({cell:cell,wrap:wrap,h:Math.max(0,h),top:padTop,bottom:padBottom});});row.style.height="0";
    timeline=M.timeline(function(p){wrappers.forEach(function(w){w.wrap.style.height=w.h*(1-p)+"px";w.cell.style.paddingTop=w.top*(1-p)+"px";w.cell.style.paddingBottom=w.bottom*(1-p)+"px";w.cell.style.borderTopWidth=w.cell.style.borderBottomWidth=0;});},finish);timeline.play(0,1,200,function(p){return 1-Math.pow(1-p,3);});}
   if(a){a.addEventListener("finish",collapse,{once:true});a.addEventListener("cancel",collapse,{once:true});}else collapse();
  });}));
 };
})();
