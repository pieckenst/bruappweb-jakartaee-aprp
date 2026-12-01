/**
A virtual base class for anything with a range and position
within that range, like a <a href="#enyo.ProgressBar">ProgressBar</a> or
<a href="#enyo.Slider">Slider</a>.

To set the progress, do this:

	madeProgress: function(inValue) {
		this.$.progress.setPosition(inValue);
	}

The default range is 0-100, but it can be customized like so:

	{kind: "Progress", minimum: 50, maximum: 220, position: 70}

This will make a progress with a range of 50-220 and an initial position of 70.
*/
enyo.kind({
	name: "enyo.Progress",
	kind: enyo.Control,
	published: {
		/** The maximum value of the range. */
		maximum: 100,
		/** The minimum value of the range. */
		minimum: 0,
		/** The current progress. */
		position: 0,
		/** The position will be rounded to a multiple of this property. */
		snap: 1
	},
	lastPosition: -1,
	statified: {
		lastPosition: 0
	},
	//* @protected
	create: function() {
		this.inherited(arguments);
		this.lastPosition=NaN;
		this.positionChanged();
	},
	positionChanged: function(inOldPosition) {
		this.position = this.calcNormalizedPosition(this.position);
		if (this.lastPosition != this.position) {
			this.applyPosition();
			this.lastPosition = this.position;
		}
	},
	applyPosition: function() {
	},
	minimumChanged:function(){this.refreshRange();},
	maximumChanged:function(){this.refreshRange();},
	snapChanged:function(){this.refreshRange();},
	refreshRange:function(){
		if(this.$ && this.$.animator)this.$.animator.stop();
		this._displayPercent=null;this.lastPosition=NaN;this.positionChanged();
	},
	calcNormalizedPosition: function(inPosition) {
		var min=Number(this.minimum),max=Number(this.maximum),step=Number(this.snap),p=Number(inPosition);
		if(!isFinite(min))min=0;if(!isFinite(max)||max<min)max=min;
		if(!isFinite(p))p=min;
		p=Math.max(min,Math.min(max,p));
		if(p!==min&&p!==max&&isFinite(step)&&step>0)p=Math.round(p/step)*step;
		return Math.max(min,Math.min(max,p));
	},
	calcRange: function() {
		var range=Number(this.maximum)-Number(this.minimum);
		return isFinite(range)&&range>0?range:0;
	},
	calcPercent: function(inPosition) {
		var range=this.calcRange(),p=range?100*(Number(inPosition)-Number(this.minimum))/range:0;
		return isFinite(p)?Math.max(0,Math.min(100,p)):0;
	},
	calcPositionByPercent: function(inPercent) {
		var p=Number(inPercent);if(!isFinite(p))p=0;
		return Math.max(0,Math.min(100,p))/100*this.calcRange()+(Number(this.minimum)||0);
	}
});
