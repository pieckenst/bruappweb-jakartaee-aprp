/**
A control that presents a range of selection options in the form of a horizontal
slider with a control knob that can be tapped and dragged to the desired
location.

	{kind: "Slider", onChanging: "sliderChanging", onChange: "sliderChange"}

The onChanging event is fired when dragging the control knob. The onChange
event is fired when the position is set, either by finishing a drag or by
tapping the bar.
*/
enyo.kind({
	name: "enyo.Slider",
	kind: enyo.ProgressBar,
	className: "enyo-slider",
	domAttributes:{role:"slider",tabindex:"0","aria-orientation":"horizontal"},
	published: {
		/** Controls whether position may be set by tapping
		an arbitrary position on the bar.  If false, position may only be set by dragging the knob. */
		tapPosition: true,
		disabled:false
	},
	events: {
		onChange: "",
		onChanging: ""
	},
	chrome: [
		{name: "animator", kind: enyo.Animator, onBegin: "beginAnimation", onAnimate: "stepAnimation", onEnd: "endAnimation", onStop: "stopAnimation"},
		// FIXME: this node exists so our entire height can encompass the margin used for centering this div
		{className: "enyo-slider-progress", components: [
			{name: "bar", className: "enyo-slider-inner", components: [
				// NOTE: using a toggle so that mouseout doesn't abort down state
				// manually setting down/up when dragging and on mouseup.
				{name: "button", kind: "CustomButton", caption: " ", toggle: true, allowDrag: true, className: "enyo-slider-button"}
			]}
		]},
		{name: "client"}
	],
	//* @protected
	create:function(){this.inherited(arguments);this.disabledChanged();},
	disabledChanged:function(){
		this.setAttribute("aria-disabled",String(!!this.disabled));
		this.setAttribute("tabindex",this.disabled?"-1":"0");
		this.$.button.setDisabled(this.disabled);
		if(this.disabled){this.handlingDrag=false;this.dragChange=false;this.toggleButtonUp();}
	},
	keydownHandler:function(inSender,e){
		if(this.disabled||e.altKey||e.ctrlKey||e.metaKey)return;
		var step=Number(this.snap)>0?Number(this.snap):this.calcRange()/100||1,p=this.position;
		switch(e.key){
			case "ArrowLeft":case "ArrowDown":p-=step;break;
			case "ArrowRight":case "ArrowUp":p+=step;break;
			case "Home":p=this.minimum;break;
			case "End":p=this.maximum;break;
			case "PageDown":p-=step*10;break;
			case "PageUp":p+=step*10;break;
			default:return;
		}
		e.preventDefault();var old=this.position;this.setPositionImmediate(p);
		if(this.position!==old)this.doChange(this.position);
		return true;
	},
	positionChanged: function(inOldPosition) {
		// disallow position changes not a result of dragging while control is dragging
		if (this.handlingDrag && !this.dragChange) {
			this.position = inOldPosition;
		} else {
			this.inherited(arguments);
		}
	},
	renderPosition: function(inPercent) {
		this.$.button.applyStyle("left",  inPercent + "%");
	},
	renderPositionDirect: function(inDomStyle, inPercent) {
		inDomStyle.left = inPercent + "%";
	},
	canAnimate: function() {
		return this.$.button.hasNode();
	},
	beginAnimation: function(inSender, inStart, inEnd) {
		this.$.button.domStyles.left = inEnd + "%";
		if (this.$.button.hasNode()) {
			inSender.setNode(this.$.button.node);
			inSender.style = this.$.button.node.style;
		}
		this.doBeginAnimation();
	},
	calcWidth: function() {
		var n = this.$.bar.hasNode();
		return n?n.offsetWidth:0;
	},
	calcEventPosition: function(inX) {
		var o = this.$.bar.getOffset();
		var x = inX - o.left;
		var width=this.calcWidth();return width?this.calcPositionByPercent(100*x/width):this.position;
	},
	// drag processing
	dragstartHandler: function(inSender, inEvent) {
		if(this.disabled)return;
		this.handlingDrag = true;
		this._width = this.calcWidth();
		this.$.button.setDown(true);
		return true;
	},
	dragHandler: function(inSender, inEvent) {
		if (this.handlingDrag) {
			var p = this.calcEventPosition(inEvent.pageX);
			this.dragChange = true;
			this.setPositionImmediate(p);
			this.dragChange = false;
			this.doChanging(this.position);
		}
	},
	dragfinishHandler: function(inSender, inEvent) {
		if (this.handlingDrag) {
			this.toggleButtonUp();
			this.doChange(this.position);
			this.handlingDrag = false;
			inEvent.preventClick();
		}
	},
	//
	completeAnimation: function(inSender, inValue) {
		this.inherited(arguments);
		if (this._clicked) {
			this._clicked = false;
			inSender.setNode(null);
			this.doChange(this.position);
		}
	},
	clickHandler: function(inSender, e) {
		if (!this.disabled && this.tapPosition && (e.dispatchTarget != this.$.button)) {
			this.$.animator.stop();
			var p = this.calcEventPosition(e.pageX);
			this._clicked = true;
			this.setPosition(p);
			if(this._clicked&&!this.$.animator.isAnimating()){
				this._clicked=false;
				this.doChange(this.position);
			}
		}
	},
	mouseupHandler: function() {
		this.toggleButtonUp();
	},
	toggleButtonUp: function() {
		this.$.button.setDown(false);
	}
});
