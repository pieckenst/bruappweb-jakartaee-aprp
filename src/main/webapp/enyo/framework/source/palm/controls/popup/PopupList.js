/**
A <a href="#enyo.PopupSelect">PopupSelect</a> that renders items inside a <a href="#enyo.VirtualRepeater">VirtualRepeater</a>.

	{kind: "PopupList", onSelect: "popupSelect"}
	
To set items, use <code>setItems</code>:

	this.$.popupList.setItems([
		"Jan", "Feb", "Mar", "Apr", "May", "Jun",
		"Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
	]);
*/
enyo.kind({
	name: "enyo.PopupList",
	kind: enyo.PopupSelect,
	events: {
		onSetupItem: ""
	},
	components: [
		{name: "list", kind: "VirtualRepeater", onSetupRow: "listSetupRow"}
	],
	//* @protected
	componentsReady: function() {
		this.inherited(arguments);
		this.$.list.createComponent({name: "item", kind: this.defaultKind, owner: this});
	},
	menuItemClick: function(inSender, inEvent) {
		if(typeof inEvent.rowIndex!=="number"||inEvent.rowIndex%1||inEvent.rowIndex<0||inEvent.rowIndex>=this.items.length)return;
		var item=this.items[inEvent.rowIndex];if(item==null||item.disabled)return;
		this._itemClicked=true;
		if(this.selected===inEvent.rowIndex)this.selectedChanged(this.selected);else this.setSelected(inEvent.rowIndex);
	},
	// NOTE: PopupList assumes items are strings; however, it's valid in its superclass Menu
	// for items to be objects.
	listSetupRow: function(inSender, inIndex) {
		var l = this.items.length;
		if (inIndex < l && this.$.item) {
			var item=this.items[inIndex];
			if(item==null)item={caption:"",disabled:true};
			var caption=enyo.isString(item)?item:item.caption;
			this.$.item.setDisabled(!!item.disabled);
			this.$.item.addRemoveItemClass("enyo-single", l == 1);
			this.$.item.addRemoveItemClass("enyo-first", inIndex == 0);
			this.$.item.addRemoveItemClass("enyo-last", inIndex == l-1);
			this.$.item.setCaption(caption);
			this.doSetupItem(this.$.item, inIndex, item);
			return true;
		}
	},
	itemsChanged: function() {
		if (this.$.list && this.generated) {
			this.$.list.render();
		}
	},
	fetchIndexByValue: function(inValue) {
		var fallback;
		for(var i=0;i<this.items.length;i++){
			var item=this.items[i];if(item==null)continue;
			var v=this.fetchItemValue(item);
			if(v===inValue)return i;
			if(fallback===undefined&&v!==""&&inValue!==""&&v!=null&&inValue!=null&&v==inValue)fallback=i;
		}
		return fallback;
	},
	fetchItemValue: function(inItem) {
		return enyo.isString(inItem) ? inItem : (inItem.value === undefined ? inItem.caption : inItem.value);
	},
	fetchValue: function(inIndex) {
		var item = this.items[inIndex];
		if (item != null) {
			return this.fetchItemValue(item);
		}
	},
	fetchRowNode: function(inIndex) {
		return this.$.list && this.$.list.fetchRowNode(inIndex);
	},
	fetchItem: function(inIndex) {
		if (this.$.list && this.$.list.prepareRow(inIndex)) {
			return this.$.item;
		}
	},
	keydownHandler:function(inSender,e){
		if(!this.isOpen)return this.inherited(arguments);
		var indices=[];
		for(var j=0;j<this.items.length;j++)if(this.items[j]!=null&&!this.items[j].disabled)indices.push(j);
		if(!indices.length)return this.inherited(arguments);
		var i=indices.indexOf(this.selected),next;
		switch(e.key){
			case "ArrowDown":next=indices[(i+1)%indices.length];break;
			case "ArrowUp":next=indices[(i<=0?indices.length:i)-1];break;
			case "Home":next=indices[0];break;
			case "End":next=indices[indices.length-1];break;
			case "Enter":case " ":
				if(i>=0){e.preventDefault();this.close();this.menuItemClick(null,{rowIndex:indices[i]});return true;}
				return;
			default:return this.inherited(arguments);
		}
		e.preventDefault();this.setSelected(next);
		if(this.$.list&&this.generated)this.$.list.render();
		this.scrollToSelected();return true;
	},
	scrollToSelected: function() {
		if(this.selected==null||this.selected<0)return;
		var n = this.fetchRowNode(this.selected), pn = this.$.list.hasNode();
		if (n && pn) {
			var offset = enyo.dom.calcNodeOffset(n, pn);
			this.scrollIntoView(offset.top);
		}
	}
});