/**
	_enyo.Scroller_ provides touch-based scrolling for controls placed inside it.
	See <a href="#enyo.BasicScroller">enyo.BasicScroller</a> for more information.

	In addition to providing all the functionality of a BasicScroller, enyo.Scroller ensures
	that the dimensions of the scroller content are at least as large as the dimensions of the scroller itself.

	Since this is typically desirable--it allows a background image to expand to fit the scroller, for
	one thing--applications should generally use enyo.Scroller.
*/
enyo.kind({
	name: "enyo.Scroller",
	kind: enyo.BasicScroller,
	//* @protected
	chrome: [],
	// If there is only one user component, we can treat that component as the inner-client
	monoChrome: [
		{name: "client", className: "enyo-view"}
	],
	// otherwise, we need to collected all user components into a chrome inner-client
	multiChrome: [
		{name: "client", className: "enyo-view", components: [
			{name: "innerClient"}
		]}
	],
	initComponents: function() {
		// The differentiation between single and multiple chrome
		// setups is determined here at set-up time. It's not
		// designed to switch between these modes at runtime.
		if (!this.components || this.components.length !== 1 ) {
			this.controlParentName = "innerClient";
			this.createChrome(this.multiChrome);
		} else {
			this.createChrome(this.monoChrome);
		}
		this.inherited(arguments);
	},
	locateScrollee: function() {
		return this.$.innerClient || this.getControls()[0];
	}
});

/**
 * Native scrolling for forms and ordinary DOM content. Existing Scroller/VirtualList
 * retain their simulated scrolling contracts; this is an opt-in alternative.
 */
enyo.kind({
	name:"enyo.NativeScroller",
	kind:enyo.Control,
	className:"enyo-native-scroller",
	published:{vertical:true,horizontal:false},
	events:{onScrollStart:"",onScroll:"",onScrollStop:""},
	create:function(){this.inherited(arguments);this.verticalChanged();this.horizontalChanged();},
	verticalChanged:function(){this.applyStyle("overflow-y",this.vertical?"auto":"hidden");},
	horizontalChanged:function(){this.applyStyle("overflow-x",this.horizontal?"auto":"hidden");},
	rendered:function(){
		this.inherited(arguments);
		var node=this.hasNode(),self=this;
		if(node&&node!==this._nativeScrollNode){
			this.detachNativeScroll();
			this._nativeScrollNode=node;
			this._nativeScrollListener=function(){
				var position={top:node.scrollTop,left:node.scrollLeft};
				if(!self._nativeScrolling){self._nativeScrolling=true;self.doScrollStart(position);}
				if(self.destroyed||self._nativeScrollNode!==node)return;
				self.doScroll(position);
				if(self.destroyed||self._nativeScrollNode!==node)return;
				clearTimeout(self._nativeScrollTimer);
				self._nativeScrollTimer=setTimeout(function(){
					if(self.destroyed||self._nativeScrollNode!==node)return;
					self._nativeScrolling=false;
					self.doScrollStop({top:node.scrollTop,left:node.scrollLeft});
				},120);
			};
			node.addEventListener("scroll",this._nativeScrollListener,{passive:true});
		}
	},
	detachNativeScroll:function(){
		clearTimeout(this._nativeScrollTimer);this._nativeScrolling=false;
		if(this._nativeScrollNode)this._nativeScrollNode.removeEventListener("scroll",this._nativeScrollListener);
		this._nativeScrollNode=null;this._nativeScrollListener=null;
	},
	teardownRender:function(){this.detachNativeScroll();this.inherited(arguments);},
	destroy:function(){this.detachNativeScroll();this.inherited(arguments);},
	getScrollTop:function(){var n=this.hasNode();return n?n.scrollTop:0;},
	getScrollLeft:function(){var n=this.hasNode();return n?n.scrollLeft:0;},
	setScrollTop:function(top){this.scrollTo(top,this.getScrollLeft(),false);},
	setScrollLeft:function(left){this.scrollTo(this.getScrollTop(),left,false);},
	scrollTo:function(top,left,smooth){
		var n=this.hasNode();if(!n)return;
		top=isFinite(top)?Number(top):n.scrollTop;left=isFinite(left)?Number(left):n.scrollLeft;
		var reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		if(n.scrollTo)n.scrollTo({top:top,left:left,behavior:smooth!==false&&!reduced?"smooth":"auto"});
		else{n.scrollTop=top;n.scrollLeft=left;}
	}
});
