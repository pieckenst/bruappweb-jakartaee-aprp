/* Luna interaction primitives for Enyo 1, independent of application markup. */
(function (root) {
    "use strict";
    var media = typeof root.matchMedia === "function" ? root.matchMedia("(prefers-reduced-motion: reduce)") : {matches:false};
    var clamp = function(n,lo,hi) { return Math.min(hi,Math.max(lo,n)); };
    var finite = function(n,fallback) { return Number.isFinite(n) ? n : fallback; };
    var active = new WeakMap();
    var M = {
        easing:{standard:"cubic-bezier(.133,0,.3,1)", return:"cubic-bezier(.22,.75,.22,1)", mechanical:"cubic-bezier(.18,.85,.25,1.12)"},
        durations:{press:64,release:100,command:200,stagger:60,disclosure:300,rebound:250},
        reduced:function(){return media.matches;},
        clamp:clamp,
        resistance:function(distance,limit){limit=Math.max(1,finite(limit,1));distance=finite(distance,0);return Math.sign(distance)*limit*(-Math.expm1(-Math.abs(distance)/limit));},
        inverseResistance:function(offset,limit){limit=Math.max(1,finite(limit,1));offset=finite(offset,0);return Math.sign(offset)*-limit*Math.log1p(-Math.min(1-1e-9,Math.abs(offset)/limit));},
        distanceDuration:function(from,to,maximum){return Math.min(Math.max(0,finite(maximum,200)),3*Math.abs(finite(to,0)-finite(from,0)));},
        // Critically damped normalized step; elapsed time rather than frame count.
        spring:function(ms,frequency){var t=Math.max(0,finite(ms,0))/1000*Math.max(1,finite(frequency,18));return 1-(1+t)*Math.exp(-t);},
        frame:function(progress,count){count=Math.max(1,Math.floor(finite(count,1)));var x=clamp(finite(progress,0),0,1)*(count-1);return {first:Math.floor(x),second:Math.min(count-1,Math.ceil(x)),mix:x-Math.floor(x)};},
        cancel:function(node){var a=active.get(node);if(a){active.delete(node);a.cancel();}},
        animate:function(node,frames,options){
            if(!node)return null;
            M.cancel(node);
            if(M.reduced()||!node.animate)return null;
            var a;try{a=node.animate(frames,options);}catch(_){return null;}
            active.set(node,a);
            function clear(){if(active.get(node)===a)active.delete(node);}
            // A forwards/both fill still affects computed style after finish.
            // Keep its handle until the owner clears it or starts a new animation.
            var retained=options&&(options.fill==="both"||options.fill==="forwards");
            a.addEventListener("finish",function(){if(!retained)clear();},{once:true});a.addEventListener("cancel",clear,{once:true});
            return a;
        },
        stagger:function(nodes,frames,options){return Array.from(nodes).map(function(node,i){
            return M.animate(node,frames,Object.assign({duration:M.durations.command,easing:M.easing.standard,delay:Math.min(i,8)*M.durations.stagger,fill:"backwards"},options||{}));
        });},
        // Each run owns its RAF. Cancel never invokes completion; re-entrant updates are safe.
        timeline:function(update,complete){
            var generation=0,raf=null;
            function stop(){generation++;if(raf!==null){root.cancelAnimationFrame(raf);raf=null;}}
            return {cancel:stop,play:function(from,to,duration,ease){
                stop();var token=generation,start=null;
                duration=Math.max(0,finite(duration,0));ease=ease||function(x){return x;};
                if(!duration||M.reduced()){update(to);if(token===generation&&complete)complete();return;}
                function tick(now){raf=null;if(token!==generation)return;if(start===null)start=now;
                    var p=clamp((now-start)/duration,0,1);update(p===1?to:from+(to-from)*ease(p));
                    if(token!==generation)return;if(p<1)raf=root.requestAnimationFrame(tick);else if(complete)complete();}
                raf=root.requestAnimationFrame(tick);
            }};
        },
        // Decide direction only after threshold; vertical movement belongs to scrolling.
        gestureAxis:function(dx,dy,threshold){threshold=Math.max(0,finite(threshold,8));return Math.max(Math.abs(dx),Math.abs(dy))<threshold?null:Math.abs(dx)>Math.abs(dy)?"x":"y";}
    };
    if(typeof module!=="undefined"&&module.exports)module.exports=M;
    if(root.enyo)root.enyo.LunaMotion=M;
})(typeof window!=="undefined"?window:globalThis);
