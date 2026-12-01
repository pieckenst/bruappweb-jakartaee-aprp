/**
A progress bar that looks like a list item.

	{kind: "ProgressButton"}

See <a href="#enyo.Progress">Progress</a> for usage examples.
*/
enyo.kind({
	name: "enyo.ProgressButton",
	kind: enyo.ProgressBar,
	className: "enyo-progress-button",
	events: {
		onCancel: "" //* Sent when cancel button is clicked.
	},
	published: {
		cancelable: true
	},
	chrome: [
		{name: "animator", kind: enyo.Animator, onBegin: "beginAnimation", onAnimate: "stepAnimation", onEnd: "endAnimation", onStop: "stopAnimation"},
		{name: "bar", className: "enyo-progress-button-inner"},
		{className: "enyo-fit", kind: "HFlexBox", components: [
			{name: "client", flex:1, align:"center", layoutKind:"HFlexLayout", className: "enyo-progress-button-client"},
			{name:"cancelButton",kind:"enyo.MotionButton",className:"enyo-progress-button-cancel",domAttributes:{type:"button","aria-label":enyo._$L("Cancel")},requiresDomMousedown:true,onclick:"doCancel",style:"border:0;padding:0;cursor:pointer;"}
		]}
	],
	//* @protected
	create: function() {
		this.inherited(arguments);
		this.cancelableChanged();
	},
	cancelableChanged: function() {
		this.$.cancelButton.setShowing(this.cancelable);
	}
});
