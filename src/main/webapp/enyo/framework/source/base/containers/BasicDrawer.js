/**
A basic drawer control that animates vertically to open and close.
The drawer may be opened by calling setOpen(true) or just open; it 
may be closed by calling setOpen(false) or just close. For example,

	{kind: "Drawer", components: [
		{content: "Now you see me now you don't"},
		{kind: "Button", caption: "Close drawer", onclick: "closeDrawer"}
	]}

Then, to close the drawer:

	closeDrawer: function(inSender) {
		this.$.drawer.close();
	}

*/
enyo.kind({
	name: "enyo.BasicDrawer",
	kind: enyo.Control,
	published: {
		/**
		Specifies whether the drawer should be open.
		*/
		open: true,
		/**
		Controls whether or not the value of the open property may be changed.
		*/
		canChangeOpen: true,
		/**
		Set to false to avoid animations when the open state of a drawer changes.
		*/
		animate: true
	},
	events: {
		/**
		Event that fires when a drawer opens or closes.
		*/
		onOpenChanged: "",
		/**
		Event that fires when a drawer animation completes.
		*/
		onOpenAnimationComplete: ""
	},
	//* @protected
	chrome: [
		{name: "client"}
	],
	className: "enyo-drawer",
	create: function(inProps) {
		this.inherited(arguments);
		this.openChanged();
	},
	layoutKindChanged: function() {
		this.$.client.setLayoutKind(this.layoutKind);
	},
	openChanged: function(inOldValue) {
		if (!this.canChangeOpen) {
			this.open = inOldValue;
			return;
		}
		if (this.hasNode()) {
			this.node.style.display = "";
		} else {
			this.applyStyle("display", "");
		}
		// animate opening!
		if (this.animate && this.hasNode()) {
			this.playAnimation();
		} else {
			this.cancelNodeMotion();
			this.applyStyle("height", this.open ? "auto" : "0px");
			this.applyStyle("display", this.open ? null : "none");
		}
		if (inOldValue !== undefined && this.open !== inOldValue) {
			this.doOpenChanged();
		}
	},
	// NOTE: when animating closed, we ask dom for current content height
	getOpenHeight: function() {
		var n=this.$.client.hasNode();return n?n.offsetHeight:0;
	},
	playAnimation: function() {
		var node=this.hasNode();if(!node)return;
		// Read the actual animated height before canceling a previous transition.
		var from=node.getBoundingClientRect().height,open=this.open,to=open?this.getOpenHeight():0,self=this;
		this.cancelNodeMotion();
		// Persistent styles describe the destination, while this DOM node animates.
		// If rendering interrupts the transition, the replacement node is already correct.
		node.style.height=from+"px";node.style.display="";
		this.domStyles.height=open?"auto":"0px";
		this.domStyles.display=open?null:"none";
		var animation=this.animateNode([{height:from+"px"},{height:to+"px"}],
			{duration:open?260:190,easing:"cubic-bezier(.22,.75,.22,1)",fill:"both"});
		var finish=function(){
			if(self.destroyed||self.hasNode()!==node||self.open!==open)return;
			self.applyStyle("height",open?"auto":"0px");
			self.applyStyle("display",open?null:"none");
			self.cancelNodeMotion();
			self.doOpenAnimationComplete();
		};
		if(animation)animation.addEventListener("finish",finish,{once:true});else finish();
	},
	toggleOpen: function() {
		this.setOpen(!this.open);
	}
});

