//* @protected
enyo.kind({
	name: "enyo.Animation",
	duration: 350,
	start: 0,
	end: 100,
	repeat: 0,
	alwaysAnimate: false,
	easingFunc: enyo.easing.linear,
	constructed: function(inProps) {
		enyo.mixin(this, inProps);
		this._stepFunction = enyo.bind(this, "stepFunction");
		this._animate = enyo.bind(this, "animate");
	},
	play: function() {
		// A newer re-entrant play() from onStop takes precedence over this call.
		if(this.animating){this.stop();if(this.animating)return this;}
		this.easingFunc=this.easingFunc||enyo.easing.linear;
		this.repeated=0;
		this.value=this.start;
		var run=this._runId=(this._runId||0)+1;
		this.t0=this.t1=Date.now();
		this.animating=true;
		enyo.call(this,"onBegin",[this.start,this.end]);
		if(this.animating&&this._runId===run)this.animate();
		return this;
	},
	requestFrame: function() {
		var self=this, run=this._runId;
		var callback=function(){if(self.animating&&self._runId===run){self._frame=null;self.animate();}};
		this._frame=enyo.requestAnimationFrame(callback,this.alwaysAnimate?null:this.node);
	},
	cancelFrame: function() {
		var frame=this._frame; this._frame=null; this.animating=false; this._runId=(this._runId||0)+1;
		if(frame!=null)enyo.cancelRequestAnimationFrame(frame);
	},
	stepFunction: function(inValue) {
		return this.easingFunc(inValue, this);
	},
	stop: function() {
		if (this.animating) {
			this.cancelFrame();
			enyo.call(this, "onStop", [this.value, this.start, this.end]);
			return this;
		}
	},
	animate: function() {
		if(!this.animating)return;
		var run=this._runId,n=Date.now();
		this.dt=n-this.t1;this.t1=n;
		var needsEnd=this.shouldEnd();
		if(needsEnd&&this.duration>0&&this.shouldLoop()){this.loop();needsEnd=false;}
		var p=needsEnd?1:enyo.easedLerp(this.t0,this.duration,this._stepFunction);
		this.value=needsEnd?this.end:this.start+p*(this.end-this.start);
		enyo.call(this,"onAnimate",[this.value,p]);
		// onAnimate may stop, destroy or restart this animation.
		if(!this.animating||this._runId!==run)return;
		if(needsEnd){
			var end=this.end;
			this.stop();
			if(this._runId===run+1)enyo.call(this,"onEnd",[end]);
		}else this.requestFrame();
	},
	shouldEnd: function() {
		return (this.t1 - this.t0 >= this.duration);
	},
	shouldLoop: function() {
		return (this.repeat < 0) || (this.repeated < this.repeat);
	},
	loop: function() {
		this.t0 = this.t1 = Date.now();
		this.repeated++;
	}
});

//* @public
// This component just runs one animation at a time and exists
// mainly for the ease of setting events.
enyo.kind({
	name: "enyo.Animator",
	kind: enyo.Component,
	published: {
		duration: 350,
		repeat: 0,
		easingFunc: enyo.easing.cubicOut,
		//* Always play the animation, even when node is hidden.
		alwaysAnimate: false
	},
	events: {
		onBegin: "",
		onAnimate: "",
		onStop: "",
		onEnd: ""
	},
	//* @protected
	destroy: function() {
		this._destroying=true;this.stop();
		this.inherited(arguments);
	},
	//* @public
	//* Run animation function, interating from `inStart` to `inEnd` over the animation duration
	play: function(inStart, inEnd) {
		if(this.destroyed||this._destroying)return;
		this.stop();
		// onStop may call play() itself: the latest request wins.
		if(this._animation)return this._animation;
		this._animation = new enyo.Animation({
			duration: this.duration,
			repeat: this.repeat,
			easingFunc: this.easingFunc,
			start: inStart,
			end: inEnd,
			node: this.node,
			alwaysAnimate: this.alwaysAnimate,
			onBegin: enyo.bind(this, "doBegin"),
			onAnimate: enyo.bind(this, "doAnimate"),
			onStop: enyo.bind(this, "doStop"),
			onEnd: enyo.bind(this, "doEnd")
		});
		var animation=this._animation;
		animation.play();return animation;
	},
	//* Stop the animation
	stop: function() {
		if (this._animation) {
			var animation=this._animation;
			this._animation=null;
			animation.stop();
		}
	},
	/** Set the animation to animate over `inNode`
	`InNode` must be visible for the animation to run
	*/
	setNode: function(inNode) {
		this.node = inNode;
		if (this._animation) {
			this._animation.node = inNode;
		}
	},
	//* Return true if the animation is currently playing
	isAnimating: function() {
		return this._animation && this._animation.animating;
	}
});
