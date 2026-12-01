enyo.kind({
	name: "enyo.RotatingImage",
	kind: enyo.Control,
	className: "enyo-rotating-image",
	published: {
		//* Background image to rotate. Set to a falsy value to use a background-image supplied by a stylesheet.
		imageSrc: "",
		running:true
	},
	stop: function() {
		this.setRunning(false);
	},
	start: function() {
		this.setRunning(true);
	},
	runningChanged:function(){this.addRemoveClass("enyo-rotating-image",this.running&&this.showing);},
	showingChanged:function(){this.inherited(arguments);this.runningChanged();},
	//* @protected
	imageSrcChanged: function() {
		if (this.imageSrc) {
			this.applyStyle("background-image", "url(" + this.imageSrc + ")");
		} else {
			this.applyStyle("background-image", null);
		}
	},
	create: function() {
		this.inherited(arguments);
		this.imageSrcChanged();this.runningChanged();
	}
});
