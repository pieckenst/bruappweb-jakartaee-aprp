/**
A <a href="#enyo.Menu">Menu</a> with support for selection.

	{kind: "PopupSelect", onSelect: "popupSelect"}

The onSelect event is fired when a selection is made, like so:

	popupSelect: function(inSender, inSelected) {
		var value = inSelected.getValue();
	}
*/
enyo.kind({
	name: "enyo.PopupSelect",
	kind: enyo.Menu,
	published: {
		/**
		An array of config objects or strings representing items. Note, specified components are 
		automatically added to the items array.
		Items are owned by the PopupSelect and therefore event handlers should not be specified on them.
		Use the onSelect event to respond to an item selection.
		*/
		items: [],
		selected: null
	},
	events: {
		onSelect: ""
	},
	className: "enyo-popup enyo-popup-menu enyo-popupselect",
	domAttributes:{tabindex:"-1"},
	canCreateItems: false,
	//* @protected
	importProps: function(inProps) {
		if (inProps.components) {
			inProps.items = inProps.items ? inProps.items.concat(inProps.components) : inProps.components;
			inProps.components = [];
		}
		this.inherited(arguments);
	},
	componentsReady: function() {
		this.inherited(arguments);
		this.canCreateItems = true;
		this.itemsChanged();
	},
	// NOTE: default MenuItem.onclick
	menuItemClick: function(inSender) {
		this._itemClicked=true;
		if(this.selected===inSender)this.selectedChanged(this.selected);else this.setSelected(inSender);
	},
	itemsChanged: function() {
		this.selected = null;
		if (this.canCreateItems) {
			this.createItems();
		}
	},
	createItems: function() {
		this.destroyControls();
		for(var i=0;i<this.items.length;i++){
			var item=this.items[i];if(item==null)continue;
			item=enyo.isString(item)?{caption:item}:enyo.clone(item);
			// we want these controls to be owned by us so we get events
			this.createComponent(item);
		}
		if (this.generated) {
			this.render();
		}
		this.hasItems = true;
	},
	selectedChanged: function(inOldValue) {
		enyo.call(this.selected, "setSelected", [true]);
		if (inOldValue != this.selected) {
			enyo.call(inOldValue, "setSelected", [false]);
		}
		if (this._itemClicked) {
			this._itemClicked = false;
			this.doSelect(this.selected, inOldValue);
		}
	},
	fetchItemByValue: function(inValue) {
		return !this.hasItems ? this.fetchItemDataByValue(inValue) : this.inherited(arguments);
	},
	fetchItemDataByValue: function(inValue) {
		var fallback;
		for(var i=0;i<this.items.length;i++){
			var c=this.items[i];if(c==null)continue;
			c=enyo.isString(c)?{caption:c,value:c}:enyo.clone(c);
			if(c.value===undefined)c.value=c.caption;
			if(c.value===inValue)return c;
			if(fallback===undefined&&c.value!==""&&inValue!==""&&c.value!=null&&inValue!=null&&c.value==inValue)fallback=c;
		}
		return fallback;
	},
	keydownHandler:function(inSender,e){
		if(!this.isOpen)return this.inherited(arguments);
		var controls=this.getControls().filter(function(c){return c.getValue&&!c.disabled&&c.showing;});
		if(!controls.length)return this.inherited(arguments);
		var i=controls.indexOf(this.selected),next;
		switch(e.key){
			case "ArrowDown":next=controls[(i+1)%controls.length];break;
			case "ArrowUp":next=controls[(i<=0?controls.length:i)-1];break;
			case "Home":next=controls[0];break;
			case "End":next=controls[controls.length-1];break;
			case "Enter":case " ":
				if(i>=0){e.preventDefault();this.close();this.menuItemClick(controls[i]);return true;}
				return;
			default:return this.inherited(arguments);
		}
		e.preventDefault();this.setSelected(next);this.scrollToSelected();return true;
	},
	scrollToSelected: function() {
		if(this.selected&&this.selected.getBounds){var b=this.selected.getBounds();this.scrollIntoView(b.top);}
	}
});
