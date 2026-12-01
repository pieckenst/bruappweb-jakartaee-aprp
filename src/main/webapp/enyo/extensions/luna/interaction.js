/* Shared interaction policy: no dependency on BRU or on a particular theme. */
(function(root){
    "use strict";
    var M=root.enyo.LunaMotion,doc=root.document,html=doc.documentElement;
    var palettes={
        blue:["#7bb5ec","#316da9","#245eaa","#9ac8ff"],
        green:["#a5cf74","#477c31","#356326","#b6e399"],
        amber:["#efbb7f","#a95b25","#914415","#ffcc99"],
        red:["#ef9b91","#ac4140","#922b2b","#ffb5ad"]
    },defaults={accent:"blue",density:"normal",surface:"graphite",motion:"normal",rendering:"enhanced",scale:"100",texture:"plain"};
    var values={accent:Object.keys(palettes),density:["compact","normal","touch","tv"],surface:["graphite","glass"],motion:["normal","slow","off"],rendering:["original","enhanced","vector"],scale:["85","100","115","130"],texture:["plain","pinstripe"]};
    var settings={};
    function read(k){try{return root.localStorage.getItem("luna."+k);}catch(_){}}
    function apply(k,v,persist){
        if(!values[k]||!values[k].includes(v))return false;
        settings[k]=v;html.dataset["luna"+k.charAt(0).toUpperCase()+k.slice(1)]=v;
        if(k==="accent"){var p=palettes[v];["top","bottom","ink","focus"].forEach(function(n,i){html.style.setProperty("--luna-accent-"+n,p[i]);});}
        if(k==="scale")html.style.setProperty("--luna-ui-scale",Number(v)/100);
        if(persist)try{root.localStorage.setItem("luna."+k,v);}catch(_){}
        return true;
    }
    Object.keys(defaults).forEach(function(k){apply(k,read(k)||defaults[k],false)||apply(k,defaults[k],false);});
    html.classList.add("luna-enhanced");
    var T=root.enyo.LunaTheme={get:function(k){return settings[k];},set:function(k,v){if(!apply(k,v,true))return false;doc.dispatchEvent(new CustomEvent("luna-themechange",{detail:{key:k,value:v}}));return true;},choices:values};
    root.addEventListener("storage",function(e){if(e.key&&e.key.startsWith("luna.")){var k=e.key.slice(5),v=e.newValue||defaults[k];if(values[k]&&apply(k,v,false))doc.dispatchEvent(new CustomEvent("luna-themechange",{detail:{key:k,value:v}}));}});
    var reduced=M.reduced,animate=M.animate,timeline=M.timeline;
    M.reduced=function(){return reduced()||T.get("motion")==="off";};
    M.timeScale=function(){return T.get("motion")==="slow"?2.5:1;};
    var runningAnimations=new Set(),runningTimelines=new Set();
    M.animate=function(n,frames,options){options=Object.assign({},options);["duration","delay"].forEach(function(k){if(typeof options[k]==="number")options[k]*=M.timeScale();});var a=animate(n,frames,options);if(a){runningAnimations.add(a);function clean(){runningAnimations.delete(a);}a.addEventListener("finish",clean,{once:true});a.addEventListener("cancel",clean,{once:true});}return a;};
    M.timeline=function(update,complete){var destination=0,live=false,t=timeline(update,function(){live=false;runningTimelines.delete(t);if(complete)complete();}),play=t.play,cancel=t.cancel;
        t.cancel=function(){live=false;runningTimelines.delete(t);cancel();};t.play=function(a,b,d,e){destination=b;live=true;runningTimelines.add(t);return play(a,b,d*M.timeScale(),e);};
        t.finish=function(){if(live)play(destination,destination,0);};return t;};
    function finishMotion(){if(!M.reduced())return;Array.from(runningAnimations).forEach(function(a){try{a.finish();}catch(_){a.cancel();}});Array.from(runningTimelines).forEach(function(t){t.finish();});}
    doc.addEventListener("luna-themechange",function(e){if(e.detail.key==="motion")finishMotion();});var motionMedia=root.matchMedia("(prefers-reduced-motion: reduce)");if(motionMedia.addEventListener)motionMedia.addEventListener("change",finishMotion);
    M.mod=function(n,count){return ((n%count)+count)%count;};
    M.velocity=function(samples){if(samples.length<2)return 0;var last=samples[samples.length-1],s=samples.filter(function(v){return last.t-v.t<=120;});if(s.length<2)return 0;
        var mt=s.reduce(function(a,b){return a+b.t;},0)/s.length,mp=s.reduce(function(a,b){return a+b.p;},0)/s.length,num=0,den=0;s.forEach(function(v){num+=(v.t-mt)*(v.p-mp);den+=(v.t-mt)*(v.t-mt);});return den?num/den:0;};
    M.wheelPlan=function(position,velocity,count,cyclic){velocity=M.clamp(velocity,-.035,.035);var coast=Math.abs(velocity)>=.0015,raw=position+(coast?velocity*240:0),target=Math.round(raw);if(!cyclic)target=M.clamp(target,0,Math.max(0,count-1));return {target:target,duration:coast?M.clamp(250+Math.abs(velocity)*24000,250,1100):200};};
    M.swipeTravel=function(distance){var d=M.clamp(Math.abs(distance),0,360);return Math.sign(distance)*(d<=65?d:65+(d-65)/5);};
    M.swipeInverse=function(offset){var d=Math.abs(offset);return Math.sign(offset)*Math.min(360,d<=65?d:65+(d-65)*5);};
    /* Every pointer has its own pending, pressed and released state. The minimum
       pulse belongs to a node, not to the most recently active global pointer. */
    var sessions=new Map(),nodes=new Map();
    function prune(n,s){clearTimeout(s.timer);var now=performance.now(),next=Infinity;s.pulses.forEach(function(until,session){if(until<=now)s.pulses.delete(session);else next=Math.min(next,until);});var pressed=s.ids.size>0||s.pulses.size>0;n.classList.toggle("luna-pressed",pressed);if(!pressed){nodes.delete(n);return;}if(Number.isFinite(next))s.timer=setTimeout(function(){prune(n,s);},Math.max(1,next-now+1));}
    function activate(s){if(s.active||!s.node.isConnected)return;s.active=true;var n=s.node,a=nodes.get(n);if(!a){a={ids:new Set(),pulses:new Map(),timer:null};nodes.set(n,a);}a.ids.add(s.id);a.pulses.set(s,performance.now()+64);prune(n,a);}
    function end(id,click){var s=sessions.get(id);if(!s)return;sessions.delete(id);clearTimeout(s.timer);if(click&&!s.active)activate(s);if(s.active){var a=nodes.get(s.node);if(a){a.ids.delete(id);if(!click)a.pulses.delete(s);prune(s.node,a);}}}
    var selector="button,input[type=button],input[type=submit],summary,.enyo-custom-button,.enyo-toggle-button,.enyo-checkbox,.enyo-radiobutton,.enyo-tool-button,.enyo-toolbutton,.enyo-picker-button,.enyo-listselector,.enyo-menuitem,.enyo-item,[role=button],.bru-nav-item,.bru-launch,[data-luna-press]";
    doc.addEventListener("pointerdown",function(e){end(e.pointerId,false);if(e.button!==0||!(e.target instanceof Element))return;var n=e.target.closest(selector);if(!n||n.closest(":disabled,[aria-disabled=true],[inert],.enyo-button-disabled"))return;var s={id:e.pointerId,node:n,x:e.clientX,y:e.clientY,active:false,timer:null};sessions.set(s.id,s);if(n.matches(".enyo-item,.enyo-menuitem,[data-luna-press=deferred]"))s.timer=setTimeout(function(){if(sessions.get(s.id)===s)activate(s);},100);else activate(s);},{passive:true,capture:true});
    root.addEventListener("pointermove",function(e){var s=sessions.get(e.pointerId);if(s&&Math.max(Math.abs(e.clientX-s.x),Math.abs(e.clientY-s.y))>8)end(e.pointerId,false);},{passive:true,capture:true});
    root.addEventListener("pointerup",function(e){end(e.pointerId,true);},{passive:true,capture:true});
    ["pointercancel","lostpointercapture"].forEach(function(type){root.addEventListener(type,function(e){end(e.pointerId,false);},{passive:true,capture:true});});
    function reset(){Array.from(sessions.keys()).forEach(function(id){end(id,false);});nodes.forEach(function(s,n){clearTimeout(s.timer);n.classList.remove("luna-pressed");});nodes.clear();}
    root.addEventListener("blur",reset);root.addEventListener("pagehide",reset);
})(window);
