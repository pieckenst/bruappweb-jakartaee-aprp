/**
An <a href="#enyo.IconButton">IconButton</a> meant to go
inside a <a href="#enyo.RadioGroup">RadioGroup</a>. The value property
identifies the button in the group. If this property is not set, the index
of the button is used.

	{kind: "RadioButton", value: "foo"}
*/
enyo.kind({
	name: "enyo.RadioButton",
	kind: enyo.IconButton,
	flex: 1,
	className: "enyo-radiobutton",
	domAttributes:{role:"radio",tabindex:"0","aria-checked":"false"},
	published: {
		value: "",
		depressed: false
	},
	events: {
		onmousedown: ""
	},
	//* @protected
	getValue: function() {
		return this.value!==""&&this.value!=null?this.value:this.container.indexOfControl(this);
	},
	depressedChanged:function(){
		this.inherited(arguments);this.setAttribute("aria-checked",String(!!this.depressed));
	},
	disabledChanged:function(){
		this.inherited(arguments);this.setAttribute("aria-disabled",String(!!this.disabled));
		this.setAttribute("tabindex",this.disabled?"-1":"0");
		if(this.container&&this.container.syncRadioFocus)this.container.syncRadioFocus();
	},
	keydownHandler:function(inSender,e){
		if(this.disabled)return;
		if(e.key===" "||e.key==="Enter"){e.preventDefault();if(!e.repeat)this.clickHandler(inSender,e);return true;}
		if(/^Arrow(Left|Right|Up|Down)$/.test(e.key)&&this.container&&this.container.moveRadioFocus){
			e.preventDefault();this.container.moveRadioFocus(this,/Left|Up/.test(e.key)?-1:1);return true;
		}
	},
	clickHandler: function(inSender, e) {
		if (!this.disabled) {
			// if our container is not our owner (i.e. if we are not RadioGroup chrome), he won't get this via normal dispatch
			// container could also simply be watching mousedown himself, but it's more convenient for us to identify ourselves
			// as inSender
			this.dispatch(this.container, "radioButtonClick");
			this.fire("onclick", e);
		}
	}
});
