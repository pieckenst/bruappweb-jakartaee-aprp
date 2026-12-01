/* Nonlinear boundary resistance and re-grabbable return on the existing ScrollStrategy. */
(function(){
    var M=enyo.LunaMotion,proto=enyo.ScrollStrategy.prototype;
    var ln100=Math.log(100);
    M.elastic=function(distance,extent,limit){extent=Math.max(1,extent);limit=Math.max(1,limit);var d=Math.abs(distance)*.5;return Math.sign(distance)*Math.min(d,limit*(-Math.expm1(-ln100*d/extent)));};
    M.elasticInverse=function(offset,extent,limit){extent=Math.max(1,extent);limit=Math.max(1,limit);var v=Math.min(limit*(1-1e-9),Math.abs(offset));return Math.sign(offset)*Math.max(2*v,-2*extent*Math.log1p(-v/limit)/ln100);};
    function enabled(s){return s.lunaElastic!==false&&!(s.owner instanceof enyo.SnapScroller)&&!(s.owner instanceof enyo.VirtualScroller);}
    function extent(s,axis){var owner=s.owner,n=owner&&owner.hasNode&&owner.hasNode();return Math.max(1,n?(axis==="y"?n.clientHeight:n.clientWidth):600);}
    function boundary(s,axis,value,inverse){var a=axis==="y"?s.topBoundary:s.leftBoundary,b=axis==="y"?s.bottomBoundary:s.rightBoundary,h=extent(s,axis),f=inverse?M.elasticInverse:M.elastic;
        if(value>a)return a+f(value-a,h,250);if(value<b)return b+f(value-b,h,150);return value;}
    function clamp(s,axis,p){return axis==="y"?M.clamp(p,s.bottomBoundary,s.topBoundary):M.clamp(p,s.rightBoundary,s.leftBoundary);}
    var startDrag=proto.startDrag,drag=proto.drag,drop=proto.dragDrop,stop=proto.stop,flick=proto.flick;
    proto.startDrag=function(e){if(!enabled(this))return startDrag.apply(this,arguments);this.stop(true);startDrag.apply(this,arguments);this.py=boundary(this,"y",this.y,true);this.px=boundary(this,"x",this.x,true);this.y0=this.y;this.x0=this.x;};
    proto.drag=function(e){if(!enabled(this))return drag.apply(this,arguments);if(!this.dragging)return;
        this.uy=this.vertical?boundary(this,"y",this.py+e.pageY-this.my,false):this.y;
        this.ux=this.horizontal?boundary(this,"x",this.px+e.pageX-this.mx,false):this.x;
        this.start();return true;};
    proto.stop=function(){if(this._lunaRebound){this._lunaRebound.cancel();this._lunaRebound=null;}return stop.apply(this,arguments);};
    proto.dragDrop=function(e){if(!enabled(this)||!this.dragging)return drop.apply(this,arguments);
        var x=this.ux,y=this.uy,toX=clamp(this,"x",x),toY=clamp(this,"y",y);if(x===toX&&y===toY)return drop.apply(this,arguments);
        var self=this,was=this._scrollActive;this.stop();this.dragging=false;this.x=this.x0=x;this.y=this.y0=y;this._scrollActive=true;
        if(!was)this.doScrollStart();
        var rebound=this._lunaRebound=M.timeline(function(p){self.x=self.x0=x+(toX-x)*p;self.y=self.y0=y+(toY-y)*p;self.scroll();},function(){if(self._lunaRebound!==rebound||self.destroyed)return;self._lunaRebound=null;self.stop(true);});
        rebound.play(0,1,250,function(p){return 1-Math.pow(1-p,3);});
    };
    proto.flick=function(e){if(this._lunaRebound)return;return flick.apply(this,arguments);};
    var stabilize=enyo.BasicScroller.prototype.stabilize;
    enyo.BasicScroller.prototype.stabilize=function(){if(this.$.scroll._lunaRebound)this.$.scroll.stop();return stabilize.apply(this,arguments);};
    // Carousel keeps its native three-view cache, but chooses a neighbouring
    // visible page by actual displacement and instantaneous velocity.
    var carousel=enyo.BasicCarousel.prototype;
    carousel.dragSnapThreshold=.18;
    carousel.calcSnapScroll=function(){var controls=this.getControls(),index=this.index,start=this.calcPos(index),pos=this.pos;if(!Number.isFinite(start)||!Number.isFinite(pos))return index;
        var size=this._controlSize&&(this.scrollH?this._controlSize.width:this._controlSize.height)||1,s=this.$.scroll,velocity=-(this.scrollH?s.x-s.x0:s.y-s.y0)/Math.max(1,s.frame),delta=pos-start;
        var threshold=Math.max(8,Math.min(size*.5,Number(this.dragSnapWidth)||size*.18));
        if(Math.abs(delta)<threshold&&Math.abs(velocity)<.45)return index;
        var dir=Math.abs(delta)>=threshold?Math.sign(delta):Math.sign(velocity);
        for(var i=index+dir;i>=0&&i<controls.length;i+=dir){if(controls[i].showing&&controls[i].hasNode())return i;}return index;
    };
})();
