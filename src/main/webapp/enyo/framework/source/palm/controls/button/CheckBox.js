/**
A box that shows or hides a check mark when clicked.
The onChange event is fired when it is clicked. Use getChecked() to fetch
the checked status.

	{kind: "CheckBox", onChange: "checkboxClicked"}

	checkboxClicked: function(inSender) {
		if (inSender.getChecked()) {
			 this.log("I've been checked!");
		}
	}
*/
enyo.kind({
	name: "enyo.CheckBox",
	kind: enyo.Button,
	cssNamespace: "enyo-checkbox",
	className: "enyo-checkbox",
	domAttributes:{role:"checkbox",tabindex:"0","aria-checked":"false"},
	published: {
		checked: false
	},
	events: {
		/**
		The onChange event fires when the user checks or unchecks the checkbox,
		but not when the state is changed programmatically.
		*/
		onChange: ''
	},
	//* @protected
	create: function() {
		this.inherited(arguments);
		this.checkedChanged();
	},
	captionChanged: function() {
	},
	checkedChanged: function() {
		this.stateChanged("checked");
		this.setAttribute("aria-checked",String(!!this.checked));
	},
	disabledChanged:function(){
		this.inherited(arguments);this.setAttribute("aria-disabled",String(!!this.disabled));
		this.setAttribute("tabindex",this.disabled?"-1":"0");
	},
	clickHandler:function(inSender,e){
		if(this.disabled)return;
		this.setChecked(!this.checked);this.doChange();
		return this.inherited(arguments);
	},
	keydownHandler:function(inSender,e){
		if(e.key===" "||e.key==="Enter"){
			e.preventDefault();if(!e.repeat&&!this.disabled)this.clickHandler(inSender,e);return true;
		}
	}
});
