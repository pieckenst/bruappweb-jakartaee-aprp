/**
A group of <a href="#enyo.RadioButton">RadioButton</a> objects
laid out horizontally. Within the same radio group, tapping on one radio button
will release any previously tapped radio button. The onChange event is fired
when the selected radio button is changed.

	{kind: "RadioGroup", onChange: "radioButtonSelected", components: [
		{caption: "foo"},
		{caption: "bar"},
		{caption: "baz"}
	]}

To get the value (or index) of the currently selected button, use getValue():

	radioButtonSelected: function(inSender) {
		this.log("Selected button" + inSender.getValue());
	}
*/
enyo.kind({
	name: "enyo.RadioGroup",
	kind: enyo.OrderedContainer,
	defaultKind: "RadioButton",
	className: "enyo-radiogroup",
	domAttributes:{role:"radiogroup"},
	published: {
		value: 0
	},
	events: {
		onChange: ""
	},
	//* @protected
	create: function() {
		this.inherited(arguments);
		this.valueChanged();
	},
	valueChanged: function(inOldValue) {
		this.setRadioDepressed(inOldValue, false);
		this.setRadioDepressed(this.value,true);this.syncRadioFocus();
	},
	syncRadioFocus:function(){
		var controls=this.getControls().filter(function(c){return c instanceof enyo.RadioButton;});
		var active=this.fetchControlByValue(this.value);
		if(!active||active.disabled)active=controls.filter(function(c){return !c.disabled;})[0];
		controls.forEach(function(c){c.setAttribute("tabindex",c===active?"0":"-1");});
	},
	moveRadioFocus:function(from,delta){
		var controls=this.getControls().filter(function(c){return c instanceof enyo.RadioButton&&!c.disabled&&c.showing;});
		if(!controls.length)return;
		var index=controls.indexOf(from),next=controls[(index+delta+controls.length)%controls.length];
		this.radioButtonClick(next);var node=next.hasNode();if(node)node.focus();
	},
	setRadioDepressed: function(inValue, inDepressed) {
		var c = this.fetchControlByValue(inValue);
		if (c) {
			c.setDepressed(inDepressed);
		}
	},
	fetchControlByValue: function(inValue) {
		var c$ = this.controls;
		for (var i=0, c; c=c$[i]; i++) {
			if (c.getValue && c.getValue() == inValue) {
				return c;
			}
		}
	},
	radioButtonClick: function(inSender) {
		if(!inSender||inSender.disabled)return;
		var oldValue = this.value;
		this.setValue(inSender.getValue());
		if (this.value != oldValue) {
			this.doChange(this.value);
		}
	}
});
