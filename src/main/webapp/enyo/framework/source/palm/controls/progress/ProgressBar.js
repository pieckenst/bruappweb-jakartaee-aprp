/**
A control that shows the current progress of a process in a horizontal bar. By default, it animates progress changes.

	{kind: "ProgressBar"}
	{kind: "ProgressBar", animationPosition: false}

See <a href="#enyo.Progress">Progress</a> for usage examples.
*/
enyo.kind({
	name: "enyo.ProgressBar",
	kind: enyo.Progress,
	className: "enyo-progress-bar",
	domAttributes:{role:"progressbar"},
	published: {
		/** Controls whether progress changes are animated. */
		animatePosition: true
	},
	events: {
		onBeginAnimation: "",
		onEndAnimation: ""
	},
	//* @protected
	chrome: [
		{name: "animator", kind: enyo.Animator, onBegin: "beginAnimation", onAnimate: "stepAnimation", onEnd: "endAnimation", onStop: "stopAnimation"},
		{name: "bar", className: "enyo-progress-bar-inner"},
		{name: "client"}
	],
	create: function() {
		this.inherited(arguments);
		this.contentChanged();
	},
	contentChanged: function() {
		this.$.client.setContent(this.content);
	},
	layoutKindChanged: function() {
		this.$.client.align = this.align;
		this.$.client.pack = this.pack;
		this.$.client.setLayoutKind(this.layoutKind);
	},
	//* @public
	/**
	Set position immediately to the given position, bypassing animation.
	*/
	setPositionImmediate: function(inPosition) {
		var ap = this.animatePosition;
		this.animatePosition = false;
		try{this.setPosition(inPosition);}finally{this.animatePosition=ap;}
	},
	//* @protected
	setPosition: function(inPosition) {
		// Preserve the currently displayed position across rapid updates.
		var current=this._displayPercent;
		this.$.animator.stop();
		this._displayPercent=current;
		var l=this.position;
		this.position=inPosition;
		this.positionChanged(l);
		if(l===this.position&&!this.$.animator.isAnimating()){
			this._displayPercent=this.calcPercent(this.position);this.renderPosition(this._displayPercent);
		}
	},
	applyPosition: function() {
		var p = this.calcPercent(this.position);
		var reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		if(typeof this._displayPercent==="number"&&this.animatePosition&&!reduced&&this.canAnimate()&&this._displayPercent!==p){
			this.$.animator.play(this._displayPercent,p);
		}else{
			this._displayPercent=p;this.renderPosition(p);
		}
	},
	positionChanged:function(inOld){
		this.inherited(arguments);
		this.setAttribute("aria-valuemin",String(this.minimum));
		this.setAttribute("aria-valuemax",String(Math.max(Number(this.minimum),Number(this.maximum))));
		this.setAttribute("aria-valuenow",String(this.position));
	},
	renderPosition: function(inPercent) {
		this.$.bar.applyStyle("visibility", inPercent <= 0 ? "hidden" : "visible");
		this.$.bar.applyStyle("width",  inPercent + "%");
	},
	renderPositionDirect: function(inDomStyle, inPercent) {
		inDomStyle.visibility = inPercent <= 0 ? "hidden" : "visible";
		inDomStyle.width = inPercent + "%";
	},
	canAnimate: function() {
		return this.$.bar.hasNode();
	},
	beginAnimation: function(inSender, inStart, inEnd) {
		this.$.bar.domStyles.visibility = inEnd <= 0 ? "hidden" : "visible";
		this.$.bar.domStyles.width = inEnd + "%";
		if (this.$.bar.hasNode()) {
			inSender.setNode(this.$.bar.node);
			inSender.style = this.$.bar.node.style;
			this.doBeginAnimation();
		}
	},
	stepAnimation: function(inSender, inValue) {
		this._displayPercent=inValue;
		if(inSender.style)this.renderPositionDirect(inSender.style,inValue);
	},
	endAnimation: function(inSender, inValue) {
		this.completeAnimation(inSender, inValue);
	},
	stopAnimation: function(inSender, inValue, inStart, inEnd) {
		inSender.setNode(null);
		this.completeAnimation(inSender, inEnd);
	},
	completeAnimation: function(inSender, inValue) {
		this._displayPercent=inValue;
		if(inSender.style)this.renderPositionDirect(inSender.style,inValue);
		if(!this.destroyed)this.doEndAnimation();
	},
	forceBeginAnimation: function(inStart, inEnd) {
		this.beginAnimation(this.$.animator, inStart, inEnd);
	},
	forceStepAnimation: function(inValue) {
		this.stepAnimation(this.$.animator, inValue);
	},
	forceCompleteAnimation: function(inValue) {
		this.completeAnimation(this.$.animator, inValue);
	}
});
