/**
A control that provides a display similar to an html select, used to 
select one item from a set of many choices. When the CustomListSelector is tapped, 
a scrolling popup of available choices is shown. The user taps an item
to select it, closing the popup and changing the displayed item to the selected one.

The items for a CustomListSelector can be specified as an array of strings
or objects specifying a caption and a value. For example:

	components: [
		{kind: "CustomListSelector", value: 2, onChange: "itemChanged", items: [
			{caption: "One", value: 1},
			{caption: "Two", value: 2},
			{caption: "Three", value: 3},
		]}
	],
	itemChanged: function(inSender, inValue, inOldValue) {
		this.setSomeOption(inValue);
	}

The onChange event fires when the selected item changes. Note that the onSelect event
fires whenever an item is selected.

The value of a CustomListSelector may be set directly or retrieved as follows:

	buttonClick: function() {
		if (this.$.customListSelector.getValue() > 10) {
			this.$.customListSelector.setValue(10);
		}
	}

Note that you cannot set a value not in the items list.

The property <code>hideItem</code> can be used to hide the displayed item.

*/
enyo.kind({
	name: "enyo.CustomListSelector",
	kind: enyo.Control,
	published: {
		/**
		The currently selected value.
		*/
		value: undefined,
		/**
		An array of strings or objects specifying the item choices. If objects are specified,
		they are component configurations and do not specify a kind. Typically, a caption and value
		are specified.
		*/
		items: [],
		/**
		A label descibing the set of available choices. It is shown to the left of the drop-down arrow.
		*/
		label: "",
		/**
		Hides the displayed item.
		*/
		hideItem: false,
		/**
		Hides the drop-down arrow.
		*/
		hideArrow: false,
		disabled: false,
		/**
			Determines with which side of the list selector to align the popup; defaults to right, can also be left.
		*/
		popupAlign: "right",
		/**
			Determines if the content of the list selector is packed to start (default), middle, or end.
		*/
		contentPack: "start"
	},
	events: {
		/**
		Event fired when the selected value changes. The event sends both the current and previous values.
		*/
		onChange: "",
		/**
		Event fired whenever an item is selected, even if it is the same item that was previously selected.
		*/
		onSelect: ""
	},
	layoutKind: "HFlexLayout",
	itemKind: "MenuCheckItem",
	className: "enyo-listselector",
	domAttributes:{role:"button",tabindex:"0","aria-haspopup":"true","aria-expanded":"false"},
	align: "center",
	chrome: [
		{name: "content", kind: "HFlexBox", flex: 1, components: [
			{name: "itemContainer"},
			{name: "client"}
		]},
		{name: "label", className: "enyo-listselector-label enyo-label"},
		{name: "arrow", className: "enyo-listselector-arrow"}
	],
	//* @protected
	create: function(inProps) {
		this.inherited(arguments);
		this.item = this.$.itemContainer.createComponent(
			{kind: this.itemKind, itemClassName: "enyo-listselector-item", tapHighlight: false, owner: this}
		);
		this.makePopup();
		this.contentPackChanged();
		this.itemsChanged();
		this.disabledChanged();
		this.labelChanged();
		this.hideArrowChanged();
		this.hideItemChanged();
	},
	disabledChanged: function() {
		this.$.itemContainer.addRemoveClass("enyo-disabled", this.disabled);
		this.setAttribute("aria-disabled",String(!!this.disabled));
		this.setAttribute("tabindex",this.disabled?"-1":"0");
		if(this.disabled&&this.popup&&this.popup.isOpen)this.popup.close();
	},
	contentPackChanged: function() {
		this.$.content.pack = this.contentPack;
		this.$.content.flow();
	},
	hideItemChanged: function() {
		this.item.setShowing(!this.hideItem&&!!(this.items&&this.items.length));
	},
	labelChanged: function() {
		this.$.label.setContent(this.label);
	},
	hideArrowChanged: function() {
		this.$.arrow.setShowing(!this.hideArrow);
	},
	fetchDefaultItem: function() {
		var items = this.popup.getControls();
		if (items.length) {
			return items[0];
		}
	},
	makePopup: function() {
		this.popup = this.createComponent({
			kind: "PopupSelect",
			onBeforeOpen: "popupBeforeOpen",
			onClose:"popupClosed",
			onSelect: "popupSelect",
			defaultKind: this.itemKind
		});
	},
	openPopup: function(inEvent) {
		if(this.disabled||!this.items.length||this.popup.isOpen)return;
		this._keyboardPopup=!!(inEvent&&(inEvent.type==="keydown"||inEvent.key));
		this.popup.openAroundControl(this,false,this.popupAlign);
		this.setAttribute("aria-expanded",String(!!this.popup.isOpen));
		this.popup.scrollToSelected();
		if(this._keyboardPopup&&this.popup.hasNode())this.popup.hasNode().focus();
	},
	popupClosed:function(){
		this.setAttribute("aria-expanded","false");
		if(this._keyboardPopup&&!this.disabled&&this.hasNode())this.hasNode().focus();
		this._keyboardPopup=false;
	},
	keydownHandler:function(inSender,e){
		if(this.disabled)return;
		if(e.key==="Enter"||e.key===" "||e.key==="ArrowDown"){
			e.preventDefault();if(!e.repeat)this.openPopup(e);return true;
		}
	},
	popupBeforeOpen: function() {
		this.valueChanged();
	},
	clickHandler: function(inSender, inEvent) {
		if (!this.disabled) {
			this.doClick(inEvent);
			this.openPopup(inEvent);
		}
	},
	resizeHandler: function() {
		this.inherited(arguments);
		this.popup.resized();
	},
	itemsChanged: function() {
		this.items = this.items || [];
		this.popup.setItems(this.items);
		this.hideItemChanged();
		this.valueChanged();
	},
	valueChanged: function(inOldValue) {
		var i=this.popup.fetchItemByValue(this.value);
		if(!i)i=this.popup.fetchItemByValue(inOldValue)||this.fetchDefaultItem();
		if(!i&&this.items.length){
			var first=this.items[0];
			if(first!=null)i=enyo.isString(first)?{caption:first,value:first}:first;
		}
		if(!i){this.value=undefined;this.popup.setSelected(null);this.item.setShowing(false);return;}
		this.value=i.getValue?i.getValue():(i.value===undefined?i.caption:i.value);
		this.updateItem(i);this.popup.setSelected(i);
	},
	updateItem: function(inItem) {
		if (!this.hideItem) {
			this.setItemProps(inItem);
		}
		this.hideItemChanged();
	},
	setItemProps: function(inItem) {
		this.item.setCaption(inItem.caption);
		this.item.setIcon(inItem.icon);
	},
	popupSelect: function(inSender, inSelected, inOldItem) {
		var oldValue = this.value;
		this.setValue(inSelected.value);
		this.selected = inSelected;
		this.doSelect(inSelected, this.item);
		if (this.value !== oldValue) {
			this.doChange(this.value, oldValue);
		}
	}
});
