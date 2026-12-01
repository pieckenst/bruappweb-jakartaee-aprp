/* Enyo v1.0 | Copyright 2011-2012 Hewlett-Packard Development Company, L.P. | enyojs.com | enyojs.com/license */
// dependency-loader.js

(function() {
	// Keep parser-ordered loading for Enyo 1 manifests; never interpolate URLs into inline JavaScript.
	var escapeAttribute=enyo.escapeBootAttribute||function(value){
		return String(value).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
	};
	function resourceUrl(value) {
		var url=new URL(value,document.baseURI);
		if(!/^(https?:|file:)$/.test(url.protocol))throw new Error("Unsupported Enyo resource protocol: "+url.protocol);
		if(enyo.args&&enyo.args.traceDependencies&&window.console)console.log("[ENYO]",value,"=>",url.href);
		return escapeAttribute(url.href);
	}
	enyo.sheet=function(s){document.write('<link href="'+resourceUrl(s)+'" media="screen" rel="stylesheet" type="text/css" />');};
	enyo.script=function(s){document.write('<script src="'+resourceUrl(s)+'" type="text/javascript"></script>');};
	// Resource errors do not bubble; capture them without unsafe inline handlers.
	document.addEventListener("error",function(e){
		var n=e.target;
		if(n&&/^(SCRIPT|LINK)$/.test(n.tagName)&&window.console)console.error("Error loading resource:",n.src||n.href);
	},true);

	enyo.path = {
		// match $name
		pattern: /\$([^\/\\]*)(\/)?/g,
		// replace macros of the form $pathname with the mapped value of paths.pathname
		rewrite: function (inPath) {
			var working, result = inPath, passes=0;
			var fn = function (macro, name) {
				working = true;
				var path = Object.prototype.hasOwnProperty.call(enyo.path.paths,name) && enyo.path.paths[name];
				return path ? (path.charAt(path.length - 1) == "/" ? path : path + "/") : "";
			};
			do {
				working = false;
				result = result.replace(this.pattern, fn);
			} while (working && ++passes<64);
			if(working && /\$[^\/\\]*/.test(result))throw new Error("Cyclic Enyo path alias: "+inPath);
			return result;
		},
		paths: {
			enyo: enyo.enyoPath
		}
	};

	enyo.paths = function (inPaths) {
		if (inPaths) {
			for (var n in inPaths) {
				enyo.path.paths[n] = inPaths[n];
			}
		}
	};

	// Modules information used by build tools
	var modules = enyo.modules = [];
	// Sheets information used by build tools
	var sheets = enyo.sheets = [];
	var stack = [];
	var package = "";
	var packageFolder = "";

	enyo.depends = function(inDepends) {
		// begin processing dependencies
		more({
			index: 0,
			depends: arguments || []
		});
	};

	var more = function(inBlock) {
		if (inBlock) {
			while (inBlock.index < inBlock.depends.length) {
				var d = inBlock.depends[inBlock.index++];
				if (typeof d == "string") {
					if (d && require(d, inBlock)) {
						return;
					}
				} else if (d && typeof d === "object" && "paths" in d) {
					enyo.paths(d.paths);
				}
			}
		}
		// if there are no further dependencies, we are done with this package
		var block = stack.pop();
		if (block) {
			//console.log("||  Finished package (" + block.package + ")", block.folder);
			// restore interrupted path to current
			packageFolder = block.folder;
			package = block.parentPackage;
			more(block);
		}
	};

	var require = function(inPath, inBlock) {
		// process aliases
		var path = enyo.path.rewrite(inPath);
		var delim = inPath.slice(0, 1);
		if (packageFolder && delim != "/" && delim != "\\" && delim != "$" && ! /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(inPath)) {
			// require() method below guarantees that packageFolder has proper delimiter (i.e. '/')
			path = packageFolder + path;
			//console.log("+ dependency: [" + packageFolder + "][" + inPath + "]");
		} else {
			//console.log("- dependency: [" + inPath + "]");
		}
		// process path
		var resourcePath=path.split(/[?#]/)[0];
		if (/\.css$/i.test(resourcePath)) {
			sheets.push(path);
			enyo.sheet(path);
		} else if (/\.js$/i.test(resourcePath)) {
			modules.push({
				package: package,
				rawPath: inPath,
				path: path
			});
			enyo.script(path);
		} else {
			requirePackage(path, inBlock);
			// return true to indicate a package was located
			// and we need to interrupt further processing until it's completed
			return true;
		}
	};

	var requirePackage = function(inPath, inBlock) {
		// package can encoded in two ways: 
		//
		//	[folder]/[name of package without extension]
		//	[folder which will be name of package]
		//
		// examples:
		//	"foo/"
		//
		// the package name is 'foo', $foo points to "foo/", 
		// and the dependency file is "foo/depends.js"
		//
		//	"foo/foo"
		//
		// the package name is 'foo', $foo points to "foo/", 
		// and the dependency file is "foo/foo-depends.js"
		//
		var parts = inPath.split("/");
		var name = parts.pop();
		var folder = parts.join("/") + (parts.length ? "/" : "");
		var delim = !name  ? "" : "-";
		var manifest = inPath + delim + 'depends.js';
		// cache the interrupted packageFolder
		inBlock.folder = packageFolder;
		inBlock.parentPackage = package;
		// finish resolving package name for aliasing
		if (!name) {
			//name = parts.pop();
			name = folder.slice(enyo.path.paths.enyo.length, -1).replace(/[\/]/g, "-");
		}
		// update current folder, create a path alias for this package
		packageFolder = enyo.path.paths[name] = folder;
		// cache current package name
		inBlock.package = package = name;
		//console.log("aliased package [" + package + "] to folder [" + packageFolder + "]");
		//console.log("--> Interrupting for package (" + inBlock.package + ")");
		stack.push(inBlock);
		enyo.script(manifest);
	};
})();

// kernel/log.js

enyo.logging = {
level: 99,
levels: {
log: 20,
warn: 10,
error: 0
},
shouldLog: function(a) {
var b = parseInt(enyo.logging.levels[a]);
return b <= enyo.logging.level;
},
log: function(a, b) {
if (enyo.logging.shouldLog(a)) {
var c = [];
for (var d = 0, e = b.length, f; (f = b[d]) || d < e; d++) String(f) == "[object Object]" && (f = enyo.json.stringify(f)), c.push(f);
window.console && (window.PalmSystem && (c = [ c.join(" ") ]), console[a] ? console[a].apply(console, c) : console.log(c));
}
}
}, enyo.setLogLevel = function(a) {
var b = parseInt(a);
isFinite(b) && (enyo.logging.level = b);
}, enyo.log = function() {
enyo.logging.log("log", arguments);
}, enyo.warn = function() {
enyo.logging.log("warn", arguments);
}, enyo.error = function() {
enyo.logging.log("error", arguments);
};

// kernel/lang.js

(function() {
enyo.global = this, enyo._getProp = function(a, b, c) {
var d = c || enyo.global;
for (var e = 0, f; d && (f = a[e]); e++) d = f in d ? d[f] : b ? d[f] = {} : undefined;
return d;
}, enyo.setObject = function(a, b, c) {
var d = a.split("."), e = d.pop(), f = enyo._getProp(d, !0, c);
return f && e ? f[e] = b : undefined;
}, enyo.getObject = function(a, b, c) {
return enyo._getProp(a.split("."), b, c);
}, enyo.cap = function(a) {
return a.slice(0, 1).toUpperCase() + a.slice(1);
}, enyo.uncap = function(a) {
return a.slice(0, 1).toLowerCase() + a.slice(1);
}, enyo.isString = function(a) {
return typeof a == "string" || a instanceof String;
}, enyo.isFunction = function(a) {
return typeof a == "function";
}, enyo.isArray = function(a) {
return Object.prototype.toString.apply(a) === "[object Array]";
}, Array.isArray && (enyo.isArray = Array.isArray), enyo.indexOf = function(a, b) {
for (var c = 0, d; d = b[c]; c++) if (d == a) return c;
return -1;
}, enyo.remove = function(a, b) {
var c = enyo.indexOf(a, b);
c >= 0 && b.splice(c, 1);
}, enyo.forEach = function(a, b, c) {
var d = [];
if (a) {
var e = c || this;
for (var f = 0, g = a.length; f < g; f++) d.push(b.call(e, a[f], f, a));
}
return d;
}, enyo.map = enyo.forEach, enyo.cloneArray = function(a, b, c) {
var d = c || [];
for (var e = b || 0, f = a.length; e < f; e++) d.push(a[e]);
return d;
}, enyo._toArray = enyo.cloneArray, enyo.clone = function(a) {
return enyo.isArray(a) ? enyo.cloneArray(a) : enyo.mixin({}, a);
};
var a = {};
enyo.mixin = function(b, c) {
b = b || {};
if (c) {
var d, e, f;
for (d in c) e = c[d], a[d] !== e && (b[d] = e);
}
return b;
}, enyo._hitchArgs = function(a, b) {
var c = enyo._toArray(arguments, 2), d = enyo.isString(b);
return function() {
var e = enyo._toArray(arguments), f = d ? (a || enyo.global)[b] : b;
return f && f.apply(a || this, c.concat(e));
};
}, enyo.bind = function(a, b) {
if (arguments.length > 2) return enyo._hitchArgs.apply(enyo, arguments);
b || (b = a, a = null);
if (enyo.isString(b)) {
a = a || enyo.global;
if (!a[b]) throw [ 'enyo.bind: scope["', b, '"] is null (scope="', a, '")' ].join("");
return function() {
return a[b].apply(a, arguments || []);
};
}
return a ? function() {
return b.apply(a, arguments || []);
} : b;
}, enyo.hitch = enyo.bind, enyo.nop = function() {}, enyo.nob = {}, enyo.setPrototype || (enyo.setPrototype = function(a, b) {
a.prototype = b;
}), enyo.instance = function() {}, enyo.delegate = function(a) {
return enyo.setPrototype(enyo.instance, a), new enyo.instance;
};
})();

// kernel/Oop.js

enyo.kind = function(a) {
enyo._kindCtors = {};
var b = a.name || "", c = a.isa || a.kind;
if (c === undefined && "kind" in a) throw "enyo.kind: Attempt to subclass an 'undefined' kind. Check dependencies for [" + b + "].";
var d = c && enyo.constructorForKind(c), e = d && d.prototype || null, f = enyo.kind.makeCtor();
return delete a.name, a.hasOwnProperty("constructor") && (a._constructor = a.constructor, delete a.constructor), enyo.setPrototype(f, e ? enyo.delegate(e) : {}), enyo.mixin(f.prototype, a), f.prototype.kindName = b, f.prototype.base = d, f.prototype.ctor = f, enyo.forEach(enyo.kind.features, function(b) {
b(f, a);
}), enyo.setObject(b, f), f;
}, enyo.kind.makeCtor = function() {
return function() {
this._constructor && this._constructor.apply(this, arguments), this.constructed && this.constructed.apply(this, arguments);
};
}, enyo.kind.defaultNamespace = "enyo", enyo.kind.features = [], enyo.kind.features.push(function(a, b) {
var c = a.prototype;
c.inherited || (c.inherited = enyo.kind.inherited);
if (c.base) for (var d in b) {
var e = b[d];
typeof e == "function" && (e._inherited = c.base.prototype[d], e.nom = c.kindName + "." + d + "()");
}
}), enyo.kind.inherited = function(a, b) {
return a.callee._inherited.apply(this, b || a);
}, enyo.kind.features.push(function(a, b) {
enyo.mixin(a, enyo.kind.statics), b.statics && (enyo.mixin(a, b.statics), delete a.prototype.statics);
var c = a.prototype.base;
while (c) c.subclass(a, b), c = c.prototype.base;
}), enyo.kind.statics = {
subclass: function(a, b) {},
extend: function(a) {
enyo.mixin(this.prototype, a);
}
}, enyo.kind.features.push(function(a, b) {
if (b.mixins) {
var c = a.prototype;
for (var d = 0, e; e = b.mixins[d]; d++) {
var f = e;
for (var g in f) if (f.hasOwnProperty(g) && !b.hasOwnProperty(g)) {
var h = f[g];
enyo.isFunction(h) && (h + "").indexOf("inherited") >= 0 ? c[g] = enyo.kind._wrapFn(h, c, g) : c[g] = h;
}
}
}
}), enyo.kind._wrapFn = function(a, b, c) {
var d = function(a) {
return b.base.prototype[c].apply(this, a);
};
return function() {
this.inherited = d, a.apply(this, arguments), this.inherited = enyo.kind.inherited;
};
}, enyo._kindCtors = {}, enyo.constructorForKind = function(a) {
if (typeof a == "function") var b = a; else a && (b = enyo._kindCtors[a], b || (enyo._kindCtors[a] = b = enyo.Theme[a] || enyo[a] || enyo.getObject(a, !1, enyo) || window[a] || enyo.getObject(a)));
if (!b) throw "Oop.js: Failed to find a constructor for kind [" + a + "]";
return b;
}, enyo.Theme = {}, enyo.registerTheme = function(a) {
enyo.mixin(enyo.Theme, a);
};

// kernel/Object.js

enyo.kind({
name: "enyo.Object",
constructor: function() {
enyo._objectCount++;
},
destroyObject: function(a) {
this[a] && this[a].destroy && this[a].destroy(), this[a] = null;
},
getProperty: function(a) {
return this[a];
},
_setProperty: function(a, b, c) {
if (this[c]) {
var d = this[a];
this[a] = b, this[c](d);
} else this[a] = b;
},
setProperty: function(a, b) {
this._setProperty(a, b, a + "Changed");
},
log: function() {
this._log("log", arguments);
},
warn: function() {
this._log("warn", arguments);
},
error: function() {
this._log("error", arguments);
},
_log: function(a, b) {
enyo.logging.log(a, [ b.callee.caller.nom + ": " ].concat(enyo.cloneArray(b)));
}
}), enyo._objectCount = 0, enyo.Object.subclass = function(a, b) {
this.publish(a, b);
}, enyo.Object.publish = function(a, b) {
var c = b.published;
if (c) {
var d = a.prototype;
for (var e in c) enyo.Object.addGetterSetter(e, c[e], d);
}
}, enyo.Object.addGetterSetter = function(a, b, c) {
var d = a;
c[d] = b;
var e = d.slice(0, 1).toUpperCase() + d.slice(1), f = "get" + e;
c[f] || (c[f] = function() {
return this.getProperty(d);
});
var g = "set" + e, h = d + "Changed";
c[g] || (c[g] = function(a) {
this._setProperty(d, a, h);
});
};

// kernel/Component.js

enyo.kind({
name: "enyo.Component",
kind: enyo.Object,
published: {
owner: null,
name: ""
},
statics: {
_kindPrefixi: {}
},
defaultKind: "Component",
wantsEvents: !0,
toString: function() {
return this.kindName;
},
constructor: function() {
this._componentNameMap = {}, this.inherited(arguments), this.$ = {};
},
constructed: function(a) {
this.create(a), this.ready();
},
create: function(a) {
this.importProps(a), this.ownerChanged(), this.initComponents();
},
initComponents: function() {
this.createComponents(this.kindComponents), this.createContainedComponents(this.components);
},
ready: function() {},
destroy: function() {
this.destroyComponents(), this.setOwner(null), this.destroyed = !0;
},
destroyComponents: function() {
enyo.forEach(this.getComponents(), function(a) {
a.destroyed || a.destroy();
});
},
importProps: function(a) {
if (a) {
var b = Object.keys(a);
for (var c = 0; n = b[c]; c++) this[n] = a[n];
}
},
getId: function() {
return this.id;
},
makeId: function() {
var a = "_", b = this.owner && this.owner.getId();
return this.name ? (b ? b + a : "") + this.name : "";
},
ownerChanged: function(a) {
a && a.removeComponent(this), this.owner && this.owner.addComponent(this), this.id = this.makeId();
},
nameComponent: function(a) {
var b = enyo.Component.prefixFromKindName(a.kindName), c = this._componentNameMap[b] || 1;
return this._componentNameMap[b] = Number(c) + 1, a.name = b + (c > 1 ? String(c) : "");
},
addComponent: function(a) {
var b = a.getName();
b || (b = this.nameComponent(a)), this.$[b] && this.warn('Duplicate component name "' + b + '" violates unique-name-under-owner rule, replacing existing component in the hash and continuing, but this is an error condition and should be fixed.'), this.$[b] = a;
},
removeComponent: function(a) {
delete this.$[a.getName()];
},
getComponents: function() {
var a = [];
for (var b in this.$) a.push(this.$[b]);
return a;
},
adjustComponentProps: function(a) {
this.defaultProps && enyo.mixin(a, this.defaultProps), a.kind = a.kind || a.isa || this.defaultKind, a.owner = a.owner || this;
},
getInstanceOwner: function() {
return this.owner || this;
},
createContainedComponent: function(a) {
return this.createComponent(a, {
owner: this.getInstanceOwner()
});
},
createContainedComponents: function(a) {
this.createComponents(a, {
owner: this.getInstanceOwner()
});
},
createComponent: function(a, b) {
var c = enyo.mixin(enyo.clone(b), a);
return this.adjustComponentProps(c), enyo.Component.create(c);
},
createComponents: function(a, b) {
if (a) for (var c = 0, d; d = a[c]; c++) this.createComponent(d, b);
},
dispatch: function(a, b, c) {
var d = a && b && a[b];
if (d) {
var e = c;
return d._dispatcher || (e = [ this ], c && Array.prototype.push.apply(e, c)), d.apply(a, e || []);
}
},
dispatchIndirectly: function(a, b) {
var c = this.owner && this.owner[this[a]];
if (c) {
var d = b;
return c._dispatcher || (d = [ this ], b && Array.prototype.push.apply(d, b)), c.apply(this.owner, d || []);
}
},
dispatchDomEvent: function(a) {
var b = a.type + "Handler";
return this[b] ? this[b](a.dispatchTarget, a) : this.dispatchIndirectly("on" + a.type, arguments);
},
fire: function(a) {
var b = enyo.cloneArray(arguments, 1);
return this.dispatch(this.owner, this[a], b);
}
}), enyo.defaultCtor = enyo.Component, enyo.create = enyo.Component.create = function(a) {
if (!a.kind && "kind" in a) throw "enyo.create: Attempt to create a null kind. Check dependencies.";
var b = a.kind || a.isa || enyo.defaultCtor, c = enyo.constructorForKind(b);
return c || (console.warn('no constructor found for kind "' + b + '"'), c = enyo.Component), new c(a);
}, enyo.Component.subclass = function(a, b) {
b.components && (a.prototype.kindComponents = b.components, delete a.prototype.components), b.events && this.publishEvents(a, b);
}, enyo.Component.publishEvents = function(a, b) {
var c = b.events;
if (c) {
var d = a.prototype;
for (var e in c) this.addEvent(e, c[e], d);
}
}, enyo.Component.addEvent = function(a, b, c) {
var d, e;
enyo.isString(b) ? (a.slice(0, 2) != "on" && (console.warn("enyo.Component.addEvent: event names must start with 'on'. " + c.kindName + " event '" + a + "' was auto-corrected to 'on" + a + "'."), a = "on" + a), d = b, e = "do" + enyo.cap(a.slice(2))) : (d = b.value, e = b.caller), c[a] = d, c[e] || (c[e] = function() {
return this.dispatchIndirectly(a, arguments);
}, c[e]._dispatcher = !0);
}, enyo.Component.prefixFromKindName = function(a) {
var b = enyo.Component._kindPrefixi[a];
if (!b) {
var c = a.lastIndexOf(".");
b = c >= 0 ? a.slice(c + 1) : a, b = b.charAt(0).toLowerCase() + b.slice(1), enyo.Component._kindPrefixi[a] = b;
}
return b;
}, enyo.Component._kindPrefixi = {};

// g11n/base/javascript/g11n.js

if (!this.enyo) {
this.enyo = {};
var empty = {};
enyo.mixin = function(a, b) {
a = a || {};
if (b) {
var c, d;
for (c in b) d = b[c], empty[c] !== d && (a[c] = d);
}
return a;
};
}

enyo.g11n = function() {}, enyo.g11n._init = function a() {
if (!enyo.g11n._initialized) {
typeof window != "undefined" && typeof PalmSystem == "undefined" ? (enyo.g11n._platform = "browser", enyo.g11n._enyoAvailable = !0) : typeof window != "undefined" && typeof PalmSystem != "undefined" ? (enyo.g11n._platform = "device", enyo.g11n._enyoAvailable = !0) : (enyo.g11n._platform = "node", enyo.g11n._enyoAvailable = !1);
if (enyo.g11n._platform === "device") enyo.g11n._locale = new enyo.g11n.Locale(PalmSystem.locale), enyo.g11n._formatLocale = new enyo.g11n.Locale(enyo.g11n._locale.getLanguage() + "_" + PalmSystem.localeRegion), enyo.g11n._phoneLocale = new enyo.g11n.Locale(enyo.g11n._locale.getLanguage() + "_" + PalmSystem.phoneRegion) || enyo.g11n._formatLocale; else if (enyo.g11n._platform === "node") {
var a = MojoLoader.require({
name: "mojoservice",
version: "1.0"
}).mojoservice;
a.locale === undefined || a.region === undefined ? console.warn('Locale._init: MojoService returned no locale. Defaulting to en_us. Do you have the "globalized":true flag set in your services.json?') : (enyo.g11n._locale = new enyo.g11n.Locale(a.locale), enyo.g11n._formatLocale = new enyo.g11n.Locale(enyo.g11n._locale.getLanguage() + "_" + a.region), enyo.g11n._phoneRegion = new enyo.g11n.Locale(enyo.g11n._locale.getLanguage() + "_" + a.phoneRegion) || enyo.g11n._formatLocale);
} else if (navigator) {
var b = (navigator.language || navigator.userLanguage).replace(/-/g, "_").toLowerCase();
enyo.g11n._locale = new enyo.g11n.Locale(b), enyo.g11n._formatLocale = enyo.g11n._locale, enyo.g11n._phoneLocale = enyo.g11n._locale;
}
enyo.g11n._locale === undefined && (console.warn("enyo.g11n._init: could not find current locale, so using default of en_us."), enyo.g11n._locale = new enyo.g11n.Locale("en_us")), enyo.g11n._formatLocale === undefined && (console.warn("enyo.g11n._init: could not find current formats locale, so using default of us."), enyo.g11n._formatLocale = new enyo.g11n.Locale("en_us")), enyo.g11n._phoneLocale === undefined && (console.warn("enyo.g11n._init: could not find current phone locale, so defaulting to the same thing as the formats locale."), enyo.g11n._phoneLocale = enyo.g11n._formatLocale), enyo.g11n._sourceLocale === undefined && (enyo.g11n._sourceLocale = new enyo.g11n.Locale("en_us")), enyo.g11n._initialized = !0;
}
}, enyo.g11n.getPlatform = function() {
return enyo.g11n._platform || enyo.g11n._init(), enyo.g11n._platform;
}, enyo.g11n.isEnyoAvailable = function() {
return enyo.g11n._enyoAvailable || enyo.g11n._init(), enyo.g11n._enyoAvailable;
}, enyo.g11n.currentLocale = function() {
return enyo.g11n._locale || enyo.g11n._init(), enyo.g11n._locale;
}, enyo.g11n.formatLocale = function() {
return enyo.g11n._formatLocale || enyo.g11n._init(), enyo.g11n._formatLocale;
}, enyo.g11n.phoneLocale = function() {
return enyo.g11n._phoneLocale || enyo.g11n._init(), enyo.g11n._phoneLocale;
}, enyo.g11n.sourceLocale = function() {
return enyo.g11n._sourceLocale || enyo.g11n._init(), enyo.g11n._sourceLocale;
}, enyo.g11n.setLocale = function(a) {
a && (enyo.g11n._init(), a.uiLocale && (enyo.g11n._locale = new enyo.g11n.Locale(a.uiLocale)), a.formatLocale && (enyo.g11n._formatLocale = new enyo.g11n.Locale(a.formatLocale)), a.phoneLocale && (enyo.g11n._phoneLocale = new enyo.g11n.Locale(a.phoneLocale)), a.sourceLocale && (enyo.g11n._sourceLocale = new enyo.g11n.Locale(a.sourceLocale)), enyo.g11n._enyoAvailable && enyo.reloadG11nResources());
};

// g11n/base/javascript/fmts.js

enyo.g11n.Fmts = function a(a) {
var b;
typeof a == "undefined" || !a.locale ? this.locale = enyo.g11n.formatLocale() : typeof a.locale == "string" ? this.locale = new enyo.g11n.Locale(a.locale) : this.locale = a.locale, this.dateTimeFormatHash = enyo.g11n.Utils.getJsonFile({
root: enyo.g11n.Utils._getEnyoRoot(),
path: "base/formats",
locale: this.locale,
type: "region"
}), this.dateTimeHash = enyo.g11n.Utils.getJsonFile({
root: enyo.g11n.Utils._getEnyoRoot(),
path: "base/datetime_data",
locale: this.locale
}), this.dateTimeHash || (this.dateTimeHash = enyo.g11n.Utils.getJsonFile({
root: enyo.g11n.Utils._getEnyoRoot(),
path: "base/datetime_data",
locale: enyo.g11n.currentLocale()
})), this.dateTimeHash || (this.dateTimeHash = enyo.g11n.Utils.getJsonFile({
root: enyo.g11n.Utils._getEnyoRoot(),
path: "base/datetime_data",
locale: new enyo.g11n.Locale("en_us")
}));
}, enyo.g11n.Fmts.prototype.isAmPm = function() {
return typeof this.twelveHourFormat == "undefined" && (enyo.g11n.getPlatform() === "device" ? this.twelveHourFormat = PalmSystem.timeFormat === "HH12" : this.twelveHourFormat = this.dateTimeFormatHash.is12HourDefault), this.twelveHourFormat;
}, enyo.g11n.Fmts.prototype.isAmPmDefault = function() {
return this.dateTimeFormatHash.is12HourDefault;
}, enyo.g11n.Fmts.prototype.getFirstDayOfWeek = function() {
return this.dateTimeFormatHash.firstDayOfWeek;
}, enyo.g11n.Fmts.prototype.getDateFieldOrder = function() {
return this.dateTimeFormatHash ? this.dateTimeFormatHash.dateFieldOrder : (console.warn("Failed to load date time format hash"), "mdy");
}, enyo.g11n.Fmts.prototype.getTimeFieldOrder = function() {
return this.dateTimeFormatHash ? this.dateTimeFormatHash.timeFieldOrder : (console.warn("Failed to load date time format hash"), "hma");
}, enyo.g11n.Fmts.prototype.getMonthFields = function() {
return this.dateTimeHash ? this.dateTimeHash.medium.month : [ "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec" ];
}, enyo.g11n.Fmts.prototype.getAmCaption = function() {
return this.dateTimeHash ? this.dateTimeHash.am : (console.error("Failed to load dateTimeHash."), "AM");
}, enyo.g11n.Fmts.prototype.getPmCaption = function() {
return this.dateTimeHash ? this.dateTimeHash.pm : (console.error("Failed to load dateTimeHash."), "PM");
}, enyo.g11n.Fmts.prototype.getMeasurementSystem = function() {
return this.dateTimeFormatHash && this.dateTimeFormatHash.measurementSystem || "metric";
}, enyo.g11n.Fmts.prototype.getDefaultPaperSize = function() {
return this.dateTimeFormatHash && this.dateTimeFormatHash.defaultPaperSize || "A4";
}, enyo.g11n.Fmts.prototype.getDefaultPhotoSize = function() {
return this.dateTimeFormatHash && this.dateTimeFormatHash.defaultPhotoSize || "10X15CM";
}, enyo.g11n.Fmts.prototype.getDefaultTimeZone = function() {
return this.dateTimeFormatHash && this.dateTimeFormatHash.defaultTimeZone || "Europe/London";
}, enyo.g11n.Fmts.prototype.isAsianScript = function() {
return this.dateTimeFormatHash && typeof this.dateTimeFormatHash.asianScript != "undefined" ? this.dateTimeFormatHash.asianScript : !1;
}, enyo.g11n.Fmts.prototype.isHanTraditional = function() {
return this.dateTimeFormatHash && typeof this.dateTimeFormatHash.scriptStyle != "undefined" ? this.dateTimeFormatHash.scriptStyle === "traditional" : !1;
}, enyo.g11n.Fmts.prototype.textDirection = function() {
return this.dateTimeFormatHash && this.dateTimeFormatHash.scriptDirection || "ltr";
};

// g11n/base/javascript/locale.js

enyo.g11n.Locale = function a(a) {
var b = a ? a.split(/_/) : [];
return this.locale = a, this.language = b[0] || undefined, this.region = b[1] ? b[1].toLowerCase() : undefined, this.variant = b[2] ? b[2].toLowerCase() : undefined, this;
}, enyo.g11n.Locale.prototype.getLocale = function() {
return this.locale;
}, enyo.g11n.Locale.prototype.getLanguage = function() {
return this.language;
}, enyo.g11n.Locale.prototype.getRegion = function() {
return this.region;
}, enyo.g11n.Locale.prototype.getVariant = function() {
return this.variant;
}, enyo.g11n.Locale.prototype.toString = function() {
return this.locale || (this.locale = this.language + "_" + this.region, this.variant && (this.locale = this.locale + "_" + this.variant)), this.locale;
}, enyo.g11n.Locale.prototype.toISOString = function() {
var a = this.language || "";
return this.region && (a += "_" + this.region.toUpperCase()), this.variant && (a += "_" + this.variant.toUpperCase()), a;
}, enyo.g11n.Locale.prototype.isMatch = function(a) {
return a.language && a.region ? (!this.language || this.language === a.language) && (!this.region || this.region === a.region) : a.language ? !this.language || this.language === a.language : !this.region || this.region === a.region;
}, enyo.g11n.Locale.prototype.equals = function(a) {
return this.language === a.language && this.region === a.region && this.variant === a.variant;
}, enyo.g11n.Locale.prototype.useDefaultLang = function() {
var a, b, c;
this.language || (a = enyo.g11n.Utils.getNonLocaleFile({
root: enyo.g11n.Utils._getEnyoRoot(),
path: "base/formats/defLangs.json"
}), b = a && a[this.region], b || (c = enyo.g11n.currentLocale(), b = c.language), this.language = b || "en", this.locale = this.language + "_" + this.region);
};

// g11n/base/javascript/loadfile.js

enyo.g11n.Utils = enyo.g11n.Utils || function() {}, enyo.g11n.Utils._fileCache = {}, enyo.g11n.Utils._setRoot = function a(a) {
return enyo.g11n.root = a || enyo.g11n.isEnyoAvailable() && enyo.fetchAppRootPath() || ".";
}, enyo.g11n.Utils._getRoot = function() {
return enyo.g11n.root || enyo.g11n.Utils._setRoot();
}, enyo.g11n.Utils._getEnyoRoot = function c(a) {
var b, c = "";
enyo.g11n.isEnyoAvailable() ? b = enyo.makeAbsoluteUrl(window, enyo.path.rewrite("$enyo/g11n")) : a && (c = a);
var d = enyo.g11n.isEnyoAvailable() ? b : "../../../../enyo/framework/source/g11n/";
return c + d;
}, enyo.g11n.Utils._hasVendorResource = function(path) {
    var root = this._getEnyoRoot().replace(/\/+$/, "") + "/";
    if (path.indexOf(root) !== 0) return true;
    if (this._vendorResourceIndex === undefined) {
        this._vendorResourceIndex = null;
        try {
            var response = enyo.xhr.request({url: root + "resource-index.json", sync: true});
            var index = JSON.parse(response.responseText);
            if (Array.isArray(index)) this._vendorResourceIndex = index;
        } catch (e) {}
    }
    return !this._vendorResourceIndex || this._vendorResourceIndex.indexOf(path.slice(root.length)) !== -1;
}, enyo.g11n.Utils._loadFile = function d(a) {
var b, c, d = enyo.g11n.getPlatform();
if (d === "node") try {
this.fs || (this.fs = IMPORTS.require("fs")), c = this.fs.readFileSync(a, "utf8"), c && (b = JSON.parse(c));
} catch (e) {
b = undefined;
} else if (d === "device") try {
c = palmGetResource(a, "const json"), typeof c == "string" ? b = JSON.parse(c) : b = c;
} catch (f) {
b = undefined;
} else try {
if (this._hasVendorResource(a)) b = JSON.parse(enyo.xhr.request({
url: a,
sync: !0
}).responseText);
} catch (g) {}
return b;
}, enyo.g11n.Utils.getNonLocaleFile = function(a) {
var b, c, d;
if (!a || !a.path) return undefined;
a.path.charAt(0) !== "/" ? (c = a.root || this._getRoot(), d = c + "/" + a.path) : d = a.path;
if (enyo.g11n.Utils._fileCache[d] !== undefined) b = enyo.g11n.Utils._fileCache[d].json; else {
b = enyo.g11n.Utils._loadFile(d);
if (a.cache === undefined || a.cache !== !1) enyo.g11n.Utils._fileCache[d] = {
path: d,
json: b,
locale: undefined,
timestamp: new Date
}, this.oldestStamp === undefined && (this.oldestStamp = enyo.g11n.Utils._fileCache[d].timestamp);
}
return b;
}, enyo.g11n.Utils.getJsonFile = function f(a) {
var b, c, d, e, f, g, h, i, j;
if (!a || !a.path || !a.locale) return undefined;
d = a.path.charAt(0) !== "/" ? a.root || this._getRoot() : "", d.slice(-1) !== "/" && (d += "/"), a.path ? (e = a.path, e.slice(-1) !== "/" && (e += "/")) : e = "", e += a.prefix || "", d += e, j = d + (a.locale + "") + ".json";
if (enyo.g11n.Utils._fileCache[j] !== undefined) b = enyo.g11n.Utils._fileCache[j].json; else {
a.merge ? (a.locale.language && (c = d + a.locale.language + ".json", f = this._loadFile(c)), a.locale.region && (c = d + a.locale.language + "_" + a.locale.region + ".json", g = this._loadFile(c), a.locale.language !== a.locale.region && (c = d + a.locale.region + ".json", h = this._loadFile(c))), a.locale.variant && (c = d + a.locale.language + "_" + a.locale.region + "_" + a.locale.variant + ".json", i = this._loadFile(c)), b = this._merge([ f, h, g, i ])) : (c = d + (a.locale + "") + ".json", b = this._loadFile(c), !b && a.type !== "region" && a.locale.language && (c = d + a.locale.language + ".json", b = this._loadFile(c)), !b && a.type !== "language" && a.locale.region && (c = d + a.locale.region + ".json", b = this._loadFile(c)), !b && a.type !== "language" && a.locale.region && (c = d + "_" + a.locale.region + ".json", b = this._loadFile(c)));
if (a.cache === undefined || a.cache !== !1) enyo.g11n.Utils._fileCache[j] = {
path: j,
json: b,
locale: a.locale,
timestamp: new Date
}, this.oldestStamp === undefined && (this.oldestStamp = enyo.g11n.Utils._fileCache[j].timestamp);
}
return b;
}, enyo.g11n.Utils._merge = function(a) {
var b, c, d = {};
for (b = 0, c = a.length; b < c; b++) d = enyo.mixin(d, a[b]);
return d;
}, enyo.g11n.Utils.releaseAllJsonFiles = function h(a, b) {
var c = new Date, d = [], e, f, g, h;
a = a || 6e4;
if (this.oldestStamp !== undefined && this.oldestStamp.getTime() + a < c.getTime()) {
e = c;
for (f in enyo.g11n.Utils._fileCache) f && enyo.g11n.Utils._fileCache[f] && (h = enyo.g11n.Utils._fileCache[f], !h.locale || b || !enyo.g11n.currentLocale().isMatch(h.locale) && !enyo.g11n.formatLocale().isMatch(h.locale) && !enyo.g11n.phoneLocale().isMatch(h.locale) ? h.timestamp.getTime() + a < c.getTime() ? d.push(h.path) : h.timestamp.getTime() < e.getTime() && (e = h.timestamp) : h.timestamp.getTime() < e.getTime() && (e = h.timestamp));
this.oldestStamp = e.getTime() < c.getTime() ? e : undefined;
for (g = 0; g < d.length; g++) enyo.g11n.Utils._fileCache[d[g]] = undefined;
}
return d.length;
}, enyo.g11n.Utils._cacheSize = function() {
var a = 0, b;
for (b in enyo.g11n.Utils._fileCache) enyo.g11n.Utils._fileCache[b] && a++;
return a;
};

// g11n/base/javascript/template.js

enyo.g11n.Template = function(a, b) {
this.template = a, this.pattern = b || /(.?)(#\{(.*?)\})/;
}, enyo.g11n.Template.prototype._evalHelper = function(a, b) {
function f(a) {
return a === undefined || a === null ? "" : a;
}
function g(a, c, d) {
var e = b, g, h;
a = f(a);
if (a === "\\") return c;
g = d.split("."), h = g.shift();
while (e && h) {
e = e[h], h = g.shift();
if (!h) return a + f(e) || a || "";
}
return a || "";
}
var c = [], d = this.pattern, e;
if (!b || !a) return "";
while (a.length) e = a.match(d), e ? (c.push(a.slice(0, e.index)), c.push(g(e[1], e[2], e[3])), a = a.slice(e.index + e[0].length)) : (c.push(a), a = "");
return c.join("");
}, enyo.g11n.Template.prototype.evaluate = function(a) {
return this._evalHelper(this.template, a);
}, enyo.g11n.Template.prototype.formatChoice = function(a, b) {
try {
var c = this.template ? this.template.split("|") : [], d = [], e = [], f = "", g;
b = b || {};
for (g = 0; g < c.length; g++) {
var h = c[g].indexOf("#");
if (h !== -1) {
d[g] = c[g].substring(0, h), e[g] = c[g].substring(h + 1);
if (a == d[g]) return this._evalHelper(e[g], b);
d[g] === "" && (f = e[g]);
}
}
for (g = 0; g < d.length; g++) {
var i = d[g];
if (i) {
var j = i.charAt(i.length - 1), k = parseFloat(i);
if (j === "<" && a < k || j === ">" && a > k) return this._evalHelper(e[g], b);
}
}
return this._evalHelper(f, b);
} catch (l) {
return console.error("formatChoice error : ", l), "";
}
};

// g11n/base/javascript/resources.js

$L = function(a) {
return $L._resources || ($L._resources = new enyo.g11n.Resources), $L._resources.$L(a);
}, $L._resources = null, enyo.g11n.Resources = function(a) {
a && a.root && (this.root = typeof window != "undefined" ? enyo.makeAbsoluteUrl(window, enyo.path.rewrite(a.root)) : a.root), this.root = this.root || enyo.g11n.Utils._getRoot(), this.resourcePath = this.root + "/resources/", a && a.locale ? this.locale = typeof a.locale == "string" ? new enyo.g11n.Locale(a.locale) : a.locale : this.locale = enyo.g11n.currentLocale(), this.$L = this.locale + "" === "en_pl" ? this._pseudo : this._$L, this.localizedResourcePath = this.resourcePath + this.locale.locale + "/", this.languageResourcePath = this.resourcePath + (this.locale.language ? this.locale.language + "/" : ""), this.regionResourcePath = this.languageResourcePath + (this.locale.region ? this.locale.region + "/" : ""), this.carrierResourcePath = this.regionResourcePath + (this.locale.variant ? this.locale.variant + "/" : "");
}, enyo.g11n.Resources.prototype.getResource = function(a) {
var b;
if (this.carrierResourcePath) try {
b = enyo.g11n.Utils.getNonLocaleFile({
path: this.carrierResourcePath + a
});
} catch (c) {
b = undefined;
}
if (!b) try {
b = enyo.g11n.Utils.getNonLocaleFile({
path: this.regionResourcePath + a
});
} catch (d) {
b = undefined;
}
if (!b) try {
b = enyo.g11n.Utils.getNonLocaleFile({
path: this.languageResourcePath + a
});
} catch (e) {
b = undefined;
}
if (!b) try {
b = enyo.g11n.Utils.getNonLocaleFile({
path: this.resourcePath + "en/" + a
});
} catch (f) {
b = undefined;
}
if (!b) try {
b = enyo.g11n.Utils.getNonLocaleFile({
path: this.root + "/" + a
});
} catch (g) {
b = undefined;
}
return b;
}, enyo.g11n.Resources.prototype.$L = function(a) {}, enyo.g11n.Resources.prototype._$L = function(a) {
var b, c;
return a ? this.locale.equals(enyo.g11n.sourceLocale()) ? typeof a == "string" ? a : a.value : (this.strings || this._loadStrings(), typeof a == "string" ? (b = a, c = a) : (b = a.key, c = a.value), this.strings && typeof this.strings[b] != "undefined" ? this.strings[b] : c) : "";
}, enyo.g11n.Resources.prototype._pseudo = function(a) {
var b, c;
if (!a) return "";
c = "";
for (b = 0; b < a.length; b++) if (a.charAt(b) === "#" && b + 1 < a.length && a.charAt(b + 1) === "{") {
while (a.charAt(b) !== "}" && b < a.length) c += a.charAt(b++);
b < a.length && (c += a.charAt(b));
} else if (a.charAt(b) === "<") {
while (a.charAt(b) !== ">" && b < a.length) c += a.charAt(b++);
b < a.length && (c += a.charAt(b));
} else if (a.charAt(b) === "&" && b + 1 < a.length && !enyo.g11n.Char.isSpace(a.charAt(b + 1))) {
while (a.charAt(b) !== ";" && !enyo.g11n.Char.isSpace(a.charAt(b)) && b < a.length) c += a.charAt(b++);
b < a.length && (c += a.charAt(b));
} else c += enyo.g11n.Resources._pseudoMap[a.charAt(b)] || a.charAt(b);
return c;
}, enyo.g11n.Resources.prototype._loadStrings = function() {
this.strings = enyo.g11n.Utils.getJsonFile({
root: this.root,
path: "resources",
locale: this.locale,
merge: !0
}), enyo.g11n.Utils.releaseAllJsonFiles();
}, enyo.g11n.Resources._pseudoMap = {
a: "\u00e1",
e: "\u00e8",
i: "\u00ef",
o: "\u00f5",
u: "\u00fb",
c: "\u00e7",
A: "\u00c5",
E: "\u00cb",
I: "\u00ce",
O: "\u00d5",
U: "\u00db",
C: "\u00c7",
B: "\u00df",
y: "\u00ff",
Y: "\u00dd",
D: "\u010e",
d: "\u0111",
g: "\u011d",
G: "\u011c",
H: "\u0124",
h: "\u0125",
J: "\u0134",
j: "\u0135",
K: "\u0136",
k: "\u0137",
N: "\u00d1",
n: "\u00f1",
S: "\u015e",
s: "\u015f",
T: "\u0164",
t: "\u0165",
W: "\u0174",
w: "\u0175",
Z: "\u0179",
z: "\u017a"
};

// g11n/base/javascript/character.js

enyo.g11n.Char = enyo.g11n.Char || {}, enyo.g11n.Char._strTrans = function a(a, b) {
var c = "", d, e;
for (e = 0; e < a.length; e++) d = b[a.charAt(e)], c += d || a.charAt(e);
return c;
}, enyo.g11n.Char._objectIsEmpty = function(a) {
var b;
for (b in a) return !1;
return !0;
}, enyo.g11n.Char._isIdeoLetter = function(a) {
return a >= 19968 && a <= 40907 || a >= 63744 && a <= 64217 || a >= 13312 && a <= 19893 || a >= 12353 && a <= 12447 || a >= 12449 && a <= 12543 || a >= 65382 && a <= 65437 || a >= 12784 && a <= 12799 || a >= 12549 && a <= 12589 || a >= 12704 && a <= 12727 || a >= 12593 && a <= 12686 || a >= 65440 && a <= 65500 || a >= 44032 && a <= 55203 || a >= 40960 && a <= 42124 || a >= 4352 && a <= 4607 || a >= 43360 && a <= 43388 || a >= 55216 && a <= 55291 ? !0 : !1;
}, enyo.g11n.Char._isIdeoOther = function(a) {
return a >= 42125 && a <= 42191 || a >= 12544 && a <= 12548 || a >= 12590 && a <= 12591 || a >= 64218 && a <= 64255 || a >= 55292 && a <= 55295 || a >= 40908 && a <= 40959 || a >= 43389 && a <= 43391 || a >= 12800 && a <= 13055 || a >= 13056 && a <= 13183 || a >= 13184 && a <= 13311 || a === 12592 || a === 12687 || a === 12448 || a === 12352 || a === 12294 || a === 12348 ? !0 : !1;
}, enyo.g11n.Char.isIdeo = function b(a) {
var b;
return !a || a.length < 1 ? !1 : (b = a.charCodeAt(0), enyo.g11n.Char._isIdeoLetter(b) || enyo.g11n.Char._isIdeoOther(b));
}, enyo.g11n.Char.isPunct = function c(a) {
var b, c;
return !a || a.length < 1 ? !1 : (b = enyo.g11n.Utils.getNonLocaleFile({
root: enyo.g11n.Utils._getEnyoRoot(),
path: "base/character_data/chartype.punct.json"
}), c = b && a.charAt(0) in b, enyo.g11n.Utils.releaseAllJsonFiles(), c);
}, enyo.g11n.Char._space = {
9: 1,
10: 1,
11: 1,
12: 1,
13: 1,
32: 1,
133: 1,
160: 1,
5760: 1,
6158: 1,
8192: 1,
8193: 1,
8194: 1,
8195: 1,
8196: 1,
8197: 1,
8198: 1,
8199: 1,
8200: 1,
8201: 1,
8202: 1,
8232: 1,
8233: 1,
8239: 1,
8287: 1,
12288: 1
}, enyo.g11n.Char.isSpace = function(a) {
var b;
return !a || a.length < 1 ? !1 : (b = a.charCodeAt(0), b in enyo.g11n.Char._space);
}, enyo.g11n.Char.toUpper = function(a, b) {
var c;
if (!a) return undefined;
b || (b = enyo.g11n.currentLocale()), c = enyo.g11n.Utils.getJsonFile({
root: enyo.g11n.Utils._getEnyoRoot(),
path: "base/character_data",
locale: b
});
if (!c || !c.upperMap) c = enyo.g11n.Utils.getJsonFile({
root: enyo.g11n.Utils._getEnyoRoot(),
path: "base/character_data",
locale: new enyo.g11n.Locale("en")
});
return c && c.upperMap !== undefined ? enyo.g11n.Char._strTrans(a, c.upperMap) : (enyo.g11n.Utils.releaseAllJsonFiles(), a);
}, enyo.g11n.Char.isLetter = function(a) {
var b, c, d, e;
return !a || a.length < 1 ? !1 : (b = a.charAt(0), c = a.charCodeAt(0), d = enyo.g11n.Utils.getNonLocaleFile({
root: enyo.g11n.Utils._getEnyoRoot(),
path: "base/character_data/chartype.letter.json"
}), e = d && b in d || enyo.g11n.Char._isIdeoLetter(c), enyo.g11n.Utils.releaseAllJsonFiles(), e);
}, enyo.g11n.Char.getIndexChars = function(a) {
var b, c, d, e, f = [];
a ? typeof a == "string" ? c = new enyo.g11n.Locale(a) : c = a : c = enyo.g11n.currentLocale(), enyo.g11n.Char._resources || (enyo.g11n.Char._resources = {}), enyo.g11n.Char._resources[c.locale] || (enyo.g11n.Char._resources[c.locale] = new enyo.g11n.Resources({
root: enyo.g11n.Utils._getEnyoRoot() + "/base",
locale: c
})), d = enyo.g11n.Char._resources[c.locale], b = enyo.g11n.Char._resources[c.locale].$L({
key: "indexChars",
value: "ABCDEFGHIJKLMNOPQRSTUVWXYZ#"
});
for (e = 0; e < b.length; e++) f.push(b[e]);
return f;
}, enyo.g11n.Char.getBaseString = function(a, b) {
var c, d;
if (!a) return undefined;
b ? typeof b == "string" ? d = new enyo.g11n.Locale(b) : d = b : d = enyo.g11n.currentLocale(), c = enyo.g11n.Utils.getJsonFile({
root: enyo.g11n.Utils._getEnyoRoot(),
path: "base/character_data",
locale: d
});
if (!c || enyo.g11n.Char._objectIsEmpty(c)) c = enyo.g11n.Utils.getJsonFile({
root: enyo.g11n.Utils._getEnyoRoot(),
path: "base/character_data",
locale: new enyo.g11n.Locale("en")
});
return c && c.baseChars !== undefined && (a = enyo.g11n.Char._strTrans(a, c.baseChars)), enyo.g11n.Utils.releaseAllJsonFiles(), a;
};

// g11n/base/javascript/timezone.js

enyo.g11n._TZ = enyo.g11n._TZ || {}, enyo.g11n.TzFmt = function(a) {
return this.setTZ(), a !== undefined && a.TZ !== undefined && this.setCurrentTimeZone(a.TZ), enyo.g11n.Utils.releaseAllJsonFiles(), this;
}, enyo.g11n.TzFmt.prototype = {
toString: function() {
return this.TZ !== undefined ? this.TZ : this._TZ;
},
setTZ: function() {
var a = new Date + "", b = a.indexOf("("), c = a.indexOf(")"), d = a.slice(b + 1, c);
d !== undefined ? this.setCurrentTimeZone(d) : this.setDefaultTimeZone();
},
getCurrentTimeZone: function() {
return this.TZ !== undefined ? this.TZ : this._TZ !== undefined ? this._TZ : "unknown";
},
setCurrentTimeZone: function(a) {
this._TZ = a, this.TZ = a;
},
setDefaultTimeZone: function() {
var a = (new Date + "").match(/\(([A-Z]+)\)/);
this._TZ = a && a[1] || "PST";
}
};

// g11n/base/javascript/datetime.js

enyo.g11n.DateFmt = function(a) {
var b, c, d, e, f;
f = this, f._normalizedComponents = {
date: {
dm: "DM",
md: "DM",
my: "MY",
ym: "MY",
d: "D",
dmy: "",
dym: "",
mdy: "",
myd: "",
ydm: "",
ymd: ""
},
time: {
az: "AZ",
za: "AZ",
a: "A",
z: "Z",
"": ""
},
timeLength: {
"short": "small",
medium: "small",
"long": "big",
full: "big"
}
}, f._normalizeDateTimeFormatComponents = function(a) {
var b = a.dateComponents, c = a.timeComponents, d, e, g, h = a.time;
return a.date && b && (d = f._normalizedComponents.date[b], d === undefined && (console.log("date component error: '" + b + "'"), d = "")), h && c !== undefined && (g = f._normalizedComponents.timeLength[h], g === undefined && (console.log("time format error: " + h), g = "small"), e = f._normalizedComponents.time[c], e === undefined && console.log("time component error: '" + c + "'")), a.dateComponents = d, a.timeComponents = e, a;
}, f._finalDateTimeFormat = function(a, b, c) {
var d = f.dateTimeFormatHash.dateTimeFormat || f.defaultFormats.dateTimeFormat;
return a && b ? f._buildDateTimeFormat(d, "dateTime", {
TIME: b,
DATE: a
}) : b || a || "M/d/yy h:mm a";
}, f._buildDateTimeFormat = function(a, b, c) {
var d, e, g = [], h = f._getTokenizedFormat(a, b), i;
for (d = 0, e = h.length; d < e && h[d] !== undefined; ++d) i = c[h[d]], i ? g.push(i) : g.push(h[d]);
return g.join("");
}, f._getDateFormat = function(a, b) {
var c = f._formatFetch(a, b.dateComponents, "Date");
if (a !== "full" && b.weekday) {
var d = f._formatFetch(b.weekday === !0 ? a : b.weekday, "", "Weekday");
c = f._buildDateTimeFormat(f.dateTimeFormatHash.weekDateFormat || f.defaultFormats.weekDateFormat, "weekDate", {
WEEK: d,
DATE: c
});
}
return c;
}, f._getTimeFormat = function(a, b) {
var c = f._formatFetch(a, "", f.twelveHourFormat ? "Time12" : "Time24");
if (b.timeComponents) {
var d = "time" + b.timeComponents, e = d + "Format";
return f._buildDateTimeFormat(f.dateTimeFormatHash[e] || f.defaultFormats[e], d, {
TIME: c,
AM: "a",
ZONE: "zzz"
});
}
return c;
}, f.ParserChunks = {
full: "('[^']+'|y{2,4}|M{1,4}|d{1,2}|z{1,3}|a|h{1,2}|H{1,2}|k{1,2}|K{1,2}|E{1,4}|m{1,2}|s{1,2}|[^A-Za-z']+)?",
dateTime: "(DATE|TIME|[^A-Za-z]+|'[^']+')?",
weekDate: "(DATE|WEEK|[^A-Za-z]+|'[^']+')?",
timeA: "(TIME|AM|[^A-Za-z]+|'[^']+')?",
timeZ: "(TIME|ZONE|[^A-Za-z]+|'[^']+')?",
timeAZ: "(TIME|AM|ZONE|[^A-Za-z]+|'[^']+')?"
}, f._getTokenizedFormat = function(a, b) {
var c = b && f.ParserChunks[b] || f.ParserChunks.full, d = a.length, e = [], g, h, i = new RegExp(c, "g");
while (d > 0) {
g = i.exec(a)[0], h = g.length;
if (h === 0) return [];
e.push(g), d -= h;
}
return e;
}, f._formatFetch = function(a, b, c, d) {
switch (a) {
case "short":
case "medium":
case "long":
case "full":
case "small":
case "big":
case "default":
return f.dateTimeFormatHash[a + (b || "") + c];
default:
return a;
}
}, f._dayOffset = function(a, b) {
var c;
return b = f._roundToMidnight(b), a = f._roundToMidnight(a), c = (a.getTime() - b.getTime()) / 864e5, c;
}, f._roundToMidnight = function(a) {
var b = a.getTime(), c = new Date;
return c.setTime(b), c.setHours(0), c.setMinutes(0), c.setSeconds(0), c.setMilliseconds(0), c;
}, f.inputParams = a, typeof a == "undefined" || !a.locale ? b = enyo.g11n.formatLocale() : typeof a.locale == "string" ? b = new enyo.g11n.Locale(a.locale) : b = a.locale, b.language || b.useDefaultLang(), this.locale = b, typeof a == "string" ? f.formatType = a : typeof a == "undefined" ? (a = {
format: "short"
}, f.formatType = a.format) : f.formatType = a.format, !f.formatType && !a.time && !a.date && (a ? a.format = "short" : a = {
format: "short"
}, f.formatType = "short"), f.dateTimeHash = enyo.g11n.Utils.getJsonFile({
root: enyo.g11n.Utils._getEnyoRoot(),
path: "base/datetime_data",
locale: b,
type: "language"
}), f.dateTimeHash || (f.dateTimeHash = enyo.g11n.Utils.getJsonFile({
root: enyo.g11n.Utils._getEnyoRoot(),
path: "base/datetime_data",
locale: new enyo.g11n.Locale("en_us")
})), f.dateTimeFormatHash = enyo.g11n.Utils.getJsonFile({
root: enyo.g11n.Utils._getEnyoRoot(),
path: "base/formats",
locale: b,
type: "region"
}), f.rb = new enyo.g11n.Resources({
root: enyo.g11n.Utils._getEnyoRoot() + "/base",
locale: b
}), typeof a == "undefined" || typeof a.twelveHourFormat == "undefined" ? typeof PalmSystem != "undefined" ? f.twelveHourFormat = PalmSystem.timeFormat === "HH12" : f.twelveHourFormat = f.dateTimeFormatHash.is12HourDefault : f.twelveHourFormat = a.twelveHourFormat;
if (f.formatType) switch (f.formatType) {
case "short":
case "medium":
case "long":
case "full":
case "default":
f.partsLength = f.formatType, e = f._finalDateTimeFormat(f._getDateFormat(f.formatType, a), f._getTimeFormat(f.formatType, a), a);
break;
default:
e = f.formatType;
} else a = f._normalizeDateTimeFormatComponents(a), a.time && (d = f._getTimeFormat(a.time, a), f.partsLength = a.time), a.date && (c = f._getDateFormat(a.date, a), f.partsLength = a.date), e = f._finalDateTimeFormat(c, d, a);
f.tokenized = f._getTokenizedFormat(e), f.partsLength || (f.partsLength = "full");
}, enyo.g11n.DateFmt.prototype.toString = function() {
return this.tokenized.join("");
}, enyo.g11n.DateFmt.prototype.isAmPm = function() {
return this.twelveHourFormat;
}, enyo.g11n.DateFmt.prototype.isAmPmDefault = function() {
return this.dateTimeFormatHash.is12HourDefault;
}, enyo.g11n.DateFmt.prototype.getFirstDayOfWeek = function() {
return this.dateTimeHash.firstDayOfWeek;
}, enyo.g11n.DateFmt.prototype._format = function(a, b) {
var c = this, d, e = [], f, g, h, i, j, k, l, m;
l = c.dateTimeHash;
for (j = 0, k = b.length; j < k && b[j] !== undefined; j++) {
switch (b[j]) {
case "yy":
f = "", e.push((a.getFullYear() + "").substring(2));
break;
case "yyyy":
f = "", e.push(a.getFullYear());
break;
case "MMMM":
f = "long", g = "month", h = a.getMonth();
break;
case "MMM":
f = "medium", g = "month", h = a.getMonth();
break;
case "MM":
f = "short", g = "month", h = a.getMonth();
break;
case "M":
f = "single", g = "month", h = a.getMonth();
break;
case "dd":
f = "short", g = "date", h = a.getDate() - 1;
break;
case "d":
f = "single", g = "date", h = a.getDate() - 1;
break;
case "zzz":
f = "", typeof c.timezoneFmt == "undefined" && (typeof c.inputParams == "undefined" || typeof c.inputParams.TZ == "undefined" ? c.timezoneFmt = new enyo.g11n.TzFmt : c.timezoneFmt = new enyo.g11n.TzFmt(c.inputParams)), i = c.timezoneFmt.getCurrentTimeZone(), e.push(i);
break;
case "a":
f = "", a.getHours() > 11 ? e.push(l.pm) : e.push(l.am);
break;
case "K":
f = "", e.push(a.getHours() % 12);
break;
case "KK":
f = "", d = a.getHours() % 12, e.push(d < 10 ? "0" + ("" + d) : d);
break;
case "h":
f = "", d = a.getHours() % 12, e.push(d === 0 ? 12 : d);
break;
case "hh":
f = "", d = a.getHours() % 12, e.push(d === 0 ? 12 : d < 10 ? "0" + ("" + d) : d);
break;
case "H":
f = "", e.push(a.getHours());
break;
case "HH":
f = "", d = a.getHours(), e.push(d < 10 ? "0" + ("" + d) : d);
break;
case "k":
f = "", d = a.getHours() % 12, e.push(d === 0 ? 12 : d);
break;
case "kk":
f = "", d = a.getHours() % 12, e.push(d === 0 ? 12 : d < 10 ? "0" + ("" + d) : d);
break;
case "EEEE":
f = "long", g = "day", h = a.getDay();
break;
case "EEE":
f = "medium", g = "day", h = a.getDay();
break;
case "EE":
f = "short", g = "day", h = a.getDay();
break;
case "E":
f = "single", g = "day", h = a.getDay();
break;
case "mm":
case "m":
f = "";
var n = a.getMinutes();
e.push(n < 10 ? "0" + ("" + n) : n);
break;
case "ss":
case "s":
f = "";
var o = a.getSeconds();
e.push(o < 10 ? "0" + ("" + o) : o);
break;
default:
m = /'([A-Za-z]+)'/.exec(b[j]), f = "", m ? e.push(m[1]) : e.push(b[j]);
}
f && e.push(l[f][g][h]);
}
return e.join("");
}, enyo.g11n.DateFmt.prototype.format = function(a) {
var b = this;
return typeof a != "object" || b.tokenized === null ? (console.warn("DateFmt.format: no date to format or no format loaded"), undefined) : this._format(a, b.tokenized);
}, enyo.g11n.DateFmt.prototype.formatRelativeDate = function(a, b) {
var c, d, e, f, g = this;
if (typeof a != "object") return undefined;
typeof b == "undefined" ? (d = !1, c = new Date) : (typeof b.referenceDate != "undefined" ? c = b.referenceDate : c = new Date, typeof b.verbosity != "undefined" ? d = b.verbosity : d = !1), f = g._dayOffset(c, a);
switch (f) {
case 0:
return g.dateTimeHash.relative.today;
case 1:
return g.dateTimeHash.relative.yesterday;
case -1:
return g.dateTimeHash.relative.tomorrow;
default:
if (f < 7) return g.dateTimeHash.long.day[a.getDay()];
if (f < 30) {
if (d) {
e = new enyo.g11n.Template(g.dateTimeHash.relative.thisMonth);
var h = Math.floor(f / 7);
return e.formatChoice(h, {
num: h
});
}
return g.format(a);
}
if (f < 365) {
if (d) {
e = new enyo.g11n.Template(g.dateTimeHash.relative.thisYear);
var i = Math.floor(f / 30);
return e.formatChoice(i, {
num: i
});
}
return g.format(a);
}
return g.format(a);
}
}, enyo.g11n.DateFmt.prototype.formatRange = function(a, b) {
var c, d, e, f, g, h, i, j, k = this.partsLength || "medium", l = this.dateTimeHash, m = this.dateTimeFormatHash;
return !a && !b ? "" : !a || !b ? this.format(a || b) : (b.getTime() < a.getTime() && (c = b, b = a, a = c), i = new Date(a.getTime()), i.setHours(0), i.setMinutes(0), i.setSeconds(0), i.setMilliseconds(0), j = new Date(b.getTime()), j.setHours(0), j.setMinutes(0), j.setSeconds(0), j.setMilliseconds(0), j.getTime() - i.getTime() === 864e5 ? (f = "shortTime" + (this.twelveHourFormat ? "12" : "24"), d = this._getTokenizedFormat(m[f]), f = k + "Date", e = this._getTokenizedFormat(m[f]), h = new enyo.g11n.Template(this.rb.$L({
key: "dateRangeConsecutiveDays",
value: "#{startDate} #{startTime} - #{endDate} #{endTime}"
})), h.evaluate({
startTime: this._format(a, d),
endTime: this._format(b, d),
startDate: this._format(a, e),
endDate: this._format(b, e)
})) : a.getYear() === b.getYear() ? (g = k === "short" || k === "single" ? (a.getFullYear() + "").substring(2) : a.getFullYear(), a.getMonth() === b.getMonth() ? a.getDate() === b.getDate() ? (f = "shortTime" + (this.twelveHourFormat ? "12" : "24"), d = this._getTokenizedFormat(m[f]), f = k + "Date", e = this._getTokenizedFormat(m[f]), h = new enyo.g11n.Template(this.rb.$L({
key: "dateRangeWithinDay",
value: "#{startTime}-#{endTime}, #{date}"
})), h.evaluate({
startTime: this._format(a, d),
endTime: this._format(b, d),
date: this._format(a, e)
})) : (f = k + "DDate", e = this._getTokenizedFormat(m[f]), h = new enyo.g11n.Template(this.rb.$L({
key: "dateRangeWithinMonth",
value: "#{month} #{startDate}-#{endDate}, #{year}"
})), h.evaluate({
month: l[k].month[a.getMonth()],
startDate: this._format(a, e),
endDate: this._format(b, e),
year: g
})) : (k === "full" ? k = "long" : k === "single" && (k = "short"), f = k + "DMDate", e = this._getTokenizedFormat(m[f]), h = new enyo.g11n.Template(this.rb.$L({
key: "dateRangeWithinYear",
value: "#{start} - #{end}, #{year}"
})), h.evaluate({
start: this._format(a, e),
end: this._format(b, e),
year: g
}))) : b.getYear() - a.getYear() < 2 ? (f = k + "Date", e = this._getTokenizedFormat(m[f]), h = new enyo.g11n.Template(this.rb.$L({
key: "dateRangeWithinConsecutiveYears",
value: "#{start} - #{end}"
})), h.evaluate({
start: this._format(a, e),
end: this._format(b, e)
})) : (k === "full" ? k = "long" : k === "single" && (k = "short"), f = k + "MYDate", e = this._getTokenizedFormat(m[f]), h = new enyo.g11n.Template(this.rb.$L({
key: "dateRangeMultipleYears",
value: "#{startMonthYear} - #{endMonthYear}"
})), h.evaluate({
startMonthYear: this._format(a, e),
endMonthYear: this._format(b, e)
})));
};

// g11n/base/javascript/numberfmt.js

enyo.g11n.NumberFmt = function(a) {
var b, c, d, e, f, g, h;
typeof a == "number" ? this.fractionDigits = a : a && typeof a.fractionDigits == "number" && (this.fractionDigits = a.fractionDigits), !a || !a.locale ? this.locale = enyo.g11n.formatLocale() : typeof a.locale == "string" ? this.locale = new enyo.g11n.Locale(a.locale) : this.locale = a.locale, this.style = a && a.style || "number", b = enyo.g11n.Utils.getJsonFile({
root: enyo.g11n.Utils._getEnyoRoot(),
path: "base/formats",
locale: this.locale,
type: "region"
}), this.style === "currency" && (d = a && a.currency || b && b.currency && b.currency.name, d ? (d = d.toUpperCase(), this.currencyStyle = a && a.currencyStyle === "iso" ? "iso" : "common", c = enyo.g11n.Utils.getNonLocaleFile({
root: enyo.g11n.Utils._getEnyoRoot(),
path: "base/number_data/iso4217.json"
}), c ? (e = c[d], e || (f = new enyo.g11n.Locale(d), h = enyo.g11n.Utils.getJsonFile({
root: enyo.g11n.Utils._getEnyoRoot(),
path: "base/formats",
locale: f,
type: "region"
}), h && (d = h.currency && h.currency.name, e = c[d])), e || (d = b && b.currency && b.currency.name, e = c[d]), e ? (this.sign = this.currencyStyle !== "iso" ? e.sign : d, this.fractionDigits = a && typeof a.fractionDigits == "number" ? a.fractionDigits : e.digits) : this.style = "number") : (d = b && b.currency && b.currency.name, this.sign = d)) : (d = b && b.currency && b.currency.name, this.sign = d), d ? (g = b && b.currency && b.currency[this.currencyStyle] || "#{sign} #{amt}", this.currencyTemplate = new enyo.g11n.Template(g)) : this.style = "number"), b ? (this.decimal = b.numberDecimal || ".", this.divider = b.numberDivider || ",", b.dividerIndex ? b.dividerIndex === 4 ? this.numberGroupRegex = /(\d+)(\d{4})/ : this.numberGroupRegex = /(\d+)(\d{3})/ : this.numberGroupRegex = /(\d+)(\d{3})/, this.percentageSpace = b.percentageSpace) : (this.decimal = ".", this.divider = ",", this.numberGroupRegex = /(\d+)(\d{3})/, this.percentageSpace = !1), this.numberGroupRegex.compile(this.numberGroupRegex), enyo.g11n.Utils.releaseAllJsonFiles();
}, enyo.g11n.NumberFmt.prototype.format = function(a) {
try {
var b, c, d, e;
typeof a == "string" && (a = parseFloat(a));
if (isNaN(a)) return undefined;
typeof this.fractionDigits != "undefined" ? b = a.toFixed(this.fractionDigits) : b = a + "", c = b.split("."), d = c[0];
while (this.divider && this.numberGroupRegex.test(d)) d = d.replace(this.numberGroupRegex, "$1" + this.divider + "$2");
return c[0] = d, e = c.join(this.decimal), this.style === "currency" && this.currencyTemplate ? e = this.currencyTemplate.evaluate({
amt: e,
sign: this.sign
}) : this.style === "percent" && (e += this.percentageSpace ? " %" : "%"), e;
} catch (f) {
return console.log("formatNumber error : " + f), (a || "0") + "." + (this.fractionDigits || "");
}
};

// g11n/base/javascript/duration.js

enyo.g11n.DurationFmt = function(a) {
typeof a == "undefined" ? (this.locale = enyo.g11n.formatLocale(), this.style = "short") : (a.locale ? typeof a.locale == "string" ? this.locale = new enyo.g11n.Locale(a.locale) : this.locale = a.locale : this.locale = enyo.g11n.formatLocale(), a.style ? (this.style = a.style, this.style !== "short" && this.style !== "medium" && this.style !== "long" && this.style !== "full" && (this.style = "short")) : this.style = "short"), this.rb = new enyo.g11n.Resources({
root: enyo.g11n.Utils._getEnyoRoot() + "/base",
locale: this.locale
}), this.style === "short" ? this.parts = {
years: new enyo.g11n.Template(this.rb.$L({
key: "yearsFormatShort",
value: "##{num}y"
})),
months: new enyo.g11n.Template(this.rb.$L({
key: "monthsFormatShort",
value: "##{num}m"
})),
weeks: new enyo.g11n.Template(this.rb.$L({
key: "weeksFormatShort",
value: "##{num}w"
})),
days: new enyo.g11n.Template(this.rb.$L({
key: "daysFormatShort",
value: "##{num}d"
})),
hours: new enyo.g11n.Template(this.rb.$L({
key: "hoursFormatShort",
value: "##{num}"
})),
minutes: new enyo.g11n.Template(this.rb.$L({
key: "minutesFormatShort",
value: "##{num}"
})),
seconds: new enyo.g11n.Template(this.rb.$L({
key: "secondsFormatShort",
value: "##{num}"
})),
separator: this.rb.$L({
key: "separatorShort",
value: " "
}),
dateTimeSeparator: this.rb.$L({
key: "dateTimeSeparatorShort",
value: " "
}),
longTimeFormat: new enyo.g11n.Template(this.rb.$L({
key: "longTimeFormatShort",
value: "#{hours}:#{minutes}:#{seconds}"
})),
shortTimeFormat: new enyo.g11n.Template(this.rb.$L({
key: "shortTimeFormatShort",
value: "#{minutes}:#{seconds}"
})),
finalSeparator: ""
} : this.style === "medium" ? this.parts = {
years: new enyo.g11n.Template(this.rb.$L({
key: "yearsFormatMedium",
value: "##{num} yr"
})),
months: new enyo.g11n.Template(this.rb.$L({
key: "monthsFormatMedium",
value: "##{num} mo"
})),
weeks: new enyo.g11n.Template(this.rb.$L({
key: "weeksFormatMedium",
value: "##{num} wk"
})),
days: new enyo.g11n.Template(this.rb.$L({
key: "daysFormatMedium",
value: "##{num} dy"
})),
hours: new enyo.g11n.Template(this.rb.$L({
key: "hoursFormatMedium",
value: "##{num}"
})),
minutes: new enyo.g11n.Template(this.rb.$L({
key: "minutesFormatMedium",
value: "##{num}"
})),
seconds: new enyo.g11n.Template(this.rb.$L({
key: "secondsFormatMedium",
value: "##{num}"
})),
separator: this.rb.$L({
key: "separatorMedium",
value: " "
}),
dateTimeSeparator: this.rb.$L({
key: "dateTimeSeparatorMedium",
value: " "
}),
longTimeFormat: new enyo.g11n.Template(this.rb.$L({
key: "longTimeFormatMedium",
value: "#{hours}:#{minutes}:#{seconds}"
})),
shortTimeFormat: new enyo.g11n.Template(this.rb.$L({
key: "shortTimeFormatMedium",
value: "#{minutes}:#{seconds}"
})),
finalSeparator: ""
} : this.style === "long" ? this.parts = {
years: new enyo.g11n.Template(this.rb.$L({
key: "yearsFormatLong",
value: "1#1 yr|1>##{num} yrs"
})),
months: new enyo.g11n.Template(this.rb.$L({
key: "monthsFormatLong",
value: "1#1 mon|1>##{num} mos"
})),
weeks: new enyo.g11n.Template(this.rb.$L({
key: "weeksFormatLong",
value: "1#1 wk|1>##{num} wks"
})),
days: new enyo.g11n.Template(this.rb.$L({
key: "daysFormatLong",
value: "1#1 day|1>##{num} dys"
})),
hours: new enyo.g11n.Template(this.rb.$L({
key: "hoursFormatLong",
value: "0#|1#1 hr|1>##{num} hrs"
})),
minutes: new enyo.g11n.Template(this.rb.$L({
key: "minutesFormatLong",
value: "0#|1#1 min|1>##{num} min"
})),
seconds: new enyo.g11n.Template(this.rb.$L({
key: "secondsFormatLong",
value: "0#|1#1 sec|1>##{num} sec"
})),
separator: this.rb.$L({
key: "separatorLong",
value: " "
}),
dateTimeSeparator: this.rb.$L({
key: "dateTimeSeparatorLong",
value: " "
}),
longTimeFormat: "",
shortTimeFormat: "",
finalSeparator: ""
} : this.style === "full" && (this.parts = {
years: new enyo.g11n.Template(this.rb.$L({
key: "yearsFormatFull",
value: "1#1 year|1>##{num} years"
})),
months: new enyo.g11n.Template(this.rb.$L({
key: "monthsFormatFull",
value: "1#1 month|1>##{num} months"
})),
weeks: new enyo.g11n.Template(this.rb.$L({
key: "weeksFormatFull",
value: "1#1 week|1>##{num} weeks"
})),
days: new enyo.g11n.Template(this.rb.$L({
key: "daysFormatFull",
value: "1#1 day|1>##{num} days"
})),
hours: new enyo.g11n.Template(this.rb.$L({
key: "hoursFormatFull",
value: "0#|1#1 hour|1>##{num} hours"
})),
minutes: new enyo.g11n.Template(this.rb.$L({
key: "minutesFormatFull",
value: "0#|1#1 minute|1>##{num} minutes"
})),
seconds: new enyo.g11n.Template(this.rb.$L({
key: "secondsFormatFull",
value: "0#|1#1 second|1>##{num} seconds"
})),
separator: this.rb.$L({
key: "separatorFull",
value: ", "
}),
dateTimeSeparator: this.rb.$L({
key: "dateTimeSeparatorFull",
value: ", "
}),
longTimeFormat: "",
shortTimeFormat: "",
finalSeparator: this.rb.$L({
key: "finalSeparatorFull",
value: " and "
})
}), this.dateParts = [ "years", "months", "weeks", "days" ], this.timeParts = [ "hours", "minutes", "seconds" ];
}, enyo.g11n.DurationFmt.prototype.format = function(a) {
var b = [], c = [], d, e, f, g;
if (!a || enyo.g11n.Char._objectIsEmpty(a)) return "";
for (e = 0; e < this.dateParts.length; e++) f = a[this.dateParts[e]] || 0, f > 0 && (g = this.parts[this.dateParts[e]].formatChoice(f, {
num: f
}), g && g.length > 0 && (b.length > 0 && b.push(this.parts.separator), b.push(g)));
if (this.style === "long" || this.style === "full") for (e = 0; e < this.timeParts.length; e++) f = a[this.timeParts[e]] || 0, f > 0 && (g = this.parts[this.timeParts[e]].formatChoice(f, {
num: f
}), g && g.length > 0 && (c.length > 0 && c.push(this.parts.separator), c.push(g))); else {
var h = {}, i = a.hours ? this.parts.longTimeFormat : this.parts.shortTimeFormat;
for (e = 0; e < this.timeParts.length; e++) {
f = a[this.timeParts[e]] || 0;
if (f < 10) switch (this.timeParts[e]) {
case "minutes":
a.hours && (f = "0" + f);
break;
case "seconds":
f = "0" + f;
break;
case "hours":
}
g = this.parts[this.timeParts[e]].formatChoice(f, {
num: f
}), g && g.length > 0 && (h[this.timeParts[e]] = g);
}
c.push(i.evaluate(h));
}
d = b, d.length > 0 && c.length > 0 && d.push(this.parts.dateTimeSeparator);
for (e = 0; e < c.length; e++) d.push(c[e]);
return d.length > 2 && this.style === "full" && (d[d.length - 2] = this.parts.finalSeparator), d.join("") || "";
};

// dom/dom.js

enyo.requiresWindow = function(a) {
a();
}, enyo.byId = function(a, b) {
return typeof a == "string" ? (b || document).getElementById(a) : a;
}, enyo.fixEvent = function(a) {
var b = a || window.event;
return b.target || (b.target = b.srcElement), b.handled = enyo._stopEvent, b;
}, enyo._stopEvent = function() {
enyo.stopEvent(this);
}, enyo.stopEvent = function(a) {
a.stopPropagation ? (a.stopPropagation(), a.preventDefault()) : (a.keyCode = 0, a.cancelBubble = !0, a.returnValue = !1);
}, enyo.makeElement = function(a, b) {
var c = document.createElement(a);
for (var d in b) c[d] = b[d];
return c;
}, enyo.loadSheet = function(a) {
document.head.appendChild(enyo.makeElement("link", {
rel: "stylesheet",
type: "text/css",
href: a
}));
}, enyo.loadScript = function(a) {
document.head.appendChild(enyo.makeElement("script", {
type: "text/javascript",
src: a
}));
}, enyo.getCookie = function(a) {
var b = document.cookie.match(new RegExp("(?:^|; )" + a + "=([^;]*)"));
return b ? decodeURIComponent(b[1]) : undefined;
}, enyo.setCookie = function(a, b, c) {
var d = a + "=" + encodeURIComponent(b), e = c || {}, f = e.expires;
if (typeof f == "number") {
var g = new Date;
g.setTime(g.getTime() + f * 24 * 60 * 60 * 1e3), f = g;
}
f && f.toUTCString && (e.expires = f.toUTCString());
var h, i;
for (h in e) d += "; " + h, i = e[h], i !== !0 && (d += "=" + i);
document.cookie = d;
}, enyo.dom = {
getComputedStyle: function(a) {
return window.getComputedStyle(a, null);
},
getComputedStyleValue: function(a, b, c) {
var d = c || this.getComputedStyle(a);
return d.getPropertyValue(b);
},
calcBorderExtents: function(a) {
var b = this.getComputedStyle(a, null);
return b && {
t: parseInt(b.getPropertyValue("border-top-width")),
r: parseInt(b.getPropertyValue("border-right-width")),
b: parseInt(b.getPropertyValue("border-bottom-width")),
l: parseInt(b.getPropertyValue("border-left-width"))
};
},
calcMarginExtents: function(a) {
var b = this.getComputedStyle(a, null);
return b && {
t: parseInt(b.getPropertyValue("margin-top")),
r: parseInt(b.getPropertyValue("margin-right")),
b: parseInt(b.getPropertyValue("margin-bottom")),
l: parseInt(b.getPropertyValue("margin-left"))
};
},
calcNodeOffset: function(a, b) {
var c = a && a.getBoundingClientRect();
c = c ? {
top: c.top,
right: c.right,
bottom: c.bottom,
left: c.left
} : {};
if (b) {
var d = b && b.getBoundingClientRect();
d && (c.left -= d.left, c.right -= d.left, c.top -= d.top, c.bottom -= d.top);
}
return c;
},
findTarget: function(a, b, c) {
console.log("===== findTarget ====");
var d = a;
while (d.parent) d = d.parent;
return this._findTarget(d.hasNode(), b, c);
},
_findTarget: function(a, b, c) {
var d = a;
if (d.style) {
var e = this.calcNodeOffset(d), f = b - e.left, g = c - e.top;
if (f > 0 && g > 0 && f <= d.offsetWidth && g <= d.offsetHeight) {
console.log("IN: " + d.id + " -> [" + f + "," + g + " in " + d.offsetWidth + "x" + d.offsetHeight + "] (children: " + d.childNodes.length + ")");
for (var h = 0, i = d.childNodes, j; j = i[h]; h++) {
var k = this._findTarget(j, b, c);
if (k) return k;
}
return console.log("returning target " + d.id), d;
}
console.log("(not in " + d.id + ") -> [" + f + "," + g + " in " + d.offsetWidth + "x" + d.offsetHeight + "]"), console.log(b, c, e.left, e.top);
} else console.log("not HTML node");
},
setClipboard: function(a) {
this._clipboardTextArea || (this._clipboardTextArea = enyo.makeElement("textarea")), this._clipboardTextArea.value = a, document.body.appendChild(this._clipboardTextArea), enyo.keyboard.suspend(), this._clipboardTextArea.select(), document.execCommand("cut"), this._clipboardTextArea.blur(), enyo.keyboard.resume(), document.body.removeChild(this._clipboardTextArea);
},
getClipboard: function(a) {
this._clipboardTextArea || (this._clipboardTextArea = enyo.makeElement("textarea")), this._clipboardTextArea.value = "", document.body.appendChild(this._clipboardTextArea), enyo.keyboard.suspend(), this._clipboardTextArea.select(), window.PalmSystem ? PalmSystem.paste() : document.execCommand("paste"), enyo.asyncMethod(this, function() {
a(this._clipboardTextArea.value), this._clipboardTextArea.blur(), enyo.keyboard.resume(), document.body.removeChild(this._clipboardTextArea);
});
}
};

// dom/util.js

//* @public

/**
	Populates a string template with data values.

	Returns a copy of _inText_, with macros defined by _inPattern_ replaced by
	named values in _inMap_.

	_inPattern_ may be omitted, in which case the default macro pattern is used. 
	The default pattern matches macros of the form

		{$name}

	Example:

		// returns "My name is Barney."
		enyo.macroize("My name is {$name}.", {name: "Barney"});

	Dot notation is supported, like so:

		var info = {
			product_0: {
				name: "Gizmo"
				weight: 3
			}
		}
		// returns "Each Gizmo weighs 3 pounds."
		enyo.macroize("Each {$product_0.name} weighs {$product_0.weight} pounds.", info);
*/
enyo.macroize = function(inText, inMap, inPattern) {
	var v, working, result = inText, pattern = inPattern || enyo.macroize.pattern;
	var fn = function(macro, name) {
		working = true;
		v = enyo.getObject(name, false, inMap);
		//v = inMap[name];
		return (v === undefined || v === null) ? "{$" + name + "}" : v;
	};
	var prevent = 0;
	do {
		working = false;
		result = result.replace(pattern, fn);
	// if iterating more than 100 times, we assume a recursion (we should throw probably)
	} while (working && (prevent++ < 100));
	return result;
};

//* @protected

// matches macros of form {$name}
enyo.macroize.pattern = /{\$([^{}]*)}/g;

enyo.easing = {
	cubicIn: function(n) {
		return Math.pow(n, 3);
	},
	cubicOut: function(n) {
		return Math.pow(n - 1, 3) + 1;
	},
	expoOut: function(n) {
		return (n == 1) ? 1 : (-1 * Math.pow(2, -10 * n) + 1);
	},
	quadInOut: function(n){
		n = n * 2;
		if(n < 1){ return Math.pow(n, 2) / 2; }
		return -1 * ((--n) * (n - 2) - 1) / 2;
	},
	linear: function(n) {
		return n;
	}
};

enyo.easedLerp = function(inT0, inDuration, inEasing) {
	var lerp = (new Date().getTime() - inT0) / inDuration;
	return lerp >= 1 ? 1 : inEasing(lerp);
};

//* @public

/**
	Takes a name/value mapping object and returns a string representing
	a URL-encoded version of that object.
	
	Example:

		{
			username: "foo",
			password: "bar"
		}
		
		"username=foo&password=bar"
*/
enyo.objectToQuery = function(/*Object*/ map) {
	var enc = encodeURIComponent;
	var pairs = [];
	var backstop = {};
	for (var name in map){
		var value = map[name];
		if (value != backstop[name]) {
			var assign = enc(name) + "=";
			if (enyo.isArray(value)) {
				for (var i=0; i < value.length; i++) {
					pairs.push(assign + enc(value[i]));
				}
			} else {
				pairs.push(assign + enc(value));
			}
		}
	}
	return pairs.join("&");
};

//* Generates a random integer greater than or equal to zero, but less than _inRange_.
enyo.irand = function(inRange) {
	return Math.floor(Math.random() * inRange);
};

/**
	Calls named method _inMethod_ (String) on _inObject_ with optional arguments _inArguments_ (Array), if the object and method exist.

		enyo.call(window.Worker, "doWork", [3, "foo"]);
*/
enyo.call = function(inObject, inMethod, inArguments) {
	if (inObject && inMethod) {
		var fn = inObject[inMethod];
		if (fn && fn.apply) {
			return fn.apply(inObject, inArguments || []);
		}
	}
};

/**
	Calls method _inMethod_ on _inScope_ asynchronously.  Uses
	_window.setTimeout_	with minimum delay, usually around 10ms.

	Additional arguments are passed directly to _inMethod_.
*/
enyo.asyncMethod = function(inScope, inMethod/*, inArgs*/) {
	return setTimeout(enyo.bind.apply(enyo, arguments), 1);
};

/**
	Calls method _inMethod_ on _inScope_ asynchronously.  Uses 
	_window.postMessage()_ if possible to get shortest possible delay.

	Additional arguments are passed directly to _inMethod_.
*/
enyo.nextTick = function(inScope, inMethod/*, inArgs*/) {
	return setTimeout(enyo.bind.apply(enyo, arguments), 1);
};

/* alternative implementation with lower latency if browser supports window.postMessage */
if (window.postMessage) {
	(function() {
		var methodQueue = [];

		function nextTick(inScope, inFn/*, inArgs*/) {
			methodQueue.push(enyo.bind.apply(enyo, arguments));
			window.postMessage("~~~enyo-nextTick~~~", "*");
		}
		
		function handleMessage(event) {
			if (event.source === window && event.data === "~~~enyo-nextTick~~~") {
				if (event.stopPropagation) { event.stopPropagation(); }
				(methodQueue.shift())();
			}
		}

		enyo.nextTick = nextTick;
		enyo.requiresWindow(function() {
				window.addEventListener('message', handleMessage, true);
			});
	})();
}

/**
	Invokes function _inJob_ after _inWait_ milliseconds have elapsed since the
	last time _inJobName_ was referenced.

	Jobs can be used to throttle behaviors. If some event can occur once or multiple
	times, but we want a response to occur only once every so many seconds, we can use a job.

		onscroll: function() {
			// updateThumb will be called but only when 1s has elapsed since the 
			// last onscroll
			enyo.job("updateThumb", enyo.bind(this, "updateThumb"), 1000);
		}
*/
enyo.job = function(inJobName, inJob, inWait) {
	enyo.job.stop(inJobName);
	enyo.job._jobs[inJobName] = setTimeout(function() {
		enyo.job.stop(inJobName);
		inJob();
	}, inWait);
};

/**
	Cancels the named job, if it has not already fired.
*/
enyo.job.stop = function(inJobName) {
	if (enyo.job._jobs[inJobName]) {
		clearTimeout(enyo.job._jobs[inJobName]);
		delete enyo.job._jobs[inJobName];
	}
};

// Match request and cancel implementations; prefer standard browser APIs.
(function(){
	var request=window.requestAnimationFrame||window.webkitRequestAnimationFrame;
	var cancel=window.cancelAnimationFrame||window.webkitCancelAnimationFrame||window.webkitCancelRequestAnimationFrame;
	if(request&&cancel){
		enyo.requestAnimationFrame=function(callback,node){return request.call(window,callback,node);};
		enyo.cancelRequestAnimationFrame=function(id){if(id!=null)cancel.call(window,id);};
	}else{
		enyo.requestAnimationFrame=function(callback){return window.setTimeout(callback,Math.round(1000/60));};
		enyo.cancelRequestAnimationFrame=function(id){if(id!=null)window.clearTimeout(id);};
	}
})();


//* @public
/**
	Start a timer with the given name
*/
enyo.time = function(inName) {
	enyo.time.timers[inName] = new Date().getTime();
	enyo.time.lastTimer = inName;
};

/**
	Ends a timer with the given name and returns the number of milliseconds elapsed.
*/
enyo.timeEnd = function(inName) {
	var n = inName || enyo.time.lastTimer;
	var dt = enyo.time.timers[n] ? new Date().getTime() - enyo.time.timers[n] : 0;
	return (enyo.time.timed[n] = dt);
};

//* @protected
enyo.time.timers = {};
enyo.time.timed = {};

//* @protected
enyo.job._jobs = {};

//* @public
// string utils (needed so far)
enyo.string = {
	/** return string with white space at start and end removed */
	trim: function(inString) {
		return inString.replace(/^\s+|\s+$/g,"");
	},
	/** return string with leading and trailing quote characters removed, e.g. <code>"foo"</code> becomes <code>foo</code> */
	stripQuotes: function(inString) {
		var c0 = inString.charAt(0);
		if (c0 == '"' || c0 == "'") {
			inString = inString.substring(1);
		}
		var l = inString.length - 1, cl = inString.charAt(l);
		if (cl == '"' || cl == "'") {
			inString = inString.substr(0, l);
		}
		return inString;
	},
	/**
		return string where _inSearchText_ is case-insensitively matched and wrapped in a &lt;span&gt; tag with
		CSS class _inClassName_ 
	*/
	applyFilterHighlight: function(inText, inSearchText, inClassName) {	
		return inText.replace(new RegExp(inSearchText, "i"), '<span class="' + inClassName + '">$&</span>');
	},
	/**
		return string with ampersand, less-than, and greater-than characters replaced with HTML entities, 
		e.g. '&lt;code&gt;"This &amp; That"&lt;/code&gt;' becomes '&amp;lt;code&amp;gt;"This &amp;amp; That"&amp;lt;/code&amp;gt;' 
	*/
	escapeHtml: function(inText) {
		return inText != null ? String(inText).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') : '';
	},
	/**
		return string with ampersand and double quote characters replaced with HTML entities, 
		e.g. 'hello from "Me & She"' becomes 'hello from &amp;quot;Me &amp;amp; She&amp;quot;' 
	*/
	escapeHtmlAttribute: function(inText) {
		return inText != null ? String(inText).replace(/&/g,'&amp;').replace(/"/g,'&quot;') : '';
	},
	/** return a text-only version of a string that may contain html */
	// credit to PrototypeJs for these regular expressions
	// Note, it's possible to use dom to strip tags using innerHtml/innerText tricks
	// but dom executes html so this is unsecure. In addition entities are converted to tags
	_scriptsRe: new RegExp("<script[^>]*>([\\S\\s]*?)<\/script>", "gim"),
	_tagsRe: new RegExp(/<\w+(\s+("[^"]*"|'[^']*'|[^>])+)?>|<\/\w+>/gi),
	removeHtml: function(inHtml) {
		var t = inHtml.replace(enyo.string._scriptsRe, "").replace(enyo.string._tagsRe, "");
		// just to be sure, escape any html we may have missed.
		return enyo.string.escapeHtml(t);
	},
	/**
		Searches _inText_ for URLs (web and mailto) and emoticons (if supported), and returns a new string with those entities replaced by HTML links and images (respectively).
	
		Passing false for an  _inOptions_ field will prevent LunaSysMgr from HTML-izing that text type.

		Defaults:
		
			{
				phoneNumber: true,
				emailAddress: true,
				webLink: true,
				schemalessWebLink: true,
				emoticon: true
			}
	*/
	runTextIndexer: function(inText, inOptions) {
		if (inText === "") {
			return inText;
		}
		if (typeof PalmSystem !== "undefined" && PalmSystem.runTextIndexer) {
			return PalmSystem.runTextIndexer(inText, inOptions);
		}
		console.warn("enyo.string.runTextIndexer is not available on your system");
		return inText;
	},
	//* Encode a string to Base64
	toBase64: function(inText) { return window.btoa(inText); },
	//* Decode string from Base64. Throws exception on bad input.
	fromBase64: function(inText) { return window.atob(inText); }
};

if (!(window.btoa && window.atob)) {
	enyo.string.toBase64 = enyo.string.fromBase64 = function(inText) {
		console.error("Your browser does not support native base64 operations");
		return inText;
	};
}

/**
	Create an absolute url for use with XHR requests.

	**Note:** _inURL_ is assumed to be relative to _inWindow_.
*/
enyo.makeAbsoluteUrl =  function(inWindow, inUrl) {
	var absolute = new RegExp("^([a-z]+:/)?/");
	if (absolute.test(inUrl)) {
		return inUrl; // already absolute.
	} else {
		var parts = inWindow.location.href.split("/");
		parts.pop();
		parts.push(inUrl);
		return parts.join("/");
	}
};

//* @protected
enyo._$L = function(inText) {
	if (!this._enyoG11nResources) {
		this._enyoG11nResources = new enyo.g11n.Resources({root:"$enyo"});
	}
	return this._enyoG11nResources.$L(inText);
};

//* @protected
enyo.reloadG11nResources = function(){
	this._enyoG11nResources = new enyo.g11n.Resources({root:"$enyo"});
}

// return visible control dimensions unobscured by other content
enyo.calcModalControlBounds = function(inControl) {
	var o = enyo.mixin(inControl.getBounds(), inControl.getOffset());
	var oh = o.top + o.height;
	var vh = enyo.getModalBounds().height;
	o.height -= Math.max(0, oh - vh);
	return o;
}

// return visible bounds of window unobscured by content like maybe a keyboard...
enyo.getModalBounds = function() {
	return {
		width: window.innerWidth,
		height: window.innerHeight
	};
}

// return the control associated with the given node
enyo.findControlForNode = function(inNode) {
	var t, n = inNode;
	// FIXME: Mozilla: try/catch is here to squelch "Permission denied to access property xxx from a non-chrome context" 
	// which appears to happen for scrollbar nodes in particular. It's unclear why those nodes are valid targets if 
	// it is illegal to interrogate them. Would like to trap the bad nodes explicitly rather than using an exception block.
	try {
		while (n) {
			if (t = enyo.$[n.id]) {
				break;
			}
			n = n.parentNode;
		}
	} catch(x) {
		console.log(x, n);
	}
	return t;
}

// return the control associated with the focused node
enyo.findFocusedControl = function() {
	return enyo.findControlForNode(document.activeElement);
}

// dom/json.js

enyo.json = {
stringify: function(a, b, c) {
throw "This browser does not support the native JSON API.";
},
parse: function(a) {
throw "This browser does not support the native JSON API.";
}
}, window.JSON && (enyo.json.stringify = JSON.stringify, enyo.json.parse = JSON.parse);

// dom/xhr.js

enyo.xhr = {
request: function(a) {
var b = this.getXMLHttpRequest(), c = a.method || "GET", d = "sync" in a ? !a.sync : !0;
a.username ? b.open(c, enyo.path.rewrite(a.url), d, a.username, a.password) : b.open(c, enyo.path.rewrite(a.url), d), this.makeReadyStateHandler(b, a.callback);
if (a.headers) for (var e in a.headers) b.setRequestHeader(e, a.headers[e]);
try {
b.send(a.body || null), d || b.onreadystatechange(b);
} catch (f) {
console.error("enyo.xhr.request() exception: " + (f + "")), b = undefined;
}
return b;
},
getXMLHttpRequest: function() {
try {
return new XMLHttpRequest;
} catch (a) {}
try {
return new ActiveXObject("Msxml2.XMLHTTP");
} catch (a) {}
try {
return new ActiveXObject("Microsoft.XMLHTTP");
} catch (a) {}
return null;
},
makeReadyStateHandler: function(a, b) {
a.onreadystatechange = function() {
a.readyState == 4 && b && b.apply(null, [ a.responseText, a ]);
};
}
}, enyo.xhrGet = function(a) {
a.callback = a.load, enyo.xhr.request(a);
}, enyo.xhrPost = function(a) {
a.callback = a.load, a.method = "POST", enyo.xhr.request(a);
};

// dom/Animation.js

//* @protected
enyo.kind({
	name: "enyo.Animation",
	duration: 350,
	start: 0,
	end: 100,
	repeat: 0,
	alwaysAnimate: false,
	easingFunc: enyo.easing.linear,
	constructed: function(inProps) {
		enyo.mixin(this, inProps);
		this._stepFunction = enyo.bind(this, "stepFunction");
		this._animate = enyo.bind(this, "animate");
	},
	play: function() {
		// A newer re-entrant play() from onStop takes precedence over this call.
		if(this.animating){this.stop();if(this.animating)return this;}
		this.easingFunc=this.easingFunc||enyo.easing.linear;
		this.repeated=0;
		this.value=this.start;
		var run=this._runId=(this._runId||0)+1;
		this.t0=this.t1=Date.now();
		this.animating=true;
		enyo.call(this,"onBegin",[this.start,this.end]);
		if(this.animating&&this._runId===run)this.animate();
		return this;
	},
	requestFrame: function() {
		var self=this, run=this._runId;
		var callback=function(){if(self.animating&&self._runId===run){self._frame=null;self.animate();}};
		this._frame=enyo.requestAnimationFrame(callback,this.alwaysAnimate?null:this.node);
	},
	cancelFrame: function() {
		var frame=this._frame; this._frame=null; this.animating=false; this._runId=(this._runId||0)+1;
		if(frame!=null)enyo.cancelRequestAnimationFrame(frame);
	},
	stepFunction: function(inValue) {
		return this.easingFunc(inValue, this);
	},
	stop: function() {
		if (this.animating) {
			this.cancelFrame();
			enyo.call(this, "onStop", [this.value, this.start, this.end]);
			return this;
		}
	},
	animate: function() {
		if(!this.animating)return;
		var run=this._runId,n=Date.now();
		this.dt=n-this.t1;this.t1=n;
		var needsEnd=this.shouldEnd();
		if(needsEnd&&this.duration>0&&this.shouldLoop()){this.loop();needsEnd=false;}
		var p=needsEnd?1:enyo.easedLerp(this.t0,this.duration,this._stepFunction);
		this.value=needsEnd?this.end:this.start+p*(this.end-this.start);
		enyo.call(this,"onAnimate",[this.value,p]);
		// onAnimate may stop, destroy or restart this animation.
		if(!this.animating||this._runId!==run)return;
		if(needsEnd){
			var end=this.end;
			this.stop();
			if(this._runId===run+1)enyo.call(this,"onEnd",[end]);
		}else this.requestFrame();
	},
	shouldEnd: function() {
		return (this.t1 - this.t0 >= this.duration);
	},
	shouldLoop: function() {
		return (this.repeat < 0) || (this.repeated < this.repeat);
	},
	loop: function() {
		this.t0 = this.t1 = Date.now();
		this.repeated++;
	}
});

//* @public
// This component just runs one animation at a time and exists
// mainly for the ease of setting events.
enyo.kind({
	name: "enyo.Animator",
	kind: enyo.Component,
	published: {
		duration: 350,
		repeat: 0,
		easingFunc: enyo.easing.cubicOut,
		//* Always play the animation, even when node is hidden.
		alwaysAnimate: false
	},
	events: {
		onBegin: "",
		onAnimate: "",
		onStop: "",
		onEnd: ""
	},
	//* @protected
	destroy: function() {
		this._destroying=true;this.stop();
		this.inherited(arguments);
	},
	//* @public
	//* Run animation function, interating from `inStart` to `inEnd` over the animation duration
	play: function(inStart, inEnd) {
		if(this.destroyed||this._destroying)return;
		this.stop();
		// onStop may call play() itself: the latest request wins.
		if(this._animation)return this._animation;
		this._animation = new enyo.Animation({
			duration: this.duration,
			repeat: this.repeat,
			easingFunc: this.easingFunc,
			start: inStart,
			end: inEnd,
			node: this.node,
			alwaysAnimate: this.alwaysAnimate,
			onBegin: enyo.bind(this, "doBegin"),
			onAnimate: enyo.bind(this, "doAnimate"),
			onStop: enyo.bind(this, "doStop"),
			onEnd: enyo.bind(this, "doEnd")
		});
		var animation=this._animation;
		animation.play();return animation;
	},
	//* Stop the animation
	stop: function() {
		if (this._animation) {
			var animation=this._animation;
			this._animation=null;
			animation.stop();
		}
	},
	/** Set the animation to animate over `inNode`
	`InNode` must be visible for the animation to run
	*/
	setNode: function(inNode) {
		this.node = inNode;
		if (this._animation) {
			this._animation.node = inNode;
		}
	},
	//* Return true if the animation is currently playing
	isAnimating: function() {
		return this._animation && this._animation.animating;
	}
});

// dom/Dispatcher.js

//* @protected
enyo.$ = {};

//* @public
enyo.dispatcher = {
	//* @protected
	handlerName: "dispatchDomEvent",
	captureHandlerName: "captureDomEvent",
	mouseOverOutEvents: {mouseover: 1, mouseout: 1},
	// these events come from document
	events: ["mousedown", "mouseup", "mouseover", "mouseout", "mousemove", "mousewheel", "click", "dblclick", "change", "keydown", "keyup", "keypress", "input"],
	// thes events come from window
	windowEvents: ["resize", "load", "unload"],
	connect: function() {
		var d = enyo.dispatcher;
		for (var i=0, e; e=d.events[i]; i++) {
			document.addEventListener(e, enyo.dispatch, false);
		}
		for (i=0, e; e=d.windowEvents[i]; i++) {
			if (e === "unload" && !window.PalmSystem) {
				window.addEventListener("pagehide", function(event) {
					if (!event.persisted) enyo.dispatch({type:"unload", target:window, originalEvent:event});
				}, false);
			} else window.addEventListener(e, enyo.dispatch, false);
		}
	},
	//* @public
	//* Takes an Event.target and finds the corresponding enyo control
	findDispatchTarget: function(inNode) {
		var t, n = inNode;
		// FIXME: Mozilla: try/catch is here to squelch "Permission denied to access property xxx from a non-chrome context" 
		// which appears to happen for scrollbar nodes in particular. It's unclear why those nodes are valid targets if 
		// it is illegal to interrogate them. Would like to trap the bad nodes explicitly rather than using an exception block.
		try {
			while (n) {
				if (t = enyo.$[n.id]) {
					// there could be multiple nodes with this id, the relevant node for this event is n
					// we don't push this directly to t.node because sometimes we are just asking what
					// the target 'would be' (aka, calling findDispatchTarget from handleMouseOverOut)
					t.eventNode = n;
					break;
				}
				n = n.parentNode;
			}
		} catch(x) {
			console.log(x, n);
		}
		return t;
	},
	//* Return the default enyo control for events
	findDefaultTarget: function(e) {
		return enyo.dispatcher.rootHandler;
		//return enyo.master.getComponents()[0];
	},
	//* Fire an event for Enyo to listen for
	dispatch: function(e) {
		// Find the control who maps to e.target, or the first control that maps to an ancestor of e.target.
		var c = this.findDispatchTarget(e.target) || this.findDefaultTarget(e);
		// Cache the original target
		e.dispatchTarget = c;
		// support pluggable features
		var fn;
		for (var i=0, fs; fn=this.features[i]; i++) {
			if (fn.call(this, e)) {
				return true;
			}
		}
		// feature (aka filter) may have established a new target
		c = e.filterTarget || c;
		if (c) {
			// capture phase
			// filterTarget redirects event handling and forward means we'll also send the event 
			// to the original target; so we decide not to process capture phase if we are capturing
			// and not forwarding.
			if (!e.filterTarget || e.forward) {
				if (this.dispatchCapture(e, c) === true) {
					return true;
				}
			}
			// bubble phase
			var handled = this.dispatchBubble(e, c);
			// if the event was captured, forward it if desired
			if (e.forward) {
				handled = this.forward(e);
			}
			//return !handled;
		}
	},
	//* @protected
	forward: function(e) {
		var c = e.dispatchTarget;
		return c && this.dispatchBubble(e, c);
	},
	dispatchCapture: function(e, c) {
		var ancestors = this.buildAncestorList(e.target);
		// FIXME: it's unclear what kind of cancelling we want here.
		// Currently we allow aborting the capture phase.
		// We may want to abort the entire event processing or nothing at all.
		//
		// iterate through ancestors starting from eldest
		for (var i= ancestors.length-1, a; a=ancestors[i]; i--) {
			if (this.dispatchToCaptureTarget(e, a) === true) {
				return true;
			}
		}
	},
	// we ascend the dom making a list of enyo controls
	buildAncestorList: function(inNode) {
		// NOTE: the control is considered its own ancestor
		var ancestors = [];
		var n = inNode;
		var c;
		while (n) {
			c = enyo.$[n.id];
			if (c) {
				ancestors.push(c);
			}
			n = n.parentNode;
		}
		return ancestors;
	},
	dispatchToCaptureTarget: function(e, c) {
		// generic event handler name
		var fn = this.captureHandlerName;
		// If this control implements event handlers...
		if (c[fn]) {
			// ...pass event to target's event handler, abort capture if handler returns true.
			if (c[fn](e) !== true) {
				return false;
			}
			return true;
		}
	},
	dispatchBubble: function(e, c) {
		/*
		if (e.type == "mouseup") {
			var t = enyo.dom.findTarget(c, e.pageX, e.pageY);
			console.log(e.pageX + " x " + e.pageY + " c: " + c.id + " t: " + (t ? t.id : "no target"));
		}
		*/
		e.stopPropagation = function() {
			this._handled = true;
		};
		// Bubble up through the control tree
		while (c) {
			// NOTE: diagnostic only 
			if (e.type == "click" && e.ctrlKey && e.altKey) {
				console.log(e.type + ": " + c.name + " [" + c.kindName + "]");
			}
			// Stop processing if dispatch returns true
			if (this.dispatchToTarget(e, c) === true) {
				return true;
			}
			// Bubble up through parents
			//c = c.container || c.owner;
			c = c.parent || c.container || c.owner;
		}
		return false;
	},
	dispatchToTarget: function(e, c) {
		// mouseover/out handling
		if (this.handleMouseOverOut(e, c)) {
			return true;
		}
		// generic event handler name
		var fn = this.handlerName;
		// If this control implements event handlers...
		if (c[fn]) {
			// ...pass event to target's event handler, abort bubbling if handler returns true.
			if (c[fn](e) !== true && !e._handled) {
				return false;
			}
			// cache the handler to help implement symmetric events (in/out)
			e.handler = c;
			return true;
		}
	},
	handleMouseOverOut: function(e, c) {
		if (this.mouseOverOutEvents[e.type]) {
			if (this.isInternalMouseOverOut(e, c)) {
				return true;
			}
		}
	},
	isInternalMouseOverOut: function(e, c) {
		// cache original event node
		var eventNode = c.eventNode;
		// get control for related target, may set a new eventNode
		var rdt = this.findDispatchTarget(e.relatedTarget);
		// if the targets are the same, but the nodes are different, then cross-flyweight, and not internal
		if (c == rdt && eventNode != c.eventNode) {
			// this is the node responsible for the 'out'
			c.eventNode = eventNode;
			//console.log("cross-flyweight mouseover/out", e.type, c.id);
			return false;
		}
		// if the relatedTarget is a decendant of the target, it's internal
		return rdt && rdt.isDescendantOf(c);
	}
};

enyo.dispatch = function(inEvent) {
	return enyo.dispatcher.dispatch(enyo.fixEvent(inEvent));
};

enyo.bubble = function(e) {
	if (e) {
		enyo.dispatch(e);
	}
};

//* @protected

enyo.bubbler = 'enyo.bubble(arguments[0])';

// FIXME: we need to create and initialize dispatcher someplace else to allow overrides
enyo.requiresWindow(enyo.dispatcher.connect);

//
// feature plugins (aka filters)
//

enyo.dispatcher.features = [];

// capturing feature

/*
	NOTE: This object is a plug-in; these methods should 
	be called on _enyo.dispatcher_, and not on the plug-in itself.
*/
enyo.dispatcher.captureFeature = {
	//* @protected
	noCaptureEvents: {load: 1, unload:1, error: 1},
	autoForwardEvents: {mouseout: 1},
	captures: [],
	//* @public
	//* Capture events for `inTarget` and optionally forward them
	capture: function(inTarget, inShouldForward) {
		var info = {target: inTarget, forward: inShouldForward};
		this.captures.push(info);
		this.setCaptureInfo(info);
		//console.log("capture on");
	},
	//* Release the last captured event
	release: function(inTarget) {
		// A popup may close out of order. Remove only its own capture.
		if(inTarget){
			for(var i=this.captures.length-1;i>=0;i--){
				if(this.captures[i].target===inTarget){this.captures.splice(i,1);break;}
			}
		}else this.captures.pop();
		this.setCaptureInfo(this.captures[this.captures.length-1]);
	},
	//* Set the information for a captured event
	setCaptureInfo: function(inInfo) {
		this.captureTarget = inInfo && inInfo.target;
		this.forwardEvents = inInfo && inInfo.forward;
	}
};

enyo.mixin(enyo.dispatcher, enyo.dispatcher.captureFeature);

enyo.dispatcher.features.push(function(e) {
	var c = e.dispatchTarget;
	// prevent capturing events that go to the rootHandler as these events do not target an enyo control
	if (this.captureTarget && (c != enyo.dispatcher.rootHandler) && !this.noCaptureEvents[e.type]) {
		if (!c || !c.isDescendantOf(this.captureTarget)) {
			e.filterTarget = this.captureTarget;
			e.forward = this.autoForwardEvents[e.type] || this.forwardEvents;
		}
	}
});

// key preview feature

enyo.dispatcher.keyEvents = {keydown: 1, keyup: 1, keypress: 1};

enyo.dispatcher.features.push(function(e) {
	if (this.keyWatcher && this.keyEvents[e.type]) {
		this.dispatchToTarget(e, this.keyWatcher);
	}
});

//* @protected
// experimental

// FIXME: should be a Component
enyo.dispatcher.rootHandler = {
	// ensures events handled by the rootHandler receive no special gesture treatment
	requiresDomMousedown: true,
	listeners: [],
	addListener: function(inListener) {
		this.listeners.push(inListener);
	},
	removeListener: function(inListener) {
		enyo.remove(inListener, this.listeners);
	},
	dispatchDomEvent: function(e) {
		// note some root events should be dispatched to all controls via enyo master
		// avoid propagating resize to listeners
		if (e.type == "resize") {
			this.broadcastMessage("resize");
			return;
		}
		// send an "autoHide" message when window hides or deactivates
		if (e.type == "windowDeactivated" || e.type == "windowHidden") {
			this.broadcastMessage("autoHide");
		}
		return this.broadcastEvent(e);
	},
	// messages go to enyo master.
	broadcastMessage: function(inMessage) {
		for (var n in enyo.master.$) {
			//console.log("broadcasting message", inMessage, "to", n);
			enyo.master.$[n].broadcastMessage(inMessage);
		}
	},
	// events go to listeners.
	broadcastEvent: function(e) {
		var r = false;
		for (var i=0, l; l=this.listeners[i]; i++) {
			// if any of the listeners return true to this event, return
			// true to the originator of the event. this is due to
			// the Mojo.relaunch api where if we don't return true, it
			// will focus the first app card. we may want a different api
			// to handle this in the future.
			r = l.dispatchDomEvent(e) || r;
		}
		return r;
	},
	// FIXME: we are implementing a subset of Component interface in an adhoc manner.
	// This much of the interface is required.
	isDescendantOf: function() {
		return false;
	}
};

// dom/ApplicationEvents.js

enyo.kind({
name: "enyo.ApplicationEvents",
kind: enyo.Component,
events: {
onLoad: "",
onUnload: "",
onError: "",
onWindowActivated: "",
onWindowDeactivated: "",
onWindowParamsChange: "",
onApplicationRelaunch: "",
onWindowRotated: "",
onOpenAppMenu: "",
onCloseAppMenu: "",
onWindowHidden: "",
onWindowShown: "",
onKeyup: "",
onKeydown: "",
onKeypress: "",
onBack: "",
onKeyboardShown: ""
},
create: function() {
this.inherited(arguments), enyo.dispatcher.rootHandler.addListener(this);
},
destroy: function() {
enyo.dispatcher.rootHandler.removeListener(this), this.inherited(arguments);
},
dispatchDomEvent: function(a) {
return this.dispatchIndirectly("on" + enyo.cap(a.type), arguments);
}
});

// dom/Gesture.js

// gesture feature
/**
 enyo.gesture provides an event filter hooked into the enyo dispatcher.  This intercepts some DOM events and turns them into 
 special synthesized events.  
 
 * "back" - sent for the back gesture on webOS devices with a gesture area or on the ESC key in browsers
 * "click" - normally, you get the one sent by the system, but you can get a synthetic "click" when a drag has been initiated
 * "dragstart", "dragfinish" - sent for mouse moves that exceed a certain threshhold
 * "drag", "drop" - sent to the original target of the mousemove to inform it about the item being moved over or released over another element
 * "dragover", "dragout" - sent in place of mouseover and mouseout when there is an active drag
 * "mousehold", "mouseholdpulse", and "mouserelease" - sent for mouse moves that stay within the drag threshhold.  Used to implement hold actions.
 
 There are no public methods defined here.
 */

//* @protected
enyo.dispatcher.features.push(
	function(e) {
		// NOTE: beware of properties in enyo.gesture inadvertantly mapped to event types
		if (enyo.gesture[e.type]) {
			return enyo.gesture[e.type](e);
		}
	}
);

//* @public
enyo.gesture = {
//* @protected
	hysteresis: 4,
	holdDelay: 200,
	pulseInterval: 100,
	// synthesize 'back' event from ESC key on all platforms
	keyup: function(e) {
		if ((e.keyCode===27||e.key==="Escape")&&!e.defaultPrevented&&!document.querySelector("dialog[open]")) {
			enyo.dispatch({
				type: "back",
				target: null,
				preventDefault: function() {
					e.preventDefault();
				}
			});
		}
	},
	focusByEvent: function(e) {
		var c = e.dispatchTarget;
		this.focusNode(c.requiresNodeFocus ? c.hasNode() : e.target);
	},
	focusNode: function(inNode) {
		var f = document.activeElement;
		if (f != inNode) {
			if (f) {
				f.blur();
			}
			if (inNode && inNode.focus) {
				inNode.focus();
			}
		}
	},
	requiresDomMousedown: function(e) {
		// FIXME: do we need to ascend the parent tree or is it enough to require an explicit flag on the control?
		return !!(e&&((e.dispatchTarget&&e.dispatchTarget.requiresDomMousedown)||(e.target&&e.target.closest&&e.target.closest("button,input,textarea,select,[contenteditable=true]"))));
	},
	mousedown: function(e) {
		// FIXME: refactor: code only relevant if using device async focusAtPoint api.
		if (this._isFocusing) {
			// if mousedown target has changed while focusing, abort focus
			if (e.target != this.targetEvent.target) {
				e.preventDefault();
			}
			return true;
		}
		// only process events that haven't been synthesized
		// (aka have not already been through this function)
		if (!e.synthetic && e.dispatchTarget) {
			if(e.button!=null&&e.button!==0)return;
			if(this.tracking||this.holdpulseJob)this.cancelTracking(e);
			this.didDrag=false;
			// cache the mousedown targets
			this.target = e.target;
			this.dispatchTarget = e.dispatchTarget;
			this.targetEvent = e;
			var custom = !this.requiresDomMousedown(e);
			if (custom) {
				this.sendCustomMousedown(e);
			}
			// tracking whether this is a click or a drag
			this.startTracking(e);
			// if the mouse is held down long enough, we will send 'mousehold' events
			this.startMousehold(e);
			// stop processing if we used custom mousedown
			return custom;
		}
	},
	sendCustomMousedown: function(e) {
		// preventDefault on mousedown implements a performance
		// tweak to short-circuit cycle-stealing mousedown
		// handling in webkit when the -webkit-user-select:none
		// style is set.
		e.preventDefault();
		// We still need to allow control over focus effects
		// by honoring client code calls preventDefault.
		e.preventDefault = function() {
			e.prevented = true;
		};
		// Redispatch this event as a 'synthetic' event
		// so we can watch for 'prevented' flag
		e.synthetic = true;
		enyo.dispatch(e);
	},
	mousemove: function(e) {
		if (this.tracking) {
			this.dx = e.pageX - this.px0;
			this.dy = e.pageY - this.py0;
			if (this.dragEvent) {
				this.sendDrag(e);
			} else if (Math.sqrt(this.dy*this.dy + this.dx*this.dx) >= this.hysteresis) {
				this.sendDragStart(e);
				// mouserelease handler may need to know about the drag status
				// so we stopMousehold *after* dragStart, which may be counter-intuitive.
				this.stopMousehold();
			}
		}
	},
	mouseout: function(e) {
		if (this.dragEvent) {
			this.sendDragOut(e);
		}
	},
	mouseup: function(e) {
		// FIXME: refactor: code only relevant if using device async focusAtPoint api.
		if (this._isFocusing) {
			this._isFocusing = false;
			return true;
		}
		// only process events that haven't been synthesized
		// (i.e. have not already been through this function)
		if (!e.synthetic) {
			if((e.button!=null&&e.button!==0)||!this.targetEvent)return;
			// it's possible for the drop event from stopDragging to
			// cause events to occur asynchronously to this method
			// (e.g. by throwing an alert), so we need to disable
			// tracking first.
			this.stopTracking();
			var dc = Boolean(this.dragEvent);
			// remember if this gesture was handled as a drag or a dom gesture (pinch/zoom) so we
			// can prevent a 'click' from being generated (see click method)
			//
			// FIXME: (review after Duval release) a dom gesture may or may not include a drag;
			// so we specifically need to squelch clicks in the case that there is a gesture;
			// note: for simplicity we're considering this a "drag"
			this.didDrag = this.stopDragging(e) || this._didDomGesture;
			this._didDomGesture = false;
			this.stopMousehold();
			// handle focusing
			this.tryFocus(e, dc);
			// sendCustomClick may create a synthetic click event if the up/down pair
			// crossed a node boundary. If sendCustomClick returns true, it has handled 
			// this mouseup specially,  and we must inform dispatcher to stop processing.
			var handled=!this.didDrag&&this.sendCustomClick(e);
			this.targetEvent=null;
			return handled;
		}
	},
	gesturestart: function(e) {
		this._didDomGesture = true;
	},
	// focus if conditions are satisfied: no drag, event not cancelled.
	tryFocus: function(inEvent, inDragged) {
		var e = this.targetEvent;
		if(!e||!e.dispatchTarget)return;
		var domMousedown = this.requiresDomMousedown(e);
		inEvent.didDrag = inDragged;
		var prevented = inEvent.mousedownPrevented = e.prevented || (domMousedown && e.defaultPrevented);
		// simulate focus if we aren't processing a dom mousedown and we can focus.
		if (!inDragged && !prevented && !domMousedown) {
			this.focusByEvent(e);
		}
	},
	sendCustomClick: function(e) {
		// If mousedown/up pair has crossed a node boundary,
		// synthesize a click event on the first common ancestor.
		//
		// if the target is the same, DOM should send a click for us (is this ever not true?)
		if (this.target !== e.target) {
			// If there is a common ancestor for the mousedown/mouseup pair,
			// it is the origin for bubbling a click event
			var p = this._findCommonAncestor(this.dispatchTarget, e.dispatchTarget);
			if (p) {
				// reprocess the original mouseup synchronously, because it has to happen before we send click
				// we also must send click synchronously, because click must happen before dblclick
				e.synthetic = true;
				enyo.dispatch(e);
				// now send syntha-click
				this.send("click", e, {synthetic: true, target: p.hasNode()});
				// tell the caller we handled the mouseup in this case
				return true;
			}
		}
	},
	findCustomClickTarget: function(e) {
		// if the target is the same, DOM should send a click for us (is this ever not true?),
		// otherwise, we may need to send a custom event
		return (this.target !== e.target);
	},
	click: function(e) {
		if(this.didDrag&&e.detail===0){this.didDrag=false;return;}
		if (this.didDrag && !(e.dispatchTarget&&e.dispatchTarget.requiresDomClick)) {
			// reset didDrag just in case somebody might send a click directly
			// and there was no mouseup to set didDrag.
			this.didDrag = false;
			// squelch post-drag clicks
			return true;
		}
		/*
		if (e.synthetic) {
			console.log("synth click");
		} else {
			console.log("dom click");
		}
		*/
	},
	_findCommonAncestor: function(inA, inB) {
		if(!inA||!inA.isDescendantOf)return null;
		var p = inB;
		while (p) {
			if (inA.isDescendantOf(p)) {
				return p;
			}
			p = p.parent;
		}
	},
	// Cancellation releases state but never synthesizes a successful drop or click.
	cancelTracking:function(e){
		if(!this.tracking&&!this.targetEvent&&!this.dragEvent&&!this.holdpulseJob)return;
		this.stopTracking();
		if(this.dragEvent){
			var d=this.dragEvent;
			this.dragEvent=null;
			var synth=this.makeDragEvent("dragfinish",d.target,e||{},d.dragInfo);
			synth.cancelled=true;synth.preventClick=enyo.nop;enyo.dispatch(synth);
		}
		this.stopMousehold(e);
		this.targetEvent=null;this.target=null;this.dispatchTarget=null;
		this.didDrag=true;this._didDomGesture=false;this._isFocusing=false;
	},
	stopDragging: function(e) {
		if (this.dragEvent) {
			this.sendDrop(e);
			var handled = this.sendDragFinish(e);
			this.dragEvent = null;
			return handled;
		}
	},
	makeDragEvent: function(inType, inTarget, inEvent, inInfo) {
		var adx = Math.abs(this.dx), ady = Math.abs(this.dy);
		var h = adx > ady;
		// suggest locking if off-axis < 22.5 degrees
		var l = (h ? ady/adx : adx/ady) < 0.414;
		return {
			type: inType,
			dx: this.dx,
			dy: this.dy,
			pageX: inEvent.pageX,
			pageY: inEvent.pageY,
			horizontal: h,
			vertical: !h,
			lockable: l,
			target: inTarget,
			dragInfo: inInfo
		};
	},
	sendDragStart: function(e) {
		this.dragEvent = this.makeDragEvent("dragstart", this.target, e);
		enyo.dispatch(this.dragEvent);
	},
	sendDrag: function(e) {
		// send dragOver event to the standard event target
		var synth = this.makeDragEvent("dragover", e.target, e, this.dragEvent.dragInfo);
		enyo.dispatch(synth);
		// send drag event to the drag source
		synth.type = "drag";
		synth.target = this.dragEvent.target;
		enyo.dispatch(synth);
	},
	sendDragFinish: function(e) {
		var synth = this.makeDragEvent("dragfinish", this.dragEvent.target, e, this.dragEvent.dragInfo);
		synth.preventClick = function() {
			this._preventClick = true;
		};
		enyo.dispatch(synth);
		return synth._preventClick;
	},
	sendDragOut: function(e) {
		var synth = this.makeDragEvent("dragout", e.target, e, this.dragEvent.dragInfo);
		enyo.dispatch(synth);
	},
	sendDrop: function(e) {
		var synth = this.makeDragEvent("drop", e.target, e, this.dragEvent.dragInfo);
		enyo.dispatch(synth);
	},
	startTracking: function(e) {
		// Note: 'tracking' flag indicates interest in mousemove, it's turned off
		// on mouseup
		// We reset tracking data whenever hysteresis is satisfied: we only want
		// to send 'draggable' gestures as dragStart.
		this.tracking = true;
		this.px0 = e.pageX;
		this.py0 = e.pageY;
	},
	stopTracking: function() {
		this.tracking = false;
	},
	startMousehold: function(inEvent) {
		if (this.holdpulseJob) {
			this.stopMousehold(inEvent);
		}
		var synth = {
			type: "mousehold",
			target: inEvent.target,
			holdStart: new Date().getTime(),
			clientX: inEvent.clientX,
			clientY: inEvent.clientY,
			pageX: inEvent.pageX,
			pageY: inEvent.pageY
		};
		enyo.job("enyo.gesture.mousehold", enyo.bind(this, "sendMousehold", synth), this.holdDelay);
	},
	sendMousehold: function(inEvent) {
		if(!this.tracking)return;
		enyo.dispatch(inEvent);
		if(this.tracking)this.startMouseholdPulse(inEvent);
	},
	startMouseholdPulse: function(inEvent) {
		// send a pulse every 'pulseInterval' ms
		inEvent.type = "mouseholdpulse";
		this.holdpulseJob = setInterval(enyo.bind(this, "sendMouseholdPulse", inEvent), this.pulseInterval);
	},
	sendMouseholdPulse: function(inEvent) {
		inEvent.holdTime = new Date().getTime() - inEvent.holdStart;
		enyo.dispatch(inEvent);
	},
	stopMousehold: function(e) {
		enyo.job.stop("enyo.gesture.mousehold");
		if (this.holdpulseJob) {
			clearInterval(this.holdpulseJob);
			this.holdpulseJob = 0;
			this.sendMouseRelease(e);
		}
	},
	sendMouseRelease: function(e) {
		this.send("mouserelease", e);
	},
	send: function(inName, e, inProps) {
		var synth = {
			type: inName,
			pageX: e && e.pageX,
			pageY: e && e.pageY,
			target: this.target,
			// FIXME: prompted by an example that assumed click event would have prevent default (what does that even do?)
			// synthesized events are not dom events, but it's reasonable to expect they have a similar api
			// what else do we need to add?
			preventDefault: enyo.nop
		};
		enyo.mixin(synth, inProps);
		enyo.dispatch(synth);
		return synth;
	}
};

// when on device, implement focus at point system which defers focus until mouseup.
enyo.requiresWindow(function() {
	if(!window.PalmSystem){
		var cancel=function(e){if(e.isPrimary!==false)enyo.gesture.cancelTracking(e);};
		window.addEventListener("blur",cancel,false);
		window.addEventListener("pagehide",cancel,false);
		window.addEventListener("pointercancel",cancel,true);
		if(!window.PointerEvent)window.addEventListener("touchcancel",cancel,true);
		document.addEventListener("visibilitychange",function(e){if(document.hidden)cancel(e);});
	}
	if (window.PalmSystem) {
		
		// FIXME: inform system we are simulating clicks
		// corrects selection menu positioning
		// Not currently implemented for Pre3.
		if(PalmSystem.useSimulatedMouseClicks) {
			PalmSystem.useSimulatedMouseClicks(true);
		}
		//
		enyo.gesture.focusAtPoint = function(e) {
			enyo.gesture._isFocusing = true;
			// note: these events are asynchronous, but apparently can be called in order.
			PalmSystem.simulateMouseClick(e.pageX, e.pageY, true);
			PalmSystem.simulateMouseClick(e.pageX, e.pageY, false);
		}

		enyo.gesture.requiresDomMousedown = function(e) {
			// e.detail == 2 means mousedown is part of a doubleclick; require dom mousedown in this case to preserve
			// device doubleclick select behavior.
			return e.dispatchTarget.requiresDomMousedown || (e.detail == 2);
		}

		enyo.gesture.focusByEvent = function(e) {
			// FIXME: keyboard will toggle briefly unless it is suspended/resumed bracketing call to focusNode
			enyo.keyboard.suspend();
			// FIXME: blur/focus target synchonrously so that change events happen before click.
			// remove when we have a single synchronous "focusAtPoint" api.
			// NOTE: some focusing controls like richtext have internal non-focusable nodes.
			// Focusing these nodes briefly toggles device keyboard, so instead focus control node
			// if control says so via requiresNodeFocus property
			var c = e.dispatchTarget;
			this.focusNode(c.requiresNodeFocus ? c.hasNode() : e.target);
			enyo.keyboard.resume();
			this.focusAtPoint(e);
		}
	}
});

// dom/DomNode.js

enyo.kind({
name: "enyo.DomNode",
kind: enyo.Component,
published: {
showing: !0,
prepend: !1
},
nodeTag: "div",
id: "",
node: null,
constructor: function() {
this.inherited(arguments), this.domStyles = enyo.clone(this.domStyles), this.domAttributes = enyo.clone(this.domAttributes);
},
create: function() {
this.inherited(arguments), this.showingChanged();
},
destroy: function() {
this._remove(), this.inherited(arguments);
},
ownerChanged: function(a) {
this.inherited(arguments), this.setAttribute("id", this.id);
},
_append: function() {
if (this.node) {
var a = this.getParentNode();
a && a.appendChild(this.node);
}
},
_insert: function(a) {
if (this.node) {
var b = this.getParentNode();
b && b.insertBefore(this.node, a || b.firstChild);
}
},
_remove: function() {
this.hasNode() && this.node.parentNode && this.node.parentNode.removeChild(this.node);
},
addToParentNode: function() {
this.prepend ? this._insert() : this._append();
},
hasNode: function() {
return this.node || this.id && this.findNodeById();
},
findNodeById: function() {
return this.id && (this.node = enyo.byId(this.id));
},
setNode: function(a) {
this.node = a;
},
createNode: function() {
this.node = document.createElement(this.nodeTag), this.addToParentNode();
},
getParentNode: function() {
return enyo.byId(this.parentNode);
},
setParentNode: function(a) {
a || this._remove(), this.parentNode = a, this._append();
},
attributeToNode: function(a, b) {
a == "className" && (a = "class"), b === null ? this.node.removeAttribute(a) : this.node.setAttribute(a, b);
},
attributesToNode: function(a) {
for (var b in a) this.attributeToNode(b, a[b]);
},
stylesToNode: function(a) {
this.node.style.cssText = enyo.stylesToHtml(a);
},
setDomStyles: function(a) {
this.domStyles = a, this.domStylesChanged();
},
domStylesChanged: function() {
this.hasNode() && this.stylesToNode(this.domStyles);
},
getShowing: function() {
return this.showing = this.domStyles.display != "none";
},
syncDisplayToShowing: function() {
var a = this.domStyles;
this.showing ? a.display == "none" && (a.display = this._displayStyle || "") : (this._displayStyle = a.display == "none" ? "" : a.display, a.display = "none"), this.hasNode() && (this.node.style.display = a.display);
},
showingChanged: function() {
this.syncDisplayToShowing();
},
addCssText: function(a) {
var b = a.replace(/; /g, ";").split(";");
for (var c = 0, d, e, f; d = b[c]; c++) d = d.split(":"), e = d.shift(), f = d.length > 1 ? d.join(":") : d[0], this.domStyles[e] = f;
},
addStyles: function(a) {
this.addCssText(a), this.domStylesChanged();
},
applyStyle: function(a, b) {
this.domStyles[a] = b, this.domStylesChanged();
},
setStyle: function(a) {
this.domStyles = {}, this.addStyles(a);
},
setAttribute: function(a, b) {
this.domAttributes[a] = b, this.hasNode() && this.attributeToNode(a, b);
},
setClassName: function(a) {
this.setAttribute("className", a);
},
getClassName: function() {
return this.domAttributes.className || "";
},
hasClass: function(a) {
return a && (" " + this.getClassName() + " ").indexOf(" " + a + " ") >= 0;
},
addClass: function(a) {
if (a && !this.hasClass(a)) {
var b = this.getClassName();
this.setClassName(b + (b ? " " : "") + a);
}
},
removeClass: function(a) {
if (a && this.hasClass(a)) {
var b = this.getClassName();
b = (" " + b + " ").replace(" " + a + " ", " ").slice(1, -1), this.setClassName(b);
}
},
addRemoveClass: function(a, b) {
this[b ? "addClass" : "removeClass"](a);
},
getBounds: function() {
var a = this.node || this.hasNode() || 0;
return {
left: a.offsetLeft,
top: a.offsetTop,
width: a.offsetWidth,
height: a.offsetHeight
};
},
setBox: function(a, b) {
var c = this.domStyles, d = b || "px";
"w" in a && a.w >= 0 && (c.width = a.w + d), "h" in a && a.h >= 0 && (c.height = a.h + d), a.l !== undefined && (c.left = a.l + d), a.t !== undefined && (c.top = a.t + d), a.r !== undefined && (c.right = a.r + d), a.b !== undefined && (c.bottom = a.b + d);
},
boxToNode: function(a) {
var b = this.node.style, c = "px";
"w" in a && a.w >= 0 && (b.width = a.w + c), "h" in a && a.h >= 0 && (b.height = a.h + c), a.l !== undefined && (b.left = a.l + c), a.t !== undefined && (b.top = a.t + c);
}
});

// dom/DomNodeBuilder.js

enyo.kind({
name: "enyo.DomNodeBuilder",
kind: enyo.DomNode,
published: {
allowHtml: !1,
content: ""
},
generated: !1,
teardownRender: function() {
this.node = null, this.generated = !1;
},
hasNode: function() {
return this.generated ? this.node || this.findNodeById() : null;
},
contentChanged: function() {
this.allowHtml || (this.content = enyo.string.escapeHtml(this.content)), this.renderContent();
},
getInnerHtml: function() {
return this.content;
},
generateHtml: function() {
if (this.canGenerate === !1) return "";
var a = this.getInnerHtml(), b = "<" + this.nodeTag + enyo.attributesToHtml(this.domAttributes), c = (this.style ? this.style + ";" : "") + enyo.stylesToHtml(this.domStyles);
return c && (b += ' style="' + c + '"'), this.nodeTag == "img" ? b += "/>" : b += ">" + a + "</" + this.nodeTag + ">", this.generated = !0, b;
},
renderDomAttributes: function() {
this.attributesToNode(this.domAttributes);
},
renderDomStyles: function() {
this.stylesToNode(this.domStyles);
},
renderDomContent: function() {
this.node.innerHTML = this.getInnerHtml();
},
renderDom: function() {
this.renderDomAttributes(), this.renderDomStyles(), this.renderDomContent();
},
renderNode: function() {
this.getParentNode() && (this.teardownRender(), this.createNode(), this.generated = !0, this.renderDom(), this.rendered());
},
render: function() {
this.hasNode() ? (this.renderDom(), this.rendered()) : this.renderNode();
},
renderContent: function() {
this.hasNode() && (this.renderDomContent(), this.rendered());
},
renderInto: function(a) {
this.teardownRender();
var b = enyo.byId(a), c = window.getComputedStyle(b, null);
return c.height !== "auto" && c.height !== "0px" ? this.addClass(enyo.fittingClassName) : b == document.body && this.addClass(enyo.fittingClassName), b.innerHTML = this.generateHtml(), this.rendered(), this;
},
rendered: function() {},
show: function() {
this.setShowing(!0);
},
hide: function() {
this.setShowing(!1);
}
}), enyo.fittingClassName = "enyo-fit", enyo.stylesToHtml = function(a) {
var b, c, d = "";
for (b in a) c = a[b], c !== null && c !== undefined && c !== "" && (d += b + ":" + c + ";");
return d;
}, enyo.attributesToHtml = function(a) {
var b, c, d = "";
for (b in a) c = a[b], c !== null && c !== "" && (b == "className" && (b = "class"), d += " " + b + '="' + enyo.string.escapeHtmlAttribute(c) + '"');
return d;
};

// dom/ContainedDomBuilder.js

enyo.kind({
name: "enyo.ContainedDomBuilder",
kind: enyo.DomNodeBuilder,
published: {
className: "",
container: null,
parent: null
},
style: "",
create: function(a) {
this.inherited(arguments), this.initStyles(), this.containerChanged(), this.parentChanged();
},
destroy: function() {
this.setParent(null), this.setContainer(null), this.inherited(arguments);
},
initStyles: function() {
this.addClass(this.className), this.addCssText(this.style), this.domAttributes.id = this.id, this.width && (this.domStyles.width = this.width), this.height && (this.domStyles.height = this.height);
},
importProps: function(a) {
a && (a.style && (this.addCssText(a.style), delete a.style), a.domStyles && (enyo.mixin(this.domStyles, a.domStyles), delete a.domStyles), a.domAttributes && (enyo.mixin(this.domAttributes, a.domAttributes), delete a.domAttributes), a.className && this.className && (this.className += " " + a.className, delete a.className)), this.inherited(arguments);
},
containerChanged: function(a) {
a && a.removeControl(this), this.container && this.container.addControl(this);
},
parentChanged: function(a) {
a != this.parent && (a && a.removeChild(this), this.parent && this.parent.addChild(this));
},
isDescendantOf: function(a) {
var b = this;
while (b && b != a) b = b.parent;
return a && b == a;
},
getOffset: function() {
return this.parent ? this.parent.calcControlOffset(this) : enyo.dom.calcNodeOffset(this.hasNode());
},
calcControlOffset: function(a) {
var b = a.parent;
if (b && b != this) return b.calcControlOffset(a);
var c = this.getOffset();
if (this.hasNode() && a.hasNode()) {
var d = enyo.dom.calcNodeOffset(a.node, this.node);
c.top += d.top, c.left += d.left;
}
return c;
},
getParentNode: function() {
return this.parent ? this.parent.hasNode() : this.inherited(arguments);
},
addContent: function(a, b) {
this.setContent((this.content ? this.content + (b || "") : "") + a);
}
});

// dom/Control.js

/**
	enyo.Control is a Component descendent that can be represented visually and can receive UI events.

	Typically, a Control's visual representation corresponds to a node (and all its children) in DOM,
	but you are highly encouraged to consider only the higher level Control and Component hierarchies when
	designing Enyo applications, since these representations are much simpler than the actual DOM.

	Control inherits from DomBuilder the ability to maintain its state, whether it's been rendered (represented 
	in DOM) or not. This virtualization lets Enyo optimize actual DOM access and, in most cases, frees the 
	coder from having to worry about DOM state.
*/
enyo.kind({
	name: "enyo.Control",
	kind: enyo.ContainedDomBuilder,
	published: {
		layoutKind: ""
	},
	// events
	// NOTE: DOM events that are attached to Dispatcher are automatically
	// forwarded as events.
	// Any event of "type" will look for an "ontype" property and dispatch
	// to that delegate.
	// Unregistered DOM events won't have a do<Type> to call, but one can
	// use 'fire' to send to a delegate.
	events: {
		onclick: "",
		onmousedown: "",
		onmouseup: ""
	},
	//* @protected
	controlParentName: "client",
	defaultKind: "Control",
	constructor: function() {
		this.controls = [];
		this.children = [];
		this.inherited(arguments);
	},
	create: function() {
		this.inherited(arguments);
		this.registerEvents();
		this.layoutKindChanged();
	},
	destroy: function() {
		this.cancelNodeMotion();
		this.unobserveSize();
		this.unregisterEvents();
		this.destroyControls();
		this.inherited(arguments);
	},
	importProps: function(inProps) {
		this.inherited(arguments);
		if (!this.owner) {
			//this.log("registering ownerless control [" + this.kindName + "] with enyo.master");
			this.owner = enyo.master;
		}
	},
	registerEvents: function() {
		if (this.wantsEvents) {
			enyo.$[this.id] = this;
		}
	},
	unregisterEvents: function() {
		if(enyo.$[this.id]===this)delete enyo.$[this.id];
	},
	initComponents: function() {
		this.createChrome(this.chrome);
		this.inherited(arguments);
	},
	createChrome: function(inInfos) {
		this.createComponents(inInfos, {isChrome: true});
	},
	createComponents: function() {
		this.inherited(arguments);
		this.discoverControlParent();
	},
	discoverControlParent: function() {
		this.controlParent = this.$[this.controlParentName] || this.controlParent;
	},
	adjustComponentProps: function(inProps) {
		this.inherited(arguments);
		inProps.container = inProps.container || this;
	},
	addControl: function(inControl) {
		inControl.parent = inControl.parent || this;
		this.controls.push(inControl);
	},
	removeControl: function(inControl) {
		return enyo.remove(inControl, this.controls);
	},
	getInstanceOwner: function() {
		return this.owner != enyo.master ? this.owner : this;
	},
	//* @public
	/**
		Returns the index of a given managed control in a component's list of controls.
		@param inControl {Component} A managed control.
		@errata Current implementation returns index in this.controls, but index in this.getControls() makes more sense.
	*/
	indexOfControl: function(inControl) {
		return enyo.indexOf(inControl, this.controls);
	},
	/**
		Returns the 'non-private managed controls', which is not actually
		the same as the 'controls' array (note: this is a problem of taxonomy).
	*/
	getControls: function() {
		var results = [];
		for (var i=0, cs=this.controls, c; c=cs[i]; i++) {
			if (!c.isChrome) {
				results.push(c);
			}
		}
		return results;
	},
	/**
		Destroys 'managed controls', the same set of controls returned by getControls.
	*/
	destroyControls: function() {
		var c$ = this.getControls();
		for (var i=0, c; c=c$[i]; i++) {
			c.destroy();
		}
	},
	/**
		Send a message to me and all my controls
	*/
	// TODO: we probably need this functionality at the component level,
	// but the Component-owner tree is different but overlapping with respect
	// to the Control-parent tree.
	broadcastMessage: function(inMessageName, inArgs) {
		var fn = inMessageName + "Handler";
		if (this[fn]) {
			//this.log(this.name + ": ", inMessageName);
			return this[fn].apply(this, inArgs);
		}
		this.broadcastToControls(inMessageName, inArgs);
	},
	/**
		Call after this control has been resized to allow it to process the size change.
		Implement a "resizeHandler" method to respond to being resized.
	*/
	// syntactic sugar for 'broadcastMessage("resize")'
	resized: function() {
		this.broadcastMessage("resize");
	},
	//* @protected
	/**
		Send a message to all my controls
	*/
	broadcastToControls: function(inMessageName, inArgs) {
		for (var i=0, cs=this.controls, c; c=cs[i]; i++) {
			c.broadcastMessage(inMessageName, inArgs);
		}
	},
	resizeHandler: function() {
		this.broadcastToControls("resize");
	},
	addChild: function(inChild) {
		// Re-parenting must be done in addChild so that recursive
		// re-parenting can occur.
		// My controlParent might have a controlParent, ad nauseum.
		if (this.controlParent && !inChild.isChrome) {
			this.appendControlParentChild(inChild);
		} else {
			if (inChild.prepend) {
				this.prependChild(inChild);
			} else {
				this.appendChild(inChild);
			}
		}
	},
	appendControlParentChild: function(inChild) {
		// The parent property must be set to reflect the new parent, but calling setParent
		// will call removeChild which is a lot of busy work.
		// addChild will automagically reset inChild.parent for us, as discussed below.
		this.controlParent.addChild(inChild);
	},
	appendChild: function(inChild) {
		inChild.parent = this;
		this.children.push(inChild);
		// FIXME: hacky, allows us to reparent a rendered control; we need better API for dynamic reparenting
		if (inChild.hasNode()) {
			inChild._append();
		}
	},
	prependChild: function(inChild) {
		inChild.parent = this;
		this.children.unshift(inChild);
		// FIXME: hacky, allows us to reparent a rendered control; we need full API for dynamic reparenting
		if (inChild.hasNode()) {
			inChild._prepend();
		}
	},
	indexOfChild: function(inChild) {
		return enyo.indexOf(inChild, this.children);
	},
	removeChild: function(inChild) {
		return enyo.remove(inChild, this.children);
	},
	layoutKindChanged: function() {
		if (this.layout) {
			this.destroyObject("layout");
		}
		this.createLayoutFromKind(this.layoutKind);
	},
	createLayoutFromKind: function(inKind) {
		var ctor = inKind && enyo.constructorForKind(inKind);
		if (ctor) {
			this.layout = new ctor(this);
		}
	},
	// FIXME: non-ideal
	// Our non-private controls can end up parented by some sub-control.
	// Iow, our controlParent may have a controlParent, etc. 
	// For now, it's easier to ask a control "who is parenting you" than to calculate
	// who the parent would be in the abstract.
	/*
	getEmpiricalChildParent: function() {
		var c = this.getControls()[0];
		return (c && c.parent) || this.controlParent || this;
	},
	*/
	teardownRender: function() {
		this.cancelNodeMotion();
		this.unobserveSize();
		this.teardownChildren();
		this.inherited(arguments);
	},
	teardownChildren: function() {
		if (this.generated) {
			for (var i=0, c; c=this.children[i]; i++) {
				c.teardownRender();
			}
		}
	},
	flow: function() {
		if (this.layout) {
			this.layout.flow(this);
		}
	},
	flowControls: function() {
		if (this.controlParent) {
			this.controlParent.flowControls();
		} else {
			this.flow();
		}
	},
	generatedFlow: function() {
		if (this.generated) {
			this.flow();
		}
	},
	getChildContent: function() {
		var results = '';
		for (var i=0, c; c=this.children[i]; i++) {
			var h = c.generateHtml();
			if (c.prepend) {
				results = h + results;
			} else {
				results += h; 
			}
		}
		return results;
	},
	getInnerHtml: function() {
		this.flow();
		return this.getChildContent() || this.content;
	},
	render: function() {
		// if it is generated, flow parent when rendering;
		// if not, we expect parent to render.
		if (this.parent) {
			this.parent.generatedFlow();
		}
		this.inherited(arguments);
	},
	renderDom: function() {
		this.teardownChildren();
		this.inherited(arguments);
	},
	renderContent: function() {
		this.teardownChildren();
		this.inherited(arguments);
	},
	rendered: function() {
		this.inherited(arguments);
		this.childrenRendered();
	},
	childrenRendered: function() {
		for (var i=0, c; c=this.children[i]; i++) {
			c.rendered(); 
		}
	},
	/** Animate the current DOM node; cancel on teardown or destruction.
	 * Returns the native Animation, or null when motion is unavailable/disabled.
	 */
	animateNode: function(frames, options) {
		this.cancelNodeMotion();
		var n=this.hasNode();
		if(!n||!n.animate||(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches))return null;
		var a=n.animate(frames,options),self=this;
		this._nodeMotion=a;
		var clear=function(){if(self._nodeMotion===a)self._nodeMotion=null;};
		a.addEventListener("finish",function(){
			var fill=a.effect&&a.effect.getTiming().fill;
			if(fill!=="forwards"&&fill!=="both")clear();
		});
		a.addEventListener("cancel",clear);
		return a;
	},
	cancelNodeMotion: function() {
		var a=this._nodeMotion;this._nodeMotion=null;
		if(a)a.cancel();
	},
	/** Observe actual container dimensions rather than the window. */
	observeSize: function(callback) {
		this.unobserveSize();
		var n=this.hasNode(),self=this;
		if(!n||!window.ResizeObserver||typeof callback!=="function")return;
		var observer=new ResizeObserver(function(entries){
			if(!self.destroyed&&self._sizeObserver===observer&&self.hasNode()===n&&entries.length)callback.call(self,entries[0].contentRect);
		});
		this._sizeObserver=observer;observer.observe(n);
	},
	unobserveSize: function() {
		if(this._sizeObserver){this._sizeObserver.disconnect();this._sizeObserver=null;}
	},
	getPublishedList: function() {
		return this.ctor.publishedList || this.makePublishedList();
	},
	makePublishedList: function() {
		var props = {showing: "", className: "", content: ""};
		var proto = this.ctor.prototype;
		var p = proto;
		while (p && (p != enyo.Control.prototype)) {
			enyo.mixin(props, p.published);
			p = p.base && p.base.prototype;
		}
		return this.ctor.publishedList = props;
	}
});

//* @protected
// bind global ids to Control references
// NOTE: Controls (that wantEvents) will not GC unless explicity destroyed as they will be referenced in this hash
enyo.$ = {};

// Default owner for ownerless-Controls to allow notifying such Controls of important system events
// like window resize.
// NOTE: such Controls will not GC unless explicity destroyed as they will be referenced by this owner
enyo.master = new enyo.Component();

// enyo.create will default to this constructor (NOTE: this is NOT a default for enyo.kind() [because 'null' is a valid base kind])
enyo.defaultKind = enyo.defaultCtor = enyo.Control;

// compatibility/webkitGesture.js

enyo.requiresWindow(function() {
window.PalmSystem || (enyo.dispatcher.features.push(function(a) {
enyo.iphoneGesture[a.type] && enyo.iphoneGesture[a.type](a);
}), enyo.iphoneGesture = {
_send: function(a, b) {
var c = {
type: a,
preventDefault: enyo.nop
};
enyo.mixin(c, b), enyo.dispatch(c);
},
// Native interactive elements and pointer-based Luna components rely on the browser click.
_native: function(a) { return !!(a.target && a.target.closest && a.target.closest("button,a[href],input,textarea,select,label,summary,[contenteditable=true],.luna-wheel,.luna-section-list,.luna-swipe,.bru-workspace-divider")); },
touchstart: function(a) {
if(this._native(a))return;
this._send("mousedown", a.changedTouches[0]), a.target && a.target.nodeName != "INPUT" && a.preventDefault();
},
touchmove: function(a) {
if(!this._native(a))this._send("mousemove", a.changedTouches[0]);
},
touchend: function(a) {
if(this._native(a))return;
this._send("mouseup", a.changedTouches[0]), this._send("click", a.changedTouches[0]);
},
connect: function() {
document.ontouchstart = enyo.dispatch, document.ontouchmove = enyo.dispatch, document.ontouchend = enyo.dispatch;
}
}, enyo.iphoneGesture.connect());
});

// compatibility/webosGesture.js

window.PalmSystem ? (enyo.dispatcher.features.push(function(a) {
enyo.webosGesture[a.type] && enyo.webosGesture[a.type](a);
}), enyo.webosGesture = {
mousedown: function(a) {
this.lastDownTarget = a.target;
}
}, Mojo = window.Mojo || {}, Mojo.handleGesture = function(a, b) {
var c = enyo.mixin({
type: a,
target: enyo.webosGesture.lastDownTarget
}, b);
enyo.dispatch(c);
}, Mojo.screenOrientationChanged = function() {}, enyo.requiresWindow(function() {
document.addEventListener("gesturestart", enyo.dispatch), document.addEventListener("gesturechange", enyo.dispatch), document.addEventListener("gestureend", enyo.dispatch);
})) : webosEvent = {
event: enyo.nop,
start: enyo.nop,
stop: enyo.nop
};

// base/layout/Grid.js

enyo.kind({
name: "enyo.Grid",
kind: enyo.Control,
cellClass: "",
create: function() {
this.inherited(arguments), this.addClass("enyo-grid");
},
addControl: function(a) {
this.inherited(arguments), a.addClass("enyo-grid-div " + this.cellClass);
}
});

// base/layout/HLayout.js

enyo.kind({
name: "enyo.HLayout",
layoutClass: "enyo-hlayout",
flow: function() {},
constructor: function(a) {
this.container = a, a.addClass(this.layoutClass), a.align && (a.domStyles["text-align"] = a.align);
},
destroy: function() {
this.container && this.container.removeClass(this.layoutClass);
}
});

// base/layout/FlexLayout.js

/**
A layout type that encapsulates the flexible box model exposed by CSS3.

Flex layouts are particularly useful for designs that need to fit objects 
to spaces. For example, say you have a header, middle section, and footer, 
and you want the header and footer to be always visible, 
with the middle section taking up the remaining space.

Note: Traditional HTML is not good at this kind of structure. 
In HTML, the sizing of objects generally proceeds from the inside out, 
which is, in a way, the opposite of fitting objects to a fixed space. 
(This dichotomy in the approach to layout is something that comes up regularly
in discussions of Web-centric vs. desktop-centric applications.)

The FlexLayout aligns controls into vertically- or horizontally-stacked boxes.
When the flex property is set on a control in a FlexLayout, the control expands
to fill the available space not occupied by other controls. If multiple controls
have their flex property set, they share the available space, each taking the
fraction specified by its own flex value divided by the total flex value. For
example, a control with flex: 5 in a layout with a total flex of 20 will take up
one-quarter (i.e., 5/20) of the available space.

The pack property specifies how controls are aligned with respect to the main axis.
Similarly, the align property specifies how controls are aligned along the
orthogonal axis.

See <a href="#enyo.HFlexLayout">enyo.HFlexLayout</a> and 
<a href="#enyo.VFlexLayout">enyo.VFlexLayout</a>.

*/
enyo.kind({
	name: "enyo.FlexLayout", 
	//* Set to one of "start", "center", "end", or "justify"
	pack: "start",
	//* Set to one of "start", "center", "end", "baseline", "stretch"
	align: "stretch",
	//* @protected
	constructor: function(inContainer) {
		// FIXME: not ideal
		this.prefix = enyo.isMoz ? "-moz" : "-webkit";
		if (inContainer) {
			// propagate settings from the container
			// TODO: containers should have layoutProps bag to support
			// arbitrary layouts. Certain extremely common layout options
			// (namely flex, pack, align) can be published as high level
			// properties that virtualize eponymous layoutProps.
			// Currently, we are simply reading these properties directly.
			this.pack = inContainer.pack || this.pack;
			this.align = inContainer.align || this.align;
		}
		this.container = inContainer;
	},
	destroy: function() {
		if (this.container) {
			delete this.container.setFlex;
			this.container.removeClass(this.flexClass);
		}
	},
	calcControlFlex: function(inControl, inExtent, inExtentNick) {
		var s = inControl.domStyles;
		if (inControl.flex) {
			return inControl.flex;
		} else if (s[inExtent] == "100%" || inControl[inExtentNick] =="fill") {
			delete s[inExtent];
			return (inControl.flex = 1);
		}
		return null;
	},
	flowExtent: function(inControls, inExtent, inExtentNick) {
		for (var i=0, c, s, f; (c=inControls[i]); i++) {
			f = this.calcControlFlex(c, inExtent, inExtentNick);
			s = c.domStyles;
			// Remember only dimensions synthesized by this layout. A child returning
			// to natural sizing must not retain an artificial 0px extent.
			var generated = c._enyoAutoFlexExtent || (c._enyoAutoFlexExtent = {});
			if (generated[inExtent] && s[inExtent] !== "0px") delete generated[inExtent];
			if (!f && generated[inExtent]) {
				delete s[inExtent];
				delete generated[inExtent];
			}
			s[this.prefix + "-box-flex"] = f;
			if (f) {
				// we redefine flex to mean 'be exactly the left over space'
				// as opposed to 'natural size plus the left over space'
				if (!s[inExtent]) {
					s[inExtent] = "0px";
					generated[inExtent] = true;
				}
				// Mozilla doesn't seem to 'stretch' correctly on this axis
				if (enyo.isMoz && inExtent == "height" && this.align == "stretch") {
					s.width = "100%";
				}
			}
		}
	},
	flow: function(inContainer) {
		var s = inContainer.domStyles;
		s[this.prefix + "-box-pack"] = inContainer.pack || this.pack;
		s[this.prefix + "-box-align"] = inContainer.align || this.align;
		inContainer.addClass(this.flexClass);
		this._flow(inContainer.children);
	}
});

/**
A horizontal <a href="#enyo.FlexLayout">flexible layout</a> that displays controls left-to-right.

To create a caption with natural width, followed by a set of three equally-spaced buttons to the right, try:

	{layoutKind: "HFlexLayout", style: "width: 500px;", components: [
		{content: "Here are some buttons:"},
		{kind: "Button", flex: 1, caption: "Left"},
		{kind: "Button", flex: 1, caption: "Center"},
		{kind: "Button", flex: 1, caption: "Right"}
	]}

To control the alignment left-to-right, change the pack property's value.
To control the alignment top-to-bottom, change the align property's value. For example, 
this creates a a set of horizontally-centered buttons positioned at the bottom of the container.

	{kind: "Control", layoutKind: "HFlexLayout", style: "width: 300px; height: 500px;",
		pack: "center", align: "end", components: [
		{kind: "Button", caption: "Left"},
		{kind: "Button", caption: "Right"}
	]}

*/
enyo.kind({
	name: "enyo.HFlexLayout", 
	//* @protected
	kind: enyo.FlexLayout,
	flexClass: "enyo-hflexbox",
	_flow: function(inControls) {
		this.flowExtent(inControls, "width", "w");
	}
});

/**
A vertical <a href="#enyo.FlexLayout">flexible layout</a> that displays controls top-to-bottom.

To create a caption with natural height, followed by a set of three equally-spaced buttons below, try:

	{layoutKind: "VFlexLayout", style: "height: 500px;", components: [
		{content: "Here are some buttons:"},
		{kind: "Button", flex: 1, caption: "Top"},
		{kind: "Button", flex: 1, caption: "Middle"},
		{kind: "Button", flex: 1, caption: "Bottom"}
	]}

To control the alignment top-to-bottom, change the pack property's value.
To control the alignment left-to-right, change the align property's value. For example, 
this creates a a set of vertically-centered buttons positioned at the right of the container.

	{kind: "Control", layoutKind: "VFlexLayout", style: "width: 300px; height: 500px;",
		pack: "center", align: "end", components: [
		{kind: "Button", caption: "Top"},
		{kind: "Button", caption: "Bottom"}
	]}
*/
enyo.kind({
	name: "enyo.VFlexLayout", 
	//* @protected
	kind: enyo.FlexLayout,
	flexClass: "enyo-vflexbox",
	_flow: function(inControls) {
		this.flowExtent(inControls, "height", "h");
	}
});

/**
An HFlexBox displays controls using an <a href="#enyo.HFlexLayout">enyo.HFlexLayout</a>.

It is equivalent to specifying a Control with layoutKind set to HFlexLayout.
*/
enyo.kind({
	name: "enyo.HFlexBox",
	//* @protected
	kind: enyo.Control,
	layoutKind: enyo.HFlexLayout
});

/**
An VFlexBox displays controls using an <a href="#enyo.VFlexLayout">enyo.VFlexLayout</a>.

It is equivalent to specifying a Control with layoutKind set to VFlexLayout.
*/
enyo.kind({
	name: "enyo.VFlexBox",
	//* @protected
	kind: enyo.Control,
	layoutKind: enyo.VFlexLayout
});

// base/scroller/ScrollStrategy.js

/**
enyo.ScrollStrategy implements scrolling dynamics simulation. It is a helper kind used
by other scroller kinds.

enyo.ScrollStrategy is not typically created in application code.
*/
enyo.kind({
	name: "enyo.ScrollStrategy",
	kind: enyo.Component,
	published: {
		vertical: true,
		horizontal: true
	},
	events: {
		onScrollStart: "scrollStart",
		onScroll: "scroll",
		onScrollStop: "scrollStop"
	},
	//* 'spring' damping returns the scroll position to a value inside the boundaries (lower provides FASTER snapback)
	kSpringDamping: 0.93,
	//* 'drag' damping resists dragging the scroll position beyond the boundaries (lower provides MORE resistance)
	kDragDamping: 0.5,
	//* 'friction' damping reduces momentum over time (lower provides MORE friction)
	kFrictionDamping: 0.97,
	//* Additional 'friction' damping applied when momentum carries the viewport into overscroll (lower provides MORE friction)
	kSnapFriction: 0.9,
	//* Scalar applied to 'flick' event velocity
	kFlickScalar: 0.01,
	//* the value used in friction() to determine if the deta (e.g. y - y0) is close enough to zero to consider as zero.
	kFrictionEpsilon: 1e-2,
	//* top snap boundary, generally 0
	topBoundary: 0,
	//* right snap boundary, generally (viewport width - content width)
	rightBoundary: 0,
	//* bottom snap boundary, generally (viewport height - content height)
	bottomBoundary: 0,
	//* left snap boundary, generally 0
	leftBoundary: 0,
	//* animation time step
	interval: 20,
	//* flag to enable frame-based animation, otherwise use time-based animation
	fixedTime: false, // legacy frame-dependent mode is still opt-in
	//* @protected
	// simulation state
	x0: 0,
	x: 0,
	y0: 0,
	y: 0,
	destroy: function() {
		this.stop();
		this.inherited(arguments);
	},
	/**
		Simple Verlet integrator for simulating Newtonian motion.
	*/
	verlet: function(p) {
		var x = this.x;
		this.x += x - this.x0;
		this.x0 = x;
		//
		var y = this.y;
		this.y += y - this.y0;
		this.y0 = y;
	},
	/**
		Boundary damping function.
		Return damped 'value' based on 'coeff' on one side of 'origin'.
	*/
	damping: function(value, origin, coeff, sign) {
		var kEpsilon = 0.5;
		//
		// this is basically just value *= coeff (generally, coeff < 1)
		//
		// 'sign' and the conditional is to force the damping to only occur 
		// on one side of the origin.
		//
		var dv = value - origin;
		// Force close-to-zero to zero
		if (Math.abs(dv) < kEpsilon) {
			return origin;
		}
		return value*sign > origin*sign ? coeff * dv + origin : value;
	},
	/**
		Dual-boundary damping function.
		Return damped 'value' based on 'coeff' when exceeding either boundary.
	*/
	boundaryDamping: function(value, aBoundary, bBoundary, coeff) {
		return this.damping(this.damping(value, aBoundary, coeff, 1), bBoundary, coeff, -1);
	},
	/**
		Simulation constraints (spring damping occurs here)
	*/
	constrain: function() {
		var y = this.boundaryDamping(this.y, this.topBoundary, this.bottomBoundary, this.kSpringDamping);
		if (y != this.y) {
			// ensure snapping introduces no velocity, add additional friction
			this.y0 = y - (this.y - this.y0) * this.kSnapFriction;
			this.y = y;
		}
		var x = this.boundaryDamping(this.x, this.leftBoundary, this.rightBoundary, this.kSpringDamping);
		if (x != this.x) {
			this.x0 = x - (this.x - this.x0) * this.kSnapFriction;
			this.x = x;
		}
	},
	/**
		The friction function
	*/
	friction: function(inEx, inEx0, inCoeff) {
		// implicit velocity
		var dp = this[inEx] - this[inEx0];
		// let close-to-zero collapse to zero (i.e. smaller than epsilon is considered zero)
		var c = Math.abs(dp) > this.kFrictionEpsilon ? inCoeff : 0;
		// reposition using damped velocity
		this[inEx] = this[inEx0] + c * dp;
	},
	// one unit of time for simulation
	frame: 10,
	// piece-wise constraint simulation
	simulate: function(t) {
		while (t >= this.frame) {
			t -= this.frame;
			if (!this.dragging) {
				this.constrain();
			}
			this.verlet();
			this.friction('y', 'y0', this.kFrictionDamping);
			this.friction('x', 'x0', this.kFrictionDamping);
		}
		return t;
	},
	animate: function() {
		if(this.destroyed)return;
		this.stop();
		var self=this, run=this._scrollRun=(this._scrollRun||0)+1;
		this._scrollActive=true;
		var now=function(){return window.performance&&performance.now?performance.now():Date.now();};
		var previous=now(),remaining=0,x0=this.x,y0=this.y;
		function frame(){
			if(!self._scrollActive||self._scrollRun!==run||self.destroyed)return;
			var current=now(),dt=Math.max(0,Math.min(80,current-previous));previous=current;
			if(self.dragging){self.y0=self.y=self.uy;self.x0=self.x=self.ux;}
			remaining=self.fixedTime&&!self.isInOverScroll()?self.interval:remaining+dt;
			var simulated=remaining>=self.frame;
			remaining=self.simulate(remaining);
			var moved=x0!==self.x||y0!==self.y;
			x0=self.x;y0=self.y;
			if(moved)self.scroll();
			else if(simulated&&!self.dragging){
				self.stop(true);
				self.scroll();
				return;
			}
			if(self._scrollActive&&self._scrollRun===run)self.job=enyo.requestAnimationFrame(frame);
		}
		this.job=enyo.requestAnimationFrame(frame);
	},
	start: function() {
		if(!this.destroyed&&!this._scrollActive){this.animate();this.doScrollStart();}
	},
	stop: function(inFireEvent) {
		var wasActive=this._scrollActive;
		this._scrollActive=false;this._scrollRun=(this._scrollRun||0)+1;
		if(this.job!=null)enyo.cancelRequestAnimationFrame(this.job);
		this.job=null;
		if(inFireEvent&&wasActive)this.doScrollStop();
	},
	startDrag: function(e) {
		this.dragging = true;
		//
		this.my = e.pageY;
		this.py = this.uy = this.y;
		//
		this.mx = e.pageX;
		this.px = this.ux = this.x;
	},
	drag: function(e) {
		if (this.dragging) {
			var dy = this.vertical ? e.pageY - this.my : 0;
			this.uy = dy + this.py;
			// provides resistance against dragging into overscroll
			this.uy = this.boundaryDamping(this.uy, this.topBoundary, this.bottomBoundary, this.kDragDamping);
			//
			var dx = this.horizontal ? e.pageX - this.mx : 0;
			this.ux = dx + this.px;
			// provides resistance against dragging into overscroll
			this.ux = this.boundaryDamping(this.ux, this.leftBoundary, this.rightBoundary, this.kDragDamping);
			//
			this.start();
			return true;
		}
	},
	dragDrop: function(e) {
		if (this.dragging && !window.PalmSystem) {
			var kSimulatedFlickScalar = 0.5;
			this.y = this.uy;
			this.y0 = this.y - (this.y - this.y0) * kSimulatedFlickScalar;
			this.x = this.ux;
			this.x0 = this.x - (this.x - this.x0) * kSimulatedFlickScalar;
		}
		this.dragging = false;
	},
	dragFinish: function() {
		this.dragging = false;
	},
	flick: function(e) {
		if (this.vertical) {
			this.y = this.y0 + e.yVel * this.kFlickScalar;
		}
		if (this.horizontal) {
			this.x = this.x0 + e.xVel * this.kFlickScalar;
		}
		this.start();
	},
	mousewheel: function(e) {
		this.stop();
		var delta=typeof e.wheelDeltaY==="number"?e.wheelDeltaY:-(e.deltaY||0)*(e.deltaMode===1?16:e.deltaMode===2?window.innerHeight:1);
		var dy=this.vertical&&isFinite(delta)?delta:0;
		this.y = this.y0 = this.y0 + dy;
		this.start();
	},
	scroll: function() {
		this.doScroll();
	},
	setScrollPosition: function(inPosition) {
		this.y = this.y0 = inPosition;
	},
	isScrolling: function() {
		return !!this._scrollActive;
	},
	isInOverScroll: function() {
		return this._scrollActive && (this.x > this.leftBoundary || this.x < this.rightBoundary || this.y > this.topBoundary || this.y < this.bottomBoundary);
	}
});

// base/scroller/ScrollFades.js

enyo.kind({
name: "enyo.ScrollFades",
kind: enyo.Control,
className: "enyo-view",
topFadeClassName: "enyo-scrollfades-top",
bottomFadeClassName: "enyo-scrollfades-bottom",
leftFadeClassName: "enyo-scrollfades-left",
rightFadeClassName: "enyo-scrollfades-right",
create: function() {
this.inherited(arguments), this.createFade("top"), this.createFade("bottom"), this.createFade("left"), this.createFade("right");
},
createFade: function(a) {
var b = this[a + "FadeClassName"];
b && this.createComponent({
name: a,
showing: !1,
className: b
});
},
showHideFades: function(a) {
var b = a.scrollTop, c = a.scrollLeft, d = a.getBoundaries();
this.$.top && this.$.top.setShowing(a.vertical && b > d.top), this.$.bottom && this.$.bottom.setShowing(a.vertical && b < d.bottom), this.$.left && this.$.left.setShowing(a.horizontal && c > d.left), this.$.right && this.$.right.setShowing(a.horizontal && c < d.right);
}
});

// base/scroller/DragScroller.js

enyo.kind({
name: "enyo.DragScroller",
kind: enyo.Control,
preventDragPropagation: !0,
published: {
horizontal: !0,
vertical: !0
},
tools: [ {
name: "scroll",
kind: "ScrollStrategy"
} ],
create: function() {
this.inherited(arguments), this.horizontalChanged(), this.verticalChanged();
},
initComponents: function() {
this.createComponents(this.tools), this.inherited(arguments);
},
horizontalChanged: function() {
this.$.scroll.setHorizontal(this.horizontal);
},
verticalChanged: function() {
this.$.scroll.setVertical(this.vertical);
},
shouldDrag: function(a) {
var b = a.vertical, c = this.horizontal, d = this.vertical;
return b && d || !b && c;
},
flickHandler: function(a, b) {
var c = Math.abs(b.xVel) > Math.abs(b.yVel) ? this.horizontal : this.vertical;
if (c) return this.$.scroll.flick(b), this.preventDragPropagation;
},
mouseholdHandler: function(a, b) {
if (this.$.scroll.isScrolling() && !this.$.scroll.isInOverScroll()) return this.$.scroll.stop(b), !0;
},
dragstartHandler: function(a, b) {
this.dragging = this.shouldDrag(b);
if (this.dragging) {
this.$.scroll.startDrag(b);
if (this.preventDragPropagation) return !0;
}
},
dragHandler: function(a, b) {
this.dragging && this.$.scroll.drag(b);
},
dragfinishHandler: function(a, b) {
this.dragging && (b.preventClick(), this.$.scroll.dragDrop(b), this.$.scroll.dragFinish(), this.dragging = !1);
},
mousewheelHandler: function(a, b) {
this.dragging || this.$.scroll.mousewheel(b);
}
});

// base/scroller/BasicScroller.js

/**
_enyo.BasicScroller_ provides touch-based scrolling for controls placed inside it.

Note that applications will typically create an <a href="#enyo.Scroller">enyo.Scroller</a>
instead of an enyo.BasicScroller.

Scroller provides a viewport in which the user can drag or flick to scroll content.
Note that a user can drag beyond a valid scroll position. When this occurs, the
scroller moves with increased tension before returning to a valid position with an
accompanying animation.

Note that the scrolling of content exceeding the size of the viewport is not automatic;
for content to scroll, it must be placed inside a scroller control.

##Scroll Axes

By default, content scrolls along both the vertical and horizontal axes.

Scrolling in either dimension can be turned on or off.  In addition, a scroller
can be set to allow scrolling only when content actually exceeds the scroller's
dimensions.

By default, the vertical axis always scrolls, whether or not the content
exceeds the scroller's height, while the horizontal axis scrolls only if content
exceeds the scroller's width. This automatic scrolling for the horizontal axis is
set via the autoHorizontal property. It can be enabled for the vertical axis
by setting autoVertical to true.

These auto properties have precedence over the horizontal and vertical properties,
which both default to true.

Thus, to disable horizontal scrolling, for example, set both the autoHorizontal and
horizontal properties to false.

	{kind: "BasicScroller", autoHorizontal: false, horizontal: false}

##Scroll Position

Scroll position can be set such that the scroller snaps to a position directly or
such that the scroller animates to a position.

To set scroll position directly, without animation, set the scrollTop and scrollLeft properties.

	buttonClick: function() {
		// don't allow scrolling beyond a left position of 500
		if (this.$.scroller.getScrollLeft() > 500) {
			this.$.scroller.setScrollLeft(500);
		}
	}

To set scroll position with animation, use the scrollTo method.

	buttonClick: function() {
		if (this.$.scroller.getScrollTop() > 100 || this.$.scroller.getScrollLeft() > 300) {
			this.$.scroller.scrollTo(100, 300);
		}
	}

It's also possible to ensure that a given scroll position is visible in a scroller's viewport
by calling the scrollIntoView method. If the scroll position is in view, the scroll position
does not change. If not, the scroll position is set to the given position.

##Sizing

A scroller control must have explicit dimensions. If it does not, it will simply expand
to fit its content and will not provide scrolling. There are a number of ways to ensure
that a scroller's dimensions are set, but most commonly, a scroller is placed inside a
flex layout and given a flex value. For example,

	{kind: "VFlexLayout", components: [
		{kind: "PageHeader", content: "A bunch of info"},
		// NOTE: the scroller has flex set to 1
		{kind: "BasicScroller", flex: 1, components: [
			{kind: "HtmlContent", srcId: "lotsOfText"}
		]},
		{kind: "Toolbar"}
	]}
*/
enyo.kind({
	name: "enyo.BasicScroller",
	kind: enyo.DragScroller,
	published: {
		scrollTop: 0,
		scrollLeft: 0,
		/**
		Enables horizontal scrolling only if content exceeds the scroller's width.
		*/
		autoHorizontal: true,
		/**
		Enables vertical scrolling only if content exceeds the scroller's height.
		*/
		autoVertical: false,
		/**
		Display fps counter
		*/
		fpsShowing: false,
		/**
		Use accelerated scrolling.
		*/
		accelerated: true
	},
	events: {
		/**
		Event that fires when scrolling starts.
		*/
		onScrollStart: "",
		/**
		Event that fires just before scroll position changes.
		*/
		onBeforeScroll: "",
		/**
		Event that fires just after scroll position changes.
		*/
		onScroll: "",
		/**
		Event that fires when scrolling stops.
		*/
		onScrollStop: ""
	},
	className: "enyo-scroller",
	//* @protected
	chrome: [
		{name: "client"}
	],
	create: function() {
		this.inherited(arguments);
		enyo.mixin(this.domAttributes, {
			onscroll: enyo.bubbler
		});
		this.fpsShowingChanged();
		this.acceleratedChanged();
	},
	rendered: function() {
		this.inherited(arguments);
		// FIXME: use preventScrollAtRendered to bypass scroll simulation.
		// There are times that we just want to update the content by calling contentChanged() or render() but don't
		// want to get scroll events.
		// In general, we should fire scroll events only when user drags the scroll region, e.g. scroll start via drag.
		if(this.hasNode()&&!this.preventScrollAtRendered)this.scheduleScrollStart();
	},
	// we choose not to let reported offset be out of bounds
	// so when overscrolling, adjust offset to be reported as if it's in bounds
	calcControlOffset: function(inControl) {
		var o = this.inherited(arguments);
		if (this.$.scroll.isInOverScroll()) {
			// discount whatever current scroll position is
			o.left += this.scrollLeft;
			o.top += this.scrollTop;
			var b = this.getBoundaries();
			// add back checked scroll position
			o.left -= Math.max(b.left, Math.min(b.right, this.scrollLeft));
			o.top -= Math.max(b.top, Math.min(b.bottom, this.scrollTop));
		}
		return o;
	},
	scrollHandler: function(inSender, e) {
		// defeat dom scrolling
		if (this.hasNode()) {
			this.node.scrollTop = 0;
			this.node.scrollLeft = 0;
		}
	},
	resizeHandler: function() {
		// FIXME: file webkit bug...
		// Keep scroll position in bounds when bounds change due to resizing
		// can do this via this.start, but it's async; stabilize is sync.
		// We choose sync so that resize calculations that rely on offsets do not give
		// unexpected values while scrolling (e.g. keeping an input in view when
		// keyboard is up: device window.carectRect)
		//this.start();
		this.stabilize();
		this.inherited(arguments);
	},
	locateScrollee: function() {
		return this.$.client;
	},
	setScrollee: function(inScrollee) {
		if (this.scrollee)  {
			this.scrollee.removeClass("enyo-scroller-scrollee");
		}
		// FIXME: temporary warning for this especially bad case.
		if (!inScrollee) {
			this.log("Setting null scrollee");
		}
		this.scrollee = inScrollee;
		this.scrollee.addClass("enyo-scroller-scrollee");
	},
	flow: function() {
		// NOTE: this is ad hoc, but seems like a reasonable place to setScrollee
		this.setScrollee(this.locateScrollee());
		this.layoutKindChanged();
		this.inherited(arguments);
	},
	layoutKindChanged: function() {
		if (this.$.client) {
			this.$.client.setLayoutKind(this.layoutKind);
		}
	},
	showingChanged: function() {
		this.inherited(arguments);
		if(this.showing)this.scheduleScrollStart();
		else this.cancelScrollStart();
	},
	fpsShowingChanged: function() {
		if (!this.$.fps && this.fpsShowing) {
			this.createChrome([{name: "fps", content: "stopped", className: "enyo-scroller-fps", parent: this}]);
			if (this.generated) {
				this.$.fps.render();
			}
		}
		if (this.$.fps) {
			this.$.fps.setShowing(this.fpsShowing);
		}
	},
	acceleratedChanged: function() {
		var p = {top: this.scrollTop, left: this.scrollLeft};
		this.scrollTop = 0;
		this.scrollLeft = 0;
		if (this.effectScroll) {
			this.effectScroll();
		}
		this.scrollTop = p.top;
		this.scrollLeft = p.left;
		this.effectScroll = this.accelerated ? this.effectScrollAccelerated : this.effectScrollNonAccelerated;
		this.effectScroll();
	},
	scheduleScrollStart:function(){
		this.cancelScrollStart();
		var self=this;
		this._scrollStartTimer=setTimeout(function(){
			self._scrollStartTimer=null;
			if(!self.destroyed&&self.showing&&self.hasNode())self.start();
		},1);
	},
	cancelScrollStart:function(){
		if(this._scrollStartTimer!=null)clearTimeout(this._scrollStartTimer);
		this._scrollStartTimer=null;
	},
	teardownRender:function(){
		this.cancelScrollStart();
		this.inherited(arguments);
	},
	destroy:function(){
		this.cancelScrollStart();
		this.inherited(arguments);
	},
	start: function() {
		var scroll=this.$ && this.$.scroll;
		if(!this.destroyed&&scroll&&!scroll.destroyed)scroll.start();
	},
	stop: function() {
		if (this.isScrolling()) {
			// do not allow scroller to be stopped out of bounds
			// by stabilizing if we're overscrolling
			var o = this.$.scroll.isInOverScroll();
			this.$.scroll.stop();
			if (o) {
				this.stabilize();
			}
		}
	},
	dragstartHandler: function(inSender, inEvent) {
		this.calcBoundaries();
		this.calcAutoScrolling();
		return this.inherited(arguments);
	},
	// this event comes from the 'scroll' object, it is fired
	// by start() call above, and also when user starts a drag interaction
	scrollStart: function(inSender) {
		this.calcBoundaries();
		this.calcAutoScrolling();
		this.scrollLeftStart = this.scrollLeft;
		this.scrollTopStart = this.scrollTop;
		this.doScrollStart();
	},
	scroll: function(inSender) {
		this.scrollLeft = -inSender.x;
		this.scrollTop = -inSender.y;
		this.doBeforeScroll();
		this.effectScroll();
		this.doScroll();
	},
	scrollStop: function(inSender) {
		if (this.fpsShowing) {
			this.$.fps.setContent(inSender.fps);
		}
		// NOTE: after a scroller stops some controls may need to reposition themselves, e.g. popup
		// send an offsetChanged message if our scroll position is changed.
		if (this.needsOffsetBroadcast || (this.scrollLeft != this.scrollLeftStart || this.scrollTop != this.scrollTopStart)) {
			this.broadcastToControls("offsetChanged");
			this.needsOffsetBroadcast = false;
		}
		this.doScrollStop();
	},
	effectScrollAccelerated: function() {
		if (this.scrollee && this.scrollee.hasNode()) {
			// NOTE: optimization, avoid using applyStyle which sets node cssText and instead set individual property.
			var s = this.scrollee.node.style;
			var ds = this.scrollee.domStyles;
			// Scroll via transform: fastest when accelerated, slowest when not
			var m = -this.scrollLeft + "px, " + -this.scrollTop + "px";
			// NOTE: translate3d prompts acceleration witout need for -webkit-transform-style: preserve-3d; style
			ds["transform"]=s.transform="translate3d("+m+",0)";
			ds["-webkit-transform"]=s.webkitTransform="translate3d("+m+",0)";
		}
	},
	effectScrollNonAccelerated: function() {
		if (this.scrollee && this.scrollee.hasNode()) {
			// NOTE: optimization, avoid using applyStyle which sets node cssText and instead set individual property.
			var s = this.scrollee.node.style;
			var ds = this.scrollee.domStyles;
			// Scroll via top: faster than transform when unaccelerated.
			// NOTE: round DOM positions for readability, review when/if webkit does some intelligent with fractional positions
			ds.top = s.top = -Math.round(this.scrollTop) + "px";
			ds.left = s.left = -Math.round(this.scrollLeft) + "px";
		}
	},
	calcBoundaries: function() {
		var sn = this.scrollee && this.scrollee.hasNode();
		if (sn && this.hasNode()) {
			// NOTE: it makes most sense to calculate our scroll h/w by asking for the scroll h/w of the parent (client) node 
			// of our scrolling content (scrollee) node [note: only Scroller has this relationship]
			// However, (non-accelerated) scrolling scrollee via top/left alters the parent's scroll h/w
			// Also when scrolling scrollee via webkitTransform (accelerated) and the client is position: absolute,
			// scrolling inexplicably alters the parent's scroll h/w (this seems to violate known transform rules).
			// So instead, we use scrollee's scroll h/w.
			// This is off by scrollee's border and margin.
			// Add border via offsetHeight - clientHeight.
			// Add margin via offsetTop. This includes margin + top, so compensate for top when we scroll using top. 
			//
			// calculate margin adjustment.
			var mh = sn.offsetTop;
			var mw = sn.offsetLeft;
			if (!this.accelerated) {
				mh += this.scrollTop;
				mw += this.scrollLeft;
			}
			// scroll h/w + (margin) + (border)
			var h = sn.scrollHeight + mh + (sn.offsetHeight - sn.clientHeight);
			var w = sn.scrollWidth + mw + (sn.offsetWidth - sn.clientWidth)
			var bounds = {
				b: Math.min(0, this.node.clientHeight - h),
				r: Math.min(0, this.node.clientWidth - w)
			}
			this.adjustBoundaries(bounds);
			this.$.scroll.bottomBoundary = bounds.b;
			this.$.scroll.rightBoundary = bounds.r;
		}
	},
	adjustBoundaries: function(inBounds) {
		// allow content to be visible when underneath a region floating over it
		// by adjusting bottom boundary by amount of scroller region that's not visible.
		//
		// FIXME: need a better name (calcModalControlBounds)
		var vb = enyo.calcModalControlBounds(this);
		var b = this.getBounds();
		inBounds.b -= Math.max(0, b.height - vb.height);
	},
	calcAutoScrolling: function() {
		// auto-detect if we should scroll
		if (this.autoHorizontal) {
			this.setHorizontal(this.$.scroll.rightBoundary !== 0);
		}
		if (this.autoVertical) {
			this.setVertical(this.$.scroll.bottomBoundary !== 0);
		}
	},
	scrollLeftChanged: function() {
		var s = this.$.scroll;
		s.x = s.x0 = -this.scrollLeft;
		if (this.scrollee) {
			// FIXME: flag needed due to direct setting of scrollLeft/Top
			this.needsOffsetBroadcast = true;
			this.start();
		}
	},
	scrollTopChanged: function() {
		var s = this.$.scroll;
		s.y = s.y0 = -this.scrollTop;
		if (this.scrollee) {
			this.needsOffsetBroadcast = true;
			this.start();
		}
	},
	// synchronously ensure a valid scroll position.
	stabilize: function() {
		// get an in bounds position
		this.calcBoundaries();
		var s = this.$.scroll;
		var y = Math.min(s.topBoundary, Math.max(s.bottomBoundary, s.y));
		var x = Math.min(s.leftBoundary, Math.max(s.rightBoundary, s.x));
		// IFF needed, sync scroll to an in bounds position
		if (y != s.y || x != s.x) {
			s.y = s.y0 = y;
			s.x = s.x0 = x;
			this.scrollStart(s);
			this.scroll(s);
			this.scrollStop(s);
		}
	},
	setScrollPositionDirect: function(inX, inY) {
		this.scrollTop = inY;
		this.scrollLeft = inX;
		// update ScrollStrategy positions
		var s = this.$.scroll;
		s.y = s.y0 = -this.scrollTop;
		s.x = s.x0 = -this.scrollLeft;
		this.effectScroll();
	},
	//* @public
	//* Returns true if the scroller is scrolling when called.
	isScrolling: function() {
		return this.$.scroll.isScrolling();
	},
	/**
	Returns an object describing the scroll boundaries, which are the dimensions
	of scrolling content. For example, if getBoundaries returns

		{top: 0, left: 0, bottom: 1000, left: 1000}

	then the scrolling content is 1000 by 1000.
	*/
	getBoundaries: function() {
		this.calcBoundaries();
		var s = this.$.scroll;
		return {top: s.topBoundary, right: -s.rightBoundary, bottom: -s.bottomBoundary, left: s.leftBoundary};
	},
	// NOTE: Yip/Orvell method for determining scroller instantaneous velocity
	// FIXME: should probably be in ScrollStrategy.
	// FIXME: incorrect if called when scroller is in overscroll region
	// because does not account for additional overscroll damping.
	/**
	Animates a scroll to the specified position.
	*/
	scrollTo: function(inY, inX) {
		var s = this.$.scroll;
		// note: choosing to not use !== so that we catch null and undefined)
		if (inY != null) {
			s.y = s.y0 - (inY + s.y0) * (1 - s.kFrictionDamping);
		}
		if (inX != null) {
			s.x = s.x0 - (inX + s.x0) * (1 - s.kFrictionDamping);
		}
		s.start();
	},
	/**
	Ensures that the specified position is displayed in the viewport.
	If the position is not currently in view, the specified position
	is scrolled to directly, without animation.
	*/
	scrollIntoView: function(inY, inX) {
		if (this.hasNode()) {
			this.stop();
			var b = this.getBoundaries();
			var h = this.node.clientHeight;
			var w = this.node.clientWidth;
			if ((inY < this.scrollTop) || (inY > this.scrollTop + h)) {
				this.setScrollTop(Math.max(b.top, Math.min(b.bottom, inY)));
			}
			if ((inX < this.scrollLeft) || (inX > this.scrollLeft + w)) {
				this.setScrollLeft(Math.max(b.left, Math.min(b.right, inX)));
			}
		}
		// FIXME: should only be necessary to ensure a no-op move keeps the scroller in bounds
		// which should not be necessary. can we remove this?
		this.start();
	},
	//* @protected
	scrollOffsetIntoView: function(inY, inX, inHeight) {
		if (this.hasNode()) {
			this.stop();
			var b = enyo.calcModalControlBounds(this);
			b.bottom = b.top + b.height;
			b.right = b.left + b.width;
			if (inY != undefined) {
				// add some sluff!!
				var sluff = 10;
				b.top += sluff;
				b.bottom -= (inHeight || 0) + sluff;
				if (inY < b.top) {
					this.setScrollTop(this.scrollTop + inY - b.top);
				} else if (inY > b.bottom) {
					this.setScrollTop(this.scrollTop + inY - b.bottom);
				}
			}
			if (inX != undefined) {
				if (inX < b.left) {
					this.setScrollLeft(this.scrollLeft + inX - b.left);
				} else if (inX > b.right) {
					this.setScrollLeft(this.scrollLeft + inX - b.right);
				}
			}
			this.start();
		}
	},
	//* @public
	/**
	Sets the scroll position to the bottom of the content, without animation.
	*/
	scrollToBottom: function() {
		this.scrollIntoView(9e6, 0);
	}
});

// base/scroller/Scroller.js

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

// base/scroller/TransformScroller.js

enyo.kind({
name: "enyo.TransformScroller",
kind: enyo.Scroller,
effectScroll: function() {
if (this.scrollee && this.scrollee.hasNode()) {
var a = -this.scrollLeft + "px, " + -this.scrollTop + "px";
this.scrollee.node.style.webkitTransform = "translate3d(" + a + ",0)";
}
}
});

// base/scroller/SnapScroller.js

enyo.kind({
name: "enyo.SnapScroller",
kind: enyo.BasicScroller,
published: {
index: 0
},
events: {
onSnap: "",
onSnapFinish: ""
},
layoutKind: "HFlexLayout",
dragSnapWidth: 0,
revealAmount: 0,
create: function() {
this.inherited(arguments), this.$.scroll.kFrictionDamping = .85;
},
layoutKindChanged: function() {
this.inherited(arguments), this.scrollH = this.layoutKind == "HFlexLayout";
var a = this.revealAmount + "px";
this.$.client.applyStyle("padding", this.scrollH ? "0 " + a : a + " 0");
},
indexChanged: function() {
var a = this.calcPos(this.index);
a !== undefined && this.scrollToDirect(a);
},
getCurrentPos: function() {
return this.scrollH ? this.getScrollLeft() : this.getScrollTop();
},
scrollStart: function() {
this.inherited(arguments), this.startPos = this.getCurrentPos();
},
scroll: function(a) {
this.inherited(arguments), this.pos = this.getCurrentPos(), this.goPrev = this.pos0 != this.pos ? this.pos0 > this.pos : this.goPrev;
if (this.dragging) this.snapable = !0; else if (this.snapable && this.startPos !== this.pos) {
var b = this.getBoundaries();
this.pos > b[this.scrollH ? "left" : "top"] && this.pos < b[this.scrollH ? "right" : "bottom"] && (this.snapable = !1, this.snap());
} else this.snapping || (this.snapable = !0);
this.pos0 = this.pos;
},
scrollStop: function() {
if (this.snapping) {
this.snapping = !1;
if (this.index != this.oldIndex) {
var a = this.getCurrentPos();
this.snapPos != a && Math.abs(this.snapPos - a) < 1 && this.scrollToDirect(this.snapPos), this.snapFinish();
}
this.inherited(arguments);
}
},
snapFinish: function() {
this.doSnapFinish();
},
snapScrollTo: function(a) {
this.snapPos = a, this.pos = a, this.snapping = !0, this.snapable = !1, this.scrollH ? this.scrollTo(0, a) : this.scrollTo(a, 0);
},
scrollToDirect: function(a) {
this.calcBoundaries(), this.stop(), this.pos = a, this.scrollH ? this.setScrollPositionDirect(a, 0) : this.setScrollPositionDirect(0, a);
},
calcSnapScroll: function() {
for (var a = 0, b = this.getControls(), c, d; c = b[a]; a++) {
d = c.hasNode()["offset" + (this.scrollH ? "Left" : "Top")] - this.revealAmount;
if (this.pos < d) {
var e = this.scrollH ? c.hasNode().clientWidth : c.hasNode().clientHeight, f = Math.abs(this.pos + (this.goPrev ? 0 : e) - d) > this.dragSnapWidth;
return f ? this.goPrev ? a - 1 : a : this.index;
}
}
},
calcPos: function(a) {
var b = this.getControls()[a];
if (b && b.hasNode()) return b.hasNode()["offset" + (this.scrollH ? "Left" : "Top")] - this.revealAmount;
},
snap: function() {
var a = this.calcSnapScroll();
a !== undefined && this.snapTo(a);
},
snapTo: function(a) {
this.oldIndex = this.index;
var b = this.calcPos(a);
b !== undefined && (this.index = a, this.snapScrollTo(b), this.index != this.oldIndex && this.doSnap(a));
},
previous: function() {
!this.snapping && this.snapTo(this.index - 1);
},
next: function() {
!this.snapping && this.snapTo(this.index + 1);
}
});

// base/scroller/FadeScroller.js

enyo.kind({
name: "enyo.FadeScroller",
kind: enyo.Scroller,
initComponents: function() {
this.createChrome([ {
kind: "ScrollFades"
} ]), this.inherited(arguments);
},
scroll: function(a) {
this.inherited(arguments), this.$.scrollFades.showHideFades(this);
}
});

// base/list/Flyweight.js

enyo.kind({
name: "enyo.Flyweight",
kind: enyo.Control,
events: {
onNodeChange: "",
onDecorateEvent: ""
},
captureDomEvent: function(a) {
var b = a.type;
b == "dragfinish" && (this.capturedDragging = !1), (b == "flick" || !this.capturedDragging && b != "mousemove" && b != "mouseover" && b != "mouseout") && this.setNodeByEvent(a), this.doDecorateEvent(a), b == "dragstart" && (this.capturedDragging = !0);
},
setNodeByEvent: function(a) {
var b = this.findNode(a.target);
b && (b != this.node || this.needsNode) && (this.setNode(b), this.doNodeChange(b), this.needsNode = !1);
},
findNode: function(a) {
var b = a;
while (b) {
if (b.id == this.id) return b;
b = b.parentNode;
}
},
disableNodeAccess: function() {
this.disEnableNodeAccess(this, !0);
},
enableNodeAccess: function() {
this.disEnableNodeAccess(this);
},
disEnableNodeAccess: function(a, b) {
this._disEnableNodeAccess(a, b) && this.disEnableChildrenNodeAccess(a, b);
},
_disEnableNodeAccess: function(a, b) {
if (b) {
if (!a._hasNode) return a._hasNode = a.hasNode, a.hasNode = enyo.nop, !0;
} else if (a._hasNode) return a.hasNode = a._hasNode, delete a._hasNode, !0;
},
disEnableChildrenNodeAccess: function(a, b) {
for (var c = 0, d = a.children, e; e = d[c]; c++) this.disEnableNodeAccess(e, b);
},
setNode: function(a) {
this.inherited(arguments), this.assignChildrenNodes(this);
},
assignChildrenNodes: function(a) {
for (var b = 0, c = a.children, d, e; d = c[b]; b++) e = this.findControlNode(d, a.node, b), e ? (d.node = e, this.assignChildrenNodes(d)) : d.teardownRender();
},
findControlNode: function(a, b, c) {
var d = a.id, e = b && b.childNodes[c];
return e && e.id == d ? e : b && b.querySelector("[id=" + d + "]");
}
}), enyo.Flyweight.callWithoutNode = function(a, b) {
var c = a.hasNode(), d = a.hasNode;
a.node = null, a.hasNode = enyo.nop, b(), a.node = c, a.hasNode = d;
};

// base/list/StateManager.js

enyo.kind({
name: "enyo.StateManager",
kind: enyo.Component,
published: {
control: null
},
create: function() {
this.inherited(arguments), this.state = [];
},
controlChanged: function() {
this.clear(), this.defaultState = null, this.makeDefaultState();
},
makeDefaultState: function() {
var a = {};
return this.read(this.control, a), a;
},
getDefaultState: function() {
return this.defaultState || (this.defaultState = this.makeDefaultState()), this.copyState(this.defaultState);
},
clear: function() {
this.state = [];
},
fetch: function(a) {
return this.state[a] || (this.state[a] = {});
},
save: function(a) {
this.read(this.control, this.fetch(a));
},
restore: function(a) {
this.state[a] || (this.state[a] = this.getDefaultState()), this.write(this.control, this.fetch(a));
},
read: function(a, b) {
this.readControl(a, b), this.readChildren(a, b);
},
readControl: function(a, b) {
var c, d = a.getPublishedList();
for (c in d) b[c] = a[c];
for (c in a.statified) b[c] = a[c];
b.domStyles = enyo.clone(a.domStyles), b.domAttributes = enyo.clone(a.domAttributes);
},
readChildren: function(a, b) {
var c = b.children = b.children || {};
for (var d = 0, e = a.children, f, g; f = e[d]; d++) f.captureState !== !1 && (g = c[f.id] || (c[f.id] = {}), this.read(f, g));
},
write: function(a, b) {
this.writeControl(a, b), this.writeChildren(a, b);
},
writeControl: function(a, b) {
for (var c in b) c != "children" && (a[c] = b[c]);
},
writeChildren: function(a, b) {
var c = b.children;
for (var d = 0, e = a.children, f, g; f = e[d]; d++) g = c[f.id], g && this.write(f, g);
},
copyState: function(a) {
var b = enyo.clone(a);
return b.domStyles = enyo.clone(b.domStyles), b.domAttributes = enyo.clone(b.domAttributes), this.copyChildrenState(b, a), b;
},
copyChildrenState: function(a, b) {
a.children = {};
var c = b.children;
for (var d in c) a.children[d] = this.copyState(c[d]);
}
});

// base/list/RowServer.js

enyo.kind({
name: "enyo.RowServer",
kind: enyo.Control,
events: {
onSetupRow: ""
},
chrome: [ {
name: "client",
kind: "Flyweight",
onNodeChange: "clientNodeChanged",
onDecorateEvent: "clientDecorateEvent"
}, {
name: "state",
kind: "StateManager"
} ],
lastIndex: null,
create: function() {
this.inherited(arguments), this.$.client.generateHtml(), this.$.state.setControl(this.$.client);
},
prepareRow: function(a) {
this.transitionRow(a);
var b = this.controlsToRow(a);
return b || this.disableNodeAccess(), b;
},
generateHtml: function() {
return "";
},
generateRow: function(a) {
var b;
this.lastIndex != null && (this.saveCurrentState(), this.lastIndex = null), this._nodesDisabled || this.disableNodeAccess(), this.$.state.restore(a);
var c = this.formatRow(a);
return c !== undefined && (c === null ? b = " " : c && (this.$.client.domAttributes.rowIndex = a, b = this.getChildContent(), this.$.state.save(a))), this.$.client.needsNode = !0, b;
},
formatRow: function(a) {
return this.doSetupRow(a);
},
clearState: function() {
this.lastIndex = null, this.$.state.clear();
},
saveCurrentState: function() {
this.lastIndex != null && this.$.state.save(this.lastIndex);
},
clientDecorateEvent: function(a, b) {
b.rowIndex = this.rowIndex;
},
clientNodeChanged: function(a, b) {
var c = this.fetchRowIndex();
this.transitionRow(c);
},
disableNodeAccess: function() {
this.$.client.disableNodeAccess(), this._nodesDisabled = !0;
},
enableNodeAccess: function() {
this.$.client.enableNodeAccess(), this._nodesDisabled = !1;
},
transitionRow: function(a) {
this.rowIndex = a, a != this.lastIndex && (this.lastIndex != null && this.$.state.save(this.lastIndex), this.lastIndex = a, this.$.state.restore(a)), this.enableNodeAccess();
},
controlsToRow: function(a) {
var b = this.fetchRowNode(a);
if (b) return this.$.client.setNode(b), !0;
},
fetchRowNode: function(a) {
var b = this.getParentNode();
if (b) {
var c = b.querySelectorAll('[rowindex="' + a + '"]');
for (var d = 0, e; e = c[d]; d++) if (e.id == this.$.client.id) return e;
}
},
fetchRowIndex: function(a) {
var b = a || this.$.client, c = b.node;
if (c) return this.fetchRowIndexByNode(c);
},
fetchRowIndexByNode: function(a) {
var b, c = a, d = this.getParentNode();
while (c && c.getAttribute && c != d) {
b = c.getAttribute("rowIndex");
if (b !== null) return Number(b);
c = c.parentNode;
}
}
});

// base/repeaters/Repeater.js

enyo.kind({
name: "enyo.Repeater",
kind: enyo.Control,
published: {
shouldDecorateRows: !0
},
events: {
onSetupRow: ""
},
getChildContent: function() {
return this.build(), this.inherited(arguments);
},
build: function() {
this.destroyControls();
for (var a = 0, b; b = this.doSetupRow(a); a++) b = enyo.isArray(b) ? b : [ b ], this.shouldDecorateRows && this.decorateRow(b, a), this.createComponents(b, {
owner: this.owner
});
},
decorateRow: function(a, b) {
for (var c = 0, d; d = a[c]; c++) d.rowIndex = b;
}
});

// base/repeaters/VirtualRepeater.js

enyo.kind({
name: "enyo.VirtualRepeater",
kind: enyo.Control,
events: {
onSetupRow: ""
},
published: {
accelerated: !1,
stripSize: 10
},
chrome: [ {
name: "client",
kind: enyo.RowServer,
onSetupRow: "doSetupRow"
} ],
getInnerHtml: function() {
this.$.client.clearState();
var a = this.accelerated ? ' class="enyo-virtual-repeater-strip"' : "", b = "", c = 0;
do {
b += "<div" + a + ">";
for (var d = 0, e; d < this.stripSize && (e = this.$.client.generateRow(c)); c++, d++) b += e;
b += "</div>";
} while (e);
return b;
},
renderRow: function(a) {
this.prepareRow(a), this.doSetupRow(a);
},
prepareRow: function(a) {
return this.$.client.prepareRow(a);
},
controlsToRow: function(a) {
this.$.client.controlsToRow(a);
},
fetchRowIndex: function() {
return this.$.client.fetchRowIndex();
},
fetchRowNode: function(a) {
return this.$.client.fetchRowNode(a);
},
fetchRowIndexByNode: function(a) {
return this.$.client.fetchRowIndexByNode(a);
}
});

// base/controls/LazyControl.js

enyo.kind({
name: "enyo.LazyControl",
kind: enyo.Control,
lazy: !0,
initComponents: function() {
this.lazy || (this.inherited(arguments), this.componentsReady());
},
componentsReady: function() {},
validateComponents: function() {
this.lazy && (this.lazy = !1, this.initComponents(), this.owner && this.owner.discoverControlParent && this.owner.discoverControlParent(), this.hasNode() && this.render());
}
});

// base/controls/Image.js

enyo.kind({
name: "enyo.Image",
kind: enyo.Control,
published: {
src: "$base-themes-default-theme/images/blank.gif"
},
nodeTag: "img",
create: function() {
this.inherited(arguments), enyo.mixin(this.domAttributes, {
onerror: enyo.bubbler,
draggable: !1
}), this.onload && (this.domAttributes.onload = enyo.bubbler), this.srcChanged();
},
srcChanged: function() {
this.setAttribute("src", enyo.path.rewrite(this.src));
},
renderDomContent: function() {}
});

// base/controls/Stateful.js

enyo.kind({
name: "enyo.Stateful",
kind: enyo.Control,
published: {
cssNamespace: "enyo"
},
setState: function(a, b) {
this.addRemoveClass(this.cssNamespace + "-" + a, Boolean(b));
},
stateChanged: function(a) {
this.setState(a, this[a]);
}
});

// base/controls/CustomButton.js

/**
A CustomButton is a button without any visual treatment. It should be used when a button primitive with unique appearance is desired.
Typically, a CSS class is specified via the className property. CustomButton implements mouse handling for a well-defined set of states.
Initialize a button as follows:

	{kind: "CustomButton", caption: "OK", className: "myButton", onclick: "buttonClick"}

Set the toggling property to true to create a button with toggling behavior of down when clicked and up when clicked again.
*/
enyo.kind({
	name: "enyo.CustomButton",
	kind: enyo.Stateful,
	cssNamespace: "enyo-button",
	className: "enyo-custom-button",
	published: {
		caption: "",
		disabled: false,
		isDefault: false,
		down: false,
		depressed: false,
		hot: false,
		toggling: false,
		allowDrag: false
	},
	//* @protected
	create: function() {
		this.inherited(arguments);
		// FIXME: transitional, allow label (this may replace caption)
		this.caption = this.caption || this.label || this.content;
		this.captionChanged();
		this.disabledChanged();
		this.isDefaultChanged();
		this.downChanged();
		this.depressedChanged();
	},
	captionChanged: function() {
		this.setContent(this.caption);
	},
	disabledChanged: function() {
		this.stateChanged("disabled");
		if(this.disabled){this.setDown(false);this.setHot(false);this.drag=false;}
	},
	isDefaultChanged: function() {
		this.stateChanged("isDefault");
	},
	downChanged: function() {
		this.stateChanged("down");
	},
	hotChanged: function() {
		this.stateChanged("hot");
	},
	depressedChanged: function() {
		this.stateChanged("depressed");
	},
	mouseoverHandler: function(inSender, e) {
		this.setHot(true);
	},
	mouseoutHandler: function(inSender, e) {
		this.setHot(false);
		this.setDown(false);
	},
	mousedownHandler: function(inSender, e) {
		if (!this.disabled) {
			this.setDown(true);
			return this.doMousedown(e);
		}
	},
	mouseupHandler: function(inSender, e) {
		if (!this.disabled && this.down) {
			this.setDown(false);
			return this.doMouseup(e);
		}
	},
	// FIXME: flick should not be required to reset down state as mouseup + mouseout specify all
	// cases where down should be set to false; however, on device, occasionally when flicking
	// the mouseup or mouseout is simply not sent. This behavior occurs even on a simple, non-enyo test.
	// Therefore, it's necessary to turn off down on flick.
	flickHandler: function(inSender, e) {
		if (!this.disabled && this.down) {
			this.setDown(false);
		}
	},
	clickHandler: function(inSender, e) {
		if (!this.disabled) {
			if (this.toggling) {
				this.setDepressed(!this.depressed);
			}
			return this.doClick(e);
		}
	},
	dragstartHandler: function() {
		// We have to differentiate drags from clicks on buttons.
		// 'allowDrag' controls whether drags are allowed at all
		// on buttons. If drags are allowed, only non-drag clicks
		// are recognized as clicks.
		if (this.allowDrag) {
			this.setDown(false);
		} else {
			// if you push down a button, the button needs to retain this down state
			// iff the pointer is over the button, until the button is released
			// this flag let's us update the down state in dragover/dragout handlers
			this.drag = !this.disabled;
			// prevent dragging because we want to track
			// button clicks with priority
			return true;
		}
	},
	dragoverHandler: function(inSender, inEvent) {
		// if we are dragging on this button, we need to be down
		// when over (and not-down when out, see mouseoutHandler)
		// we don't use dragoutHandler because it will only fire
		// if hysteresis is satisfied while over this object
		// (in other words, the drag may not actually start until
		// the pointer is already out of this node)
		if (this.drag && !this.down) {
			this.setDown(true);
		}
	},
	dragfinishHandler: function(inSender, inEvent) {
		this.drag = false;
		this.setDown(false);
		// if we allow drags on this button, then 
		// we never allow click after drag
		if (this.allowDrag) {
			inEvent.preventClick();
		}
	}
});

/** A real HTML button for modern apps. Retains Enyo events and native keyboard semantics. */
enyo.kind({
	name:"enyo.MotionButton",
	kind:enyo.Control,
	nodeTag:"button",
	requiresDomMousedown:true,
	requiresDomClick:true,
	className:"enyo-motion-button",
	domAttributes:{type:"button"},
	published:{disabled:false,busy:false},
	create:function(){this.inherited(arguments);this.busyChanged();},
	disabledChanged:function(){this.setAttribute("disabled",this.disabled||this.busy?"disabled":null);},
	busyChanged:function(){this.disabledChanged();this.setAttribute("aria-busy",this.busy?"true":null);}
});

// base/controls/Button.js

enyo.kind({
name: "enyo.Button",
kind: enyo.CustomButton,
className: "enyo-button",
create: function() {
this.inherited(arguments), this.caption = this.caption || this.label || this.content || this.onclick || "Button", this.captionChanged();
}
});

// base/controls/AjaxContent.js

enyo.kind({
name: "enyo.AjaxContent",
kind: enyo.Control,
published: {
url: ""
},
events: {
onContentChanged: ""
},
create: function() {
this.inherited(arguments), this.urlChanged();
},
urlChanged: function() {
this.url && enyo.xhrGet({
url: this.url,
load: enyo.hitch(this, "_loaded")
});
},
_loaded: function(a, b) {
this.setContent(a);
},
contentChanged: function() {
this.doContentChanged(), this.inherited(arguments);
}
}), enyo.Html = enyo.AjaxContent;

// base/controls/HtmlContent.js

enyo.kind({
name: "enyo.HtmlContent",
kind: enyo.Control,
published: {
srcId: ""
},
events: {
onLinkClick: ""
},
requiresDomClick: !0,
allowHtml: !0,
create: function() {
this.inherited(arguments), this.idChanged();
},
idChanged: function() {
var a = enyo.byId(this.srcId);
a && (a.nodeType == 1 ? (this.setContent(a.innerHTML), a.style.display = "none") : this.setContent(a.textContent));
},
findLink: function(a, b) {
var c = a;
while (c && c != b) {
if (c.href) return c.href;
c = c.parentNode;
}
},
clickHandler: function(a, b) {
var c = this.findLink(b.target, this.hasNode());
return c ? (this.doLinkClick(c, b), b.preventDefault(), !0) : b.didDrag ? !0 : this.doClick();
}
});

// base/controls/BasicInput.js

enyo.kind({
name: "enyo.BasicInput",
kind: enyo.Control,
published: {
value: "",
disabled: !1,
readonly: !1,
placeholder: "",
placeholderClassName: "",
disabledClassName: "enyo-input-disabled",
tabIndex: ""
},
events: {
onfocus: "",
onblur: "",
onchange: "",
onkeypress: ""
},
nodeTag: "input",
requiresDomMousedown: !0,
create: function() {
this.inherited(arguments), this.placeholder = this.placeholder || this.hint || "", enyo.mixin(this.domAttributes, {
onfocus: enyo.bubbler,
onblur: enyo.bubbler
}), this.disabledChanged(), this.readonlyChanged(), this.valueChanged(), this.placeholderChanged();
},
getDomValue: function() {
if (this.hasNode()) return this.node.value;
},
setDomValue: function(a) {
this.setAttribute("value", a), this.hasNode() && (this.node.value = a), this.isEmpty() || this.addRemovePlaceholderClassName(!1);
},
mousedownHandler: function(a, b) {
return this.disabled && b.preventDefault(), this.fire("mousedown", b);
},
changeHandler: function(a, b) {
this.domAttributes.value = this.getValue(), this.doChange(b);
},
isEmpty: function() {
return !this.getValue();
},
getValue: function() {
if (this.hasNode()) {
var a = this.getDomValue();
enyo.isString(a) && (this.value = a);
}
return this.value;
},
valueChanged: function() {
this.setDomValue(this.value);
},
disabledChanged: function() {
this.setAttribute("disabled", this.disabled ? "disabled" : null), this.addRemoveClass(this.disabledClassName, this.disabled);
},
readonlyChanged: function() {
this.setAttribute("readonly", this.readonly ? "readonly" : null);
},
placeholderChanged: function() {
this.setAttribute("placeholder", this.placeholder);
},
tabIndexChanged: function() {
this.setAttribute("tabindex", this.tabIndex);
},
focusHandler: function(a, b) {
return this.didFocus = !0, this.hasNode() && this.isEmpty() && this.updatePlaceholder(!1), this.disabled ? !0 : this.doFocus();
},
blurHandler: function(a, b) {
return this.didFocus = !1, this.isEmpty() && this.updatePlaceholder(!0), this.doBlur();
},
updatePlaceholder: function(a) {
this.addRemovePlaceholderClassName(a);
},
addRemovePlaceholderClassName: function(a) {
this.addRemoveClass(this.placeholderClassName, a);
},
forceFocus: function(a, b) {
b ? this.applyFocus(a) : enyo.asyncMethod(this, "applyFocus", a);
},
applyFocus: function(a) {
this.hasNode() && (this.node.focus(), a && a());
},
forceBlur: function(a, b) {
b ? this.applyBlur(a) : enyo.asyncMethod(this, "applyBlur", a);
},
applyBlur: function(a) {
this.hasNode() && (this.node.blur(), a && a());
},
forceSelect: function(a, b) {
b ? this.applySelect(a) : enyo.asyncMethod(this, "applySelect", a);
},
applySelect: function(a) {
this.hasNode() && (this.node.select(), a && a());
},
hasFocus: function() {
if (this.hasNode()) return Boolean(this.node.parentNode.querySelector(this.nodeTag + ":focus"));
}
}), enyo.requiresWindow(function() {
window.PalmSystem && (enyo.BasicInput.prototype.requiresDomMousedown = !1);
});

// base/controls/Input.js

enyo.kind({
name: "enyo.Input",
kind: enyo.Control,
published: {
hint: enyo._$L("Tap Here To Type"),
value: "",
tabIndex: "",
spellcheck: !0,
autocorrect: !0,
autoKeyModifier: "",
autoCapitalize: "sentence",
autoEmoticons: !1,
autoLinking: !1,
autoWordComplete: !0,
inputType: "",
inputClassName: "",
focusClassName: "enyo-input-focus",
spacingClassName: "enyo-input-spacing",
alwaysLooksFocused: !1,
selection: null,
disabled: !1,
changeOnInput: !1,
keypressInputDelay: 0,
styled: !0,
selectAllOnFocus: !1
},
events: {
onfocus: "",
onblur: "",
onchange: "",
oninput: "",
onmousedown: "",
onmouseup: "",
onkeypress: ""
},
className: "enyo-input",
chrome: [ {
name: "input",
flex: 1,
kind: enyo.BasicInput,
className: "enyo-input-input"
} ],
clientChrome: [ {
name: "client",
kind: "HFlexBox",
align: "center"
} ],
create: function() {
this.inherited(arguments), this.updateSpacingControl(), this.disabledChanged(), this.inputTypeChanged(), this.tabIndexChanged(), this.valueChanged(), this.hintChanged(), this.alwaysLooksFocusedChanged(), this.inputClassNameChanged(), this.styledChanged(), this.applySmartTextOptions();
},
destroy: function() {
this.stopInputDelayJob(), this.inherited(arguments);
},
addControl: function(a) {
!a.isChrome && !this.$.client && (this.createChrome(this.clientChrome), this.$.input.setParent(this.$.client), this.updateSpacingControl()), this.inherited(arguments);
},
selectAllHandler: function() {
document.execCommand("selectAll");
},
cutHandler: function() {
document.execCommand("cut");
},
copyHandler: function() {
document.execCommand("copy");
},
pasteHandler: function() {
PalmSystem && PalmSystem.paste && PalmSystem.paste();
},
mousedownHandler: function(a, b) {
var c = this.doMousedown(b);
return this.chromeMousedown = b.dispatchTarget != this.$.input ? b : null, this.chromeMousedown && this.handleChromeMousedown(b), c;
},
handleChromeMousedown: function(a) {
a.chromeEventPrevented = a.prevented, a.preventDefault(), a.preventDefault = function() {
a.chromeEventPrevented = !0;
};
},
focusHandler: function(a, b) {
return this.styled && !this.alwaysLooksFocused && this.addClass(this.focusClassName), this.selectAllOnFocus && this.forceSelect(), this.doFocus(b);
},
mouseupHandler: function(a, b) {
return this.chromeMousedown && !this.disabled && !b.didDrag && !this.chromeMousedown.chromeEventPrevented && this.forceFocus(null, !0), this.doMouseup(b);
},
blurHandler: function(a, b) {
return this.alwaysLooksFocused || this.removeClass(this.focusClassName), this.selectAllOnFocus && document.execCommand("Unselect"), this.doBlur(b);
},
clickHandler: function(a, b) {
return this.disabled ? !0 : this.doClick(b);
},
rendered: function() {
this.inherited(arguments), this.selectionChanged();
},
inputClassNameChanged: function() {
this.$.input.addClass(this.inputClassName);
},
alwaysLooksFocusedChanged: function() {
this.alwaysLooksFocused && this.styled && this.addClass(this.focusClassName);
},
inputTypeChanged: function() {
this.$.input.domAttributes.type = this.inputType, this.hasNode() && this.$.input.render();
},
valueChanged: function() {
this.$.input.setValue(this.value);
},
getDomValue: function() {
return this.$.input.getDomValue();
},
getValue: function() {
return this.$.input.getValue();
},
tabIndexChanged: function() {
this.$.input.setTabIndex(this.tabIndex);
},
changeHandler: function(a, b) {
return this.changeOnInput || (this.value = a.getValue(), this.doChange(b, this.value)), !0;
},
inputHandler: function(a, b) {
this.value = a.getValue();
if (this.keypressInputDelay) {
var c = enyo.bind(this, "processInputEvent", b);
enyo.job(this.id + "-inputDelay", c, Number(this.keypressInputDelay));
} else this.processInputEvent(b);
return !0;
},
processInputEvent: function(a) {
this.doInput(a, this.value), this.changeOnInput && this.doChange(a, this.value);
},
keypressInputDelayChanged: function() {
this.stopInputDelayJob();
},
stopInputDelayJob: function() {
enyo.job.stop(this.id + "-inputDelay");
},
selectionChanged: function() {
var a = this.$.input.hasNode();
a && this.selection && (a.selectionStart = this.selection.start, a.selectionEnd = this.selection.end);
},
getSelection: function() {
var a = this.$.input.hasNode();
return a ? {
start: a.selectionStart,
end: a.selectionEnd
} : {
start: 0,
end: 0
};
},
disabledChanged: function() {
this.$.input.setDisabled(this.disabled);
},
hintChanged: function() {
this.$.input.setPlaceholder(this.hint);
},
autoKeyModifierChanged: function() {
this.$.input.setAttribute("x-palm-text-entry", this.autoKeyModifier ? this.autoKeyModifier : null);
},
autoCapitalizeChanged: function() {
this.autoCapitalize === "lowercase" ? (this.$.input.setAttribute("x-palm-disable-auto-cap", "true"), this.$.input.setAttribute("x-palm-title-cap", null)) : (this.$.input.setAttribute("x-palm-disable-auto-cap", null), this.$.input.setAttribute("x-palm-title-cap", this.autoCapitalize === "title" ? !0 : null));
},
autocorrectChanged: function() {
this.$.input.setAttribute("autocorrect", this.autocorrect ? "on" : "off");
},
spellcheckChanged: function() {
this.$.input.setAttribute("spellcheck", !!this.spellcheck);
},
autoLinkingChanged: function() {
this.$.input.setAttribute("x-palm-enable-linker", this.autoLinking ? this.autoLinking : null);
},
autoEmoticonsChanged: function() {
this.$.input.setAttribute("x-palm-enable-emoticons", this.autoEmoticons ? this.autoEmoticons : null);
},
autoWordCompleteChanged: function() {
this.$.input.setAttribute("x-palm-word-completions", this.autoWordComplete ? null : "disabled");
},
applySmartTextOptions: function() {
this.spellcheckChanged(), this.autoWordCompleteChanged(), this.autocorrectChanged(), this.autoLinkingChanged(), this.autoEmoticonsChanged(), this.autoCapitalizeChanged(), this.autoKeyModifierChanged();
},
updateSpacingControl: function() {
var a = this.$.client || this.$.input;
a != this.spacingControl && (this.spacingControl && this.spacingControl.removeClass(this.spacingClassName), this.spacingControl = a), this.spacingClassNameChanged();
},
spacingClassNameChanged: function(a) {
this.spacingControl && (a && this.spacingControl.removeClass(a), this.spacingControl.addClass(this.spacingClassName));
},
styledChanged: function(a) {
this.addRemoveClass(this.ctor.prototype.className, this.styled), this.spacingControl && this.spacingControl.addRemoveClass(this.spacingClassName, this.styled);
},
isEmpty: function() {
return this.$.input.isEmpty();
},
forceFocus: function(a, b) {
this.$.input.forceFocus(a, b);
},
forceFocusEnableKeyboard: function() {
this.forceFocus(enyo.bind(enyo, enyo.keyboard.setManualMode, !1));
},
forceBlur: function(a, b) {
this.$.input.forceBlur(a, b);
},
forceSelect: function(a, b) {
this.$.input.forceSelect(a, b);
},
hasFocus: function() {
return this.$.input.hasFocus();
}
});

// base/controls/InputBox.js

enyo.kind({
name: "enyo.InputBox",
kind: enyo.Control,
events: {
onfocus: "",
onblur: ""
},
published: {
alwaysLooksFocused: !1,
focusClassName: "enyo-input-focus",
spacingClassName: "enyo-input-spacing"
},
chrome: [ {
name: "client"
} ],
align: "center",
layoutKind: "HFlexLayout",
className: "enyo-input",
create: function() {
this.inherited(arguments), this.alwaysLooksFocusedChanged(), this.spacingClassNameChanged();
},
spacingClassNameChanged: function(a) {
a && this.$.client.removeClass(a), this.$.client.addClass(this.spacingClassName);
},
alwaysLooksFocusedChanged: function() {
this.alwaysLooksFocused && this.addClass(this.focusClassName);
},
focusHandler: function(a, b) {
this.alwaysLooksFocused || this.addClass(this.focusClassName), this.doFocus(b);
},
blurHandler: function(a, b) {
this.alwaysLooksFocused || this.removeClass(this.focusClassName), this.doBlur(b);
},
layoutKindChanged: function() {
this.$.client.align = this.align, this.$.client.pack = this.pack, this.$.client.setLayoutKind(this.layoutKind);
}
});

// base/controls/BasicRichText.js

enyo.kind({
name: "enyo.BasicRichText",
kind: enyo.BasicInput,
className: "enyo-richtext",
placeholderClassName: "enyo-richtext-hint",
published: {
richContent: !0
},
disabledClassName: "enyo-richtext-disabled",
nodeTag: "div",
requiresDomMousedown: !0,
requiresNodeFocus: !0,
create: function() {
this.inherited(arguments), this.domAttributes.contenteditable = !0, this.richContentChanged();
},
blurHandler: function(a, b) {
var c = this.inherited(arguments);
return this.doChange(b, this.getValue()), c;
},
isEmpty: function() {
return this.generated ? !this.getValue() : !this.value;
},
placeholderChanged: function(a) {
this.inherited(arguments), (this.isEmpty() || this.getValue() == a) && !this.hasFocus() && this.updatePlaceholder(!0);
},
updatePlaceholder: function(a) {
var b = a ? this.placeholder : "";
this.setDomValue(b), this.inherited(arguments);
},
getText: function() {
var a = this.hasNode() && this.node.innerText || "";
return a == this.placeholder ? "" : a;
},
getHtml: function() {
var a = this.hasNode() && this.node.innerHTML || "";
return a = a.replace(/<br>$/, ""), a == this.placeholder ? "" : a;
},
setDomValue: function(a) {
this.hasFocus() ? (this.selectAll(), this.insertAtCursor(a)) : this.setContent(a);
},
getDomValue: function() {
return enyo.string.trim(this.richContent ? this.getHtml() : this.getText());
},
valueChanged: function() {
this.setDomValue(this.value), this.isEmpty() && !this.didFocus && this.updatePlaceholder(!0);
},
contentChanged: function() {
var a = this.content;
this.content = this.content || " ", this.inherited(arguments), a != this.placeholder && !this.isEmpty() && this.addRemovePlaceholderClassName(!1);
},
readonlyChanged: function() {
this.addRemoveClass("enyo-richtext-readonly", this.readonly);
},
richContentChanged: function() {
this.addRemoveClass("enyo-richtext-plaintext", !this.richContent), this.allowHtml = this.richContent, this.richContent || this.setDomValue(this.hasNode() ? this.getText() : this.value || this.placeholder);
},
applySelect: function(a) {
this.hasNode() && (this.node.focus(), this.selectAll(), a && a());
},
getSelection: function() {
return this.hasFocus() ? window.getSelection() : null;
},
removeSelection: function(a) {
var b = this.getSelection();
b && b[a ? "collapseToStart" : "collapseToEnd"]();
},
modifySelection: function(a, b, c) {
var d = this.getSelection();
d && d.modify(a || "move", b, c);
},
moveCursor: function(a, b) {
this.modifySelection("move", a, b);
},
moveCursorToEnd: function() {
this.moveCursor("forward", "documentboundary");
},
moveCursorToStart: function() {
this.moveCursor("backward", "documentboundary");
},
selectAll: function() {
this.hasFocus() && document.execCommand("selectAll");
},
insertAtCursor: function(a) {
if (this.hasFocus()) {
var b = this.allowHtml ? a : enyo.string.escapeHtml(a).replace(/\n/g, "<br/>");
document.execCommand("insertHTML", !1, b);
}
}
}), enyo.requiresWindow(function() {
window.PalmSystem && (enyo.BasicRichText.prototype.requiresDomMousedown = !1);
});

// base/controls/RichText.js

enyo.kind({
name: "enyo.RichText",
kind: enyo.Input,
published: {
richContent: !0,
maxTextHeight: null,
selection: null
},
events: {
onchange: ""
},
chrome: [ {
name: "input",
flex: 1,
kind: enyo.BasicRichText,
className: "enyo-input-input",
onchange: "doChange"
} ],
create: function() {
this.inherited(arguments), this.richContentChanged(), this.maxTextHeightChanged();
},
richContentChanged: function() {
this.$.input.setRichContent(this.richContent);
},
maxTextHeightChanged: function() {
this.maxTextHeight && this.$.input.applyStyle("max-height", this.maxTextHeight);
},
getHtml: function() {
return this.$.input.getHtml();
},
getText: function() {
return this.$.input.getText();
},
inputChange: function(a, b) {
if (this.changeOnKeypress) return !0;
this.value = a.getValue(), this.doChange(b, this.value);
},
inputTypeChanged: function() {
this.$.input.domAttributes["x-palm-input-type"] = this.inputType, this.hasNode() && this.$.input.render();
},
selectionChanged: function() {},
getSelection: function() {
return this.$.input.getSelection();
},
removeSelection: function(a) {
this.$.input.removeSelection(a);
},
modifySelection: function(a, b, c) {
this.$.input.modifySelection(a, b, c);
},
moveCursor: function(a, b) {
this.$.input.moveCursor(a, b);
},
moveCursorToEnd: function() {
this.$.input.moveCursorToEnd();
},
moveCursorToStart: function() {
this.$.input.moveCursorToStart();
},
selectAll: function() {
this.$.input.selectAll();
},
insertAtCursor: function(a) {
this.$.input.insertAtCursor(a);
}
});

// base/controls/AnimatedImage.js

enyo.kind({
name: "enyo.AnimatedImage",
kind: enyo.Control,
published: {
imageCount: 0,
imageHeight: 32,
repeat: -1,
easingFunc: enyo.easing.linear
},
playAnimation: function() {
if (this.hasNode()) {
this.stop();
var a = this.createComponent({
kind: "Animator",
repeat: this.repeat,
easingFunc: this.easingFunc,
onAnimate: "stepAnimation",
onStop: "stopAnimation",
node: this.node,
style: this.node.style
});
a.play(), this.node.animation = a;
}
},
stopAnimation: function(a) {
a.node.animation = null, a.destroy();
},
stepAnimation: function(a, b, c) {
var d = Math.round(c * (this.imageCount - 1)), e = -d * this.imageHeight, f = "0px " + e + "px", g = this.domStyles;
g["background-position"] = a.style.backgroundPosition = f;
},
start: function() {
this.playAnimation();
},
stop: function() {
if (this.hasNode()) {
var a = this.node.animation;
a && a.stop();
}
}
});

// base/controls/Iframe.js

enyo.kind({
name: "enyo.Iframe",
kind: enyo.Control,
published: {
url: "",
tabIndex: null
},
className: "enyo-iframe",
domAttributes: {
frameborder: 0
},
nodeTag: "iframe",
create: function() {
this.inherited(arguments), this.urlChanged(), enyo.mixin(this.domAttributes, {
onload: enyo.bubbler
}), this.tabIndexChanged();
},
showingChanged: function() {
this.inherited(arguments), this.showing ? this.tabIndexChanged() : this.applyTabIndex(-1);
},
urlChanged: function() {
this.setAttribute("src", this.url);
},
tabIndexChanged: function() {
this.showing && this.applyTabIndex(this.tabIndex);
},
applyTabIndex: function(a) {
this.domAttributes.tabIndex = a;
},
goBack: function() {
this.hasNode() && this.node.contentWindow.history.go(-1);
},
goForward: function() {
this.hasNode() && this.node.contentWindow.history.go(1);
},
refresh: function() {
this.setUrl(this.url);
},
fetchCurrentUrl: function() {
var a = this.hasNode(), b = this.getUrl();
try {
return a ? a.contentDocument.location.href : b;
} catch (c) {
return b;
}
},
setHTML: function(a, b) {
this.hasNode() && (this.node.contentWindow.document.body.innerHTML = b);
}
});

// base/controls/PopupLayer.js

enyo.kind({
name: "enyo.PopupLayer",
wantsEvents: !1,
kind: enyo.Control,
create: function() {
this.inherited(arguments), this.generated = !0;
},
hasNode: function() {
return this.generated && (this.node = document.body);
},
getChildContent: function() {
return "";
},
render: function() {},
rendered: function() {},
teardownChildren: function() {}
}), enyo.getPopupLayer = function() {
if (!enyo._popupLayer) {
var a = enyo._popupLayer = new enyo.PopupLayer;
a.render();
}
return enyo._popupLayer;
};

// base/controls/BasicPopup.js

/**
 Base kind for popup controls, generally not for direct use.
 */
enyo.kind({
	name: "enyo.BasicPopup",
	kind: enyo.LazyControl,
	published: {
		modal: false,
		dismissWithClick: true,
		dismissWithEscape: true,
		shareScrim: true,
		// by default show a transparent scrim when modal
		scrimWhenModal: true,
		scrim: false,
		scrimClassName: "",
		/**
			Close automatically if the application is minimized.
			Note, the popup will also close automatically in this case if dismissWithClick is true.
		*/
		autoClose: false
	},
	events: {
		/**
			Event fired right before the popup is opened. If the popup's contained components are created lazily,
			they will be ready at this time. By handling this event, it's possible to effect popup contents before
			the popup is displayed.
			
			inFirstOpen {Boolean} Flag indicating if this is the first time the popup has opened.
		*/
		onBeforeOpen: "",
		/**
			Event fired after the popup has been opened.
		*/
		onOpen: "",
		/**
			Event fired after the popup is closed.

			inEvent {Event} (optional) event that triggered the close.
			inReason {String} (optional) reason the popup was closed.
		*/
		onClose: ""
	},
	//* @protected
	showing: false,
	defaultZ: 120,
	className: "enyo-popup",
	create: function() {
		this.inherited(arguments);
		// FIXME: global dispatcher may not be good enough
		this.dispatcher = enyo.dispatcher;
		// NOTE: it's important that popups goes into an un-webkit-transformed node
		// This is because position: fixed does not interact with webkit-transform.
		this.setParent(enyo.getPopupLayer());
	},
	destroy: function() {
		this.close(null, "popup:destroyed");
		this.inherited(arguments);
	},
	dispatchDomEvent: function(e) {
		var r = this.inherited(arguments);
		// avoid bubbling dom events if we are not modal and will therefore forward events
		// this prevents events from being sent twice to ancestors of both the popup and the event dispatch target.
		return !this.modal ? true : r;
	},
	//* @public
	/**
		If the popup is open, close it; otherwise, open it.
	*/
	toggleOpen: function() {
		if (this.isOpen) {
			this.close(null, "popup:toggled");
		} else {
			this.open();
		}
	},
	/**
		Open the popup in its current position.
	*/
	open: function() {
		if (this.prepareOpen()) {
			this.finishOpen();
		}
	},
	/**
		Close the popup. The inReason argument describes why the popup was closed. Any control inside a popup
		that has a popupHandler property will close the popup when clicked and will pass the value of popupHandler
		as the reason the popup was closed. In addition, the popup can be closed automatically in some cases and will 
		pass a message of the form "popup:reason" in this case. For example, when a popup is open and is destroyed,
		it is closed with the reason "popup:destroyed."

		inEvent {Event} Event that triggered the close.
		inReason {String} A reason that this popup closed.
	*/
	close: function(inEvent, inReason) {
		if (this.isOpen) {
			this.isOpen = false;
			this.prepareClose();
			this.renderClose();
			this.showHideScrim(this.isOpen);
			this.doClose(inEvent, inReason);
		}
	},
	//* @protected
	canOpen: function() {
		return !this.isOpen;
	},
	prepareOpen: function() {
		if (this.canOpen()) {
			this.isOpen = true;
			enyo.BasicPopup.count++;
			// keep track of number of modal controls
			if (this.modal) {
				enyo.BasicPopup.modalCount++;
			}
			//
			this.applyZIndex();
			// flag for recording if we received a mousedown after opening
			this._didOpenMousedown = false;
			this.validateComponents();
			this.doBeforeOpen(!this.hasOpened);
			this.hasOpened = true;
			if (!this.generated) {
				this.render();
			}
			this.dispatcher.capture(this, !this.modal);
			return true;
		}
	},
	finishOpen: function() {
		this.renderOpen();
		this.showHideScrim(this.isOpen);
		var self=this, token=this._openToken=(this._openToken||0)+1;
		enyo.asyncMethod(this,function(){if(!self.destroyed&&self.isOpen&&self._openToken===token)self.afterOpen();});
	},
	renderOpen: function() {
		this.show();
	},
	afterOpen: function() {
		// Indicate that we have resized; allows controls that need to respond to being resized
		// e.g. VirtualLists to update their size.
		this.broadcastToControls("resize");
		this.doOpen();
	},
	prepareClose: function() {
		// prepareOpen increments even before the node is shown (deferred opens).
		this._openToken=(this._openToken||0)+1;
		enyo.BasicPopup.count=Math.max(0,enyo.BasicPopup.count-1);
		if(this.modal)enyo.BasicPopup.modalCount=Math.max(0,enyo.BasicPopup.modalCount-1);
		// force any content within this popup to blur if it has focus when we're closing
		// this ensures anything that depends on focus state (e.g. virtual keyboard) will behave
		// as expected
		this.blurContents();
		this.broadcastToControls("hidden");
		this.dispatcher.release(this);
		this._zIndex = null;
		this.applyStyle("z-index", null);
	},
	renderClose: function() {
		this.hide();
	},
	blurContents: function() {
		var c = enyo.findFocusedControl();
		if (c && c.isDescendantOf(this) && c.hasNode()) {
			c.node.blur();
		}
	},
	showHideScrim: function(inShow) {
		if (this.scrim || (this.modal && this.scrimWhenModal)) {
			var scrim = this.getScrim();
			if (inShow) {
				// move scrim to just under the popup to obscure rest of screen
				var i = this.getScrimZIndex();
				this._scrimZ = i;
				scrim.showAtZIndex(i);
			} else {
				if(this._scrimZ!=null){scrim.hideAtZIndex(this._scrimZ);this._scrimZ=null;}
			}
			enyo.call(scrim, "addRemoveClass", [this.scrimClassName, scrim.showing]);
		}
	},
	getScrimZIndex: function() {
		return this.findZIndex()-1;
	},
	getScrim: function() {
		// show a transparent scrim for modal popups if scrimWhenModal is true
		// if scrim is true, then show a regular scrim.
		if (this.modal && this.scrimWhenModal && !this.scrim) {
			return enyo.scrimTransparent.make();
		}
		if (this.shareScrim) {
			return enyo.scrim.make();
		} else {
			if (!this.$.scrim) {
				this.createComponent({name: "scrim", kind: "Scrim", parent: this.parent});
				this.$.scrim.render();
			}
			return this.$.scrim;
		}
	},
	applyZIndex: function() {
		this._zIndex = enyo.BasicPopup.count * 2 + this.findZIndex() + 1;
		// leave room for scrim
		this.applyStyle("z-index", this._zIndex);
	},
	findZIndex: function() {
		// a default z value
		var z = this.defaultZ;
		if (this._zIndex) {
			z = this._zIndex;
		} else if (this.hasNode()) {
			z = Number(enyo.dom.getComputedStyleValue(this.node, "z-index")) || z;
		}
		return (this._zIndex = z);
	},
	// open / close events
	mousedownHandler: function(inSender, e) {
		// prevent focusing from shifting if we're modal.
		if (this.modal && !e.dispatchTarget.isDescendantOf(this)) {
			e.preventDefault();
		}
		// record that we received a mousedown after opening
		this._didOpenMousedown = true;
		return this.fire("onmousedown", e);
	},
	clickHandler: function(inSender, inEvent) {
		// only process click if we've received a mousedown after opening.
		// avoids a problem where popup can immediately close if it's opened when a click is pending
		// (e.g. mousedown, focus).
		if (this._didOpenMousedown) {
			this.processClick(inSender, inEvent);
		}
		return this.doClick(inEvent);
	},
	processClick: function(inSender, inEvent) {
		// dismiss on click if property is set and click was outside the popup
		// Note, even modal popups can be dismissed with click.
		if (this.dismissWithClick && !inEvent.dispatchTarget.isDescendantOf(this)) {
			if (inEvent.dispatchTarget != enyo.dispatcher.rootHandler) {
				this.close(inEvent, "popup:click");
			}
		// dismiss if the click was on a control set as a "popupHandler" 
		} else {
			var handler = this.findPopupHandler(inSender);
			if (handler) {
				this.close(inEvent, handler.popupHandler);
			}
		}
	},
	blurHandler: function(inSender, e) {
		this.lastFocus = inSender;
		return this.fire("blur", e);
	},
	focusHandler: function(inSender, e) {
		if (this.modal && !inSender.isDescendantOf(this)) {
			var n = (this.lastFocus && this.lastFocus.hasNode()) || this.hasNode();
			if (n) {
				n.focus();
			}
		}
		return this.fire("focus", e);
	},
	keydownHandler: function(inSender, e, inTarget) {
		switch (e.keyCode) {
			case 27: 
				if (this.dismissWithEscape) {
					this.close(e, "popup:escape");
					enyo.stopEvent(e);
				}
				return true;
		}
	},
	findPopupHandler: function(inControl) {
		var c = inControl;
		while (c && c.isDescendantOf(this)) {
			if (c.popupHandler) {
				return c;
			}
			c = c.parent;
		}
	},
	hiddenHandler: function() {
		this.close(null, "popup:hidden");
	},
	// sent when control should be auto-hidden, e.g. when window deactivates or is hidden.
	autoHideHandler: function() {
		if (this.dismissWithClick || this.autoClose) {
			this.close(null, "popup:autoclose");
		}
		this.broadcastToControls("autoHide");
	}
});

enyo.BasicPopup.count = 0;
enyo.BasicPopup.modalCount = 0;

// base/controls/Popup.js

/**
A popup is just floating elements embedded directly within the page context.
It can popup/open at a specified position, and has support for modality and click to dismiss/close.

	{kind: "Popup", components: [
		{content: "Hello World!"},
		{kind: "ListSelector", value: "Foo", items: ["Foo", "Bar", "Bot"]}
	]}

To open the popup at the center:

	openPopup: function() {
		this.$.popup.openAtCenter();
	}

If dismissWithClick is set to true (default) and modal is false (default), then clicking anywhere not inside the popup will dismiss/close the popup.
Also, you can close the popup programmatically by doing this:

	closePopup: function() {
		this.$.popup.close();
	}
*/
enyo.kind({
	name: "enyo.Popup",
	kind: enyo.BasicPopup,
	published: {
		/**
		Controls how the popup will be shown and hidden:
		
			auto: when open and close are called, the popup will be shown and hidden
			manual: will not be shown or hidden; use this mode when controlling popup via custom animation
			transition: will be shown when opened and hidden when a css transition completes; use this 
			mode when animating via css transitions
		*/
		showHideMode: "auto",
		//* Css class that will be applied when the popup is open
		openClassName: "",
		/**
			Show the keyboard before opening the popup. Manual keyboard mode is enabled when the popup is 
			opened and must be restored for the keyboard to work automatically. It is most common to use 
			this option when an Input should be focused when the keyboard is shown.
			In this case, implement an onOpen handler for the popup and focus the input using the method 
			forceFocusEnableKeyboard, e.g. this.$.input.forceFocusEnableKeyboard();
		*/
		showKeyboardWhenOpening: false
	},
	//* @protected
	contentControlName: "client",
	preventContentOverflow: true,
	create: function() {
		this.inherited(arguments);
		this.boundsInfo = null;
	},
	destroy: function() {
		this.removeListeners();
		clearTimeout(this._transitionTimer);
		clearTimeout(this.openingHandle);
		this.openingHandle = null;
		this.inherited(arguments);
	},
	rendered: function() {
		this.inherited(arguments);
		this.addListeners();
	},
	teardownRender: function() {
		this.removeListeners();
		this.inherited(arguments);
	},
	addListeners: function() {
		this.removeListeners();
		var node=this.hasNode();
		if(node){
			this._transitionNode=node;
			this.transitionEndListener=enyo.bind(this,"webkitTransitionEndHandler");
			node.addEventListener("transitionend",this.transitionEndListener,false);
			node.addEventListener("webkitTransitionEnd",this.transitionEndListener,false);
		}
	},
	removeListeners: function() {
		var node=this._transitionNode,listener=this.transitionEndListener;
		if(node&&listener){
			node.removeEventListener("transitionend",listener,false);
			node.removeEventListener("webkitTransitionEnd",listener,false);
		}
		this._transitionNode=null;this.transitionEndListener=null;
	},
	webkitTransitionEndHandler: function(e) {
		if(e&&e.target!==this._transitionNode)return;
		// Manual mode belongs to the caller; auto mode already sets visibility.
		if(this.showHideMode!=="transition"||this.isOpen)return;
		if(this._transitionDeadline&&Date.now()<this._transitionDeadline-16)return;
		clearTimeout(this._transitionTimer);this._transitionDeadline=0;
		this.setShowing(false);
	},
	open: function() {
		if (this.showKeyboardWhenOpening) {
			this._toggledKeyboard = !enyo.keyboard.isManualMode();
			enyo.call(enyo.keyboard, "forceShow");
			this.deferredOpen(500);
		} else {
			this.inherited(arguments);
		}
	},
	deferredOpen: function(inMs) {
		if (this.prepareOpen()) {
			this.openingHandle = setTimeout(enyo.bind(this, "finishOpen"), inMs);
		}
	},
	finishOpen: function() {
		clearTimeout(this.openingHandle);this.openingHandle=null;
		if(!this.isOpen||this.destroyed)return;
		this.applyBoundsInfo();
		this.inherited(arguments);
	},
	afterOpen: function() {
		if (this.openClassName) {
			this.addClass(this.openClassName);
		}
		this.inherited(arguments);
	},
	prepareClose: function() {
		clearTimeout(this.openingHandle);this.openingHandle=null;
		if (this.openClassName) {
			this.removeClass(this.openClassName);
		}
		this.boundsInfo = null;
		this.inherited(arguments);
		this.clearSizeCache();
	},
	renderOpen: function() {
		clearTimeout(this._transitionTimer);this._transitionDeadline=0;
		if (this.showHideMode != "manual") {
			this.show();
		}
	},
	renderClose: function() {
		clearTimeout(this._transitionTimer);
		if(this.showHideMode==="auto"){this.hide();}
		else if(this.showHideMode==="transition"){
			var n=this.hasNode(),self=this,wait=0;
			if(n){
				var style=window.getComputedStyle(n), durations=style.transitionDuration.split(","),delays=style.transitionDelay.split(",");
				var ms=function(s){return (parseFloat(s)||0)*(s.indexOf("ms")>=0?1:1000);};
				for(var i=0;i<Math.max(durations.length,delays.length);i++)wait=Math.max(wait,ms(durations[i%durations.length])+ms(delays[i%delays.length]));
			}
			if(wait>0){
				this._transitionDeadline=Date.now()+wait;
				this._transitionTimer=setTimeout(function(){self._transitionDeadline=0;if(!self.isOpen&&!self.destroyed)self.hide();},wait+34);
			}else{this._transitionDeadline=0;this.hide();}
		}
	},
	resizeHandler: function() {
		if (this.isOpen) {
			var args = arguments;
			// FIXME: Wait a beat to resize. We need to do this to dismiss correctly via a click 
			// when the device keyboard hides as the result of the click.
			// This is because the keyboard hides on mouse up and if it is in resize window mode, the
			// window resizes, prompting this resize handler to be called. Resizing a popup can result
			// in it moving position and this can move the button the user clicked on at mouseup time.
			// Moving a button underneath the mouse at mouse up time can prevent a click from firing.
			// Avoid this issue by deferring resize slightly; we only need the space between mouseup and click.
			enyo.asyncMethod(this, function() {
				this.applyBoundsInfo();
				this.inherited(args);
			});
		}
	},
	offsetChangedHandler: function() {
		if (this.isOpen) {
			this.applyBoundsInfo();
		}
	},
	//* @public
	/**
	Open at the location specified by a location relative to the viewport

	inRect {Object} rectangle specifying where to open the popup. May contain left, top or 
	right, bottom properties. If both are specified left,top is used.
	*/
	openAt: function(inRect, inReposition) {
		this.setBoundsInfo("applyBounds", arguments);
		this.open();
	},
	/**
	Open at the location of a mouse event (inEvent). The popup's position is automatically constrained
	so that it does not display outside the viewport.
	
	inEvent {Object} Dom mouse event object at the position of which, popup will open

	inOffset {Object} Object which may contain left and top properties to specify an offset relative
	to the location the popup would otherwise be positioned.
	*/
	openAtEvent: function(inEvent, inOffset) {
		this.setBoundsInfo("applyAtEventBounds", arguments);
		this.open();
	},
	/**
	Open at the location of the specified control. If there is space, the popup's top, left corner 
	will be displayed at the top, left position of the control.
	Otherwise, the popup's bottom, right will be displayed at the bottom, right of the control.

	inControl {Control} Control at whose location popup will open.

	inOffset {Object} Object which may contain left and top properties to specify an offset relative
	to the location the popup would otherwise be positioned.
	*/
	openAtControl: function(inControl, inOffset) {
		this.setBoundsInfo("applyAtControlBounds", arguments);
		this.open();
	},
	/**
	Open at the bottom, right of the specified control.
	*/
	openAroundControl: function(inControl, inAlwaysBelow, inAlign) {
		this.setBoundsInfo("applyAroundControlBounds", arguments);
		this.open();
	},
	// inDimensions can have {top, left, right, bottom, width, height}
	//
	openNear: function(inDimensions, inAround, inAlwaysBelow) {
		this.setBoundsInfo("applyNearBounds", arguments);
		this.open();
	},
	/**
	Open in the center of the viewport
	*/
	openAtCenter: function() {
		this.setBoundsInfo("applyCenterBounds", arguments);
		this.open();
	},
	//* @protected
	applyBounds: function(inRect, inReposition) {
		var r = inRect || {};
		if (inReposition) {
			r = this.clampPosition(enyo.mixin(r, this.calcSize()));
		}
		this.applyPosition(r);
		this.applyClampedSize(r);
	},
	applyAtEventBounds: function(inEvent, inOffset) {
		var p = {
			left: inEvent.centerX || inEvent.clientX || inEvent.pageX,
			top: inEvent.centerY || inEvent.clientY || inEvent.pageY
		};
		if (inOffset) {
			p.left += inOffset.left || 0;
			p.top += inOffset.top || 0;
		}
		var p = this.clampPosition(enyo.mixin(p, this.calcSize()));
		this.applyBounds(p);
	},
	applyCenterBounds: function() {
		this.applyBounds(this.calcCenterPosition());
	},
	applyAtControlBounds: function(inControl, inOffset) {
		var o = enyo.mixin({width: 0, height: 0, top: 0, left: 0}, inOffset);
		var co = inControl.getOffset();
		o.top += co.top;
		o.left += co.left;
		var n = inControl.hasNode();
		if (n) {
			o.width += n.offsetWidth;
			o.height += n.offsetHeight;
		}
		this.applyNearBounds(o);
	},
	applyAroundControlBounds: function(inControl, inAlwaysBelow, inAlign) {
		// we position to the bottom right of the node.
		var co = inControl.getOffset();
		var o = {};
		var n = inControl.hasNode();
		var w, h;
		if (n) {
			h = n.offsetHeight;
			w = n.offsetWidth;
		}
		var vp = this.calcViewport();
		o.top = co.top + h;
		// need to specify right, not left so that width can be naturally determined.
		if (inAlign == "left") {
			o.left = co.left;
		} else {
			o.right = vp.width - (co.left + w);
		}
		o.width = w;
		o.height = h;
		this.applyNearBounds(o, true, inAlwaysBelow);
	},
	applyNearBounds: function(inDimensions, inAround, inAlwaysBelow) {
		var d = inDimensions;
		var o = enyo.clone(d);
		o.width = null;
		o.height = null;
		var s = this.calcSize();
		var vp = this.calcViewport();
		if (!inAlwaysBelow) {
			// if placing at top would push off screen and top is more than halfway
			// then position using bottom
			if ((d.top + s.height > vp.height) && (d.top > vp.height/2)) {
				var oh = d.height || 0;
				oh = inAround ? -oh : oh;
				o.bottom = vp.height - (d.top + oh);
				delete o.top;
			}
			// if placing at left would push off screen and left is more than halfway
			// then position using right
			if ((d.left + s.width > vp.width) && (d.left > vp.width/2)) {
				o.right = vp.width - (d.left - (d.width || 0));
				delete o.left;
			}
		}
		this.applyBounds(o);
	},
	// track the method name and arguments used to open the popup.
	setBoundsInfo: function(inMethod, inArguments) {
		if (!this.boundsInfo) {
			var args = inArguments ? enyo.cloneArray(inArguments) : [];
			this.boundsInfo = {method: inMethod, args: args};
		}
	},
	applyBoundsInfo: function() {
		var bi = this.boundsInfo;
		if (bi) {
			this.clearSizeCache();
			this.clearClampedSize();
			this[bi.method].apply(this, bi.args);
		}
	},
	calcCenterPosition: function() {
		var s = this.calcSize();
		var vp = this.calcViewport();
		var o = {
			left: Math.max(0, (vp.width - s.width) / 2),
			top: Math.max(0, (vp.height - s.height) / 2)
		};
		return o;
	},
	// size and position
	getContentControl: function() {
		return this.$[this.contentControlName] || this;
	},
	applyMaxSize: function(inRect) {
		var s = this.getContentControl();
		var h = this.preventContentOverflow ? " overflow: hidden;" : "";
		s.addStyles("max-width: " + inRect.width + "px; max-height: " + inRect.height + "px;" + h);
	},
	// return max user set size. ignore sizes that have been clamped.
	getMaxSize: function() {
		var ds = this.getContentControl().domStyles;
		var mh = !this._clampedHeight && parseInt(ds["max-height"]);
		var mw = !this._clampedWidth && parseInt(ds["max-width"]);
		var max = 1e9;
		return {height: mh || max, width: mw || max};
	},
	showingChanged: function() {
		this.inherited(arguments);
		if (!this.showing) {
			this.clearClampedSize();
		}
	},
	// we want to user specified max dimensions to win over clamped ones, if possible
	// track if we have clamped height or width
	applyClampedSize: function(inRect) {
		var max = this.clampSize(inRect);
		var specMax = this.getMaxSize();
		if (max.width < specMax.width) {
			this._clampedWidth = true;
			specMax.width = max.width;
		}
		if (max.height < specMax.height) {
			this._clampedHeight = true;
			specMax.height = max.height;
		}
		this.applyMaxSize(specMax);
	},
	// clear a size that was clamped.
	clearClampedSize: function() {
		var s = this.getContentControl();
		if (this._clampedWidth) {
			s.applyStyle("max-width", null);
		}
		if (this._clampedHeight) {
			s.applyStyle("max-height", null);
		}
		this._clampedHeight = this._clampedWidth = false;
	},
	/**
	Position, relative to the viewport, at the location specified by inRect.
	inRect may contain top, left or right, bottom coordinates. 
	If both are specified, top, left is preferred.
	*/
	applyPosition: function(inRect) {
		var r = inRect;
		if (r.left !== undefined) {
			this.applyStyle("left", r.left + "px");
			this.applyStyle("right", "auto");
		} else if (r.right !== undefined) {
			this.applyStyle("right", r.right + "px");
			this.applyStyle("left", "auto");
		}
		if (r.top !== undefined) {
			this.applyStyle("top", r.top + "px");
			this.applyStyle("bottom", "auto");
		} else if (r.bottom !== undefined) {
			this.applyStyle("bottom", r.bottom + "px");
			this.applyStyle("top", "auto");
		}
	},
	// returns a position which ensures popup with inRect.width, inRect.height will not overflow viewport
	clampPosition: function(inRect) {
		var p = {}, r=inRect;
		var vp = this.calcViewport();
		if (r.right) {
			p.right = Math.max(0, Math.min(vp.width - r.width, r.right));
		} else {
			p.left =  Math.max(0, Math.min(vp.width - r.width, r.left));
		}
		if (r.bottom) {
			p.bottom = Math.max(0, Math.min(vp.height - r.height, r.bottom));
		} else {
			p.top = Math.max(0, Math.min(vp.height - r.height, r.top));
		}
		return p;
	},
	// returns a size which ensures popup at inPosition will not overflow viewport
	clampSize: function(inDimensions) {
		var d = inDimensions || {};
		var vp = this.calcViewport();
		var s = {
			width: vp.width - (d.left || d.right || 0),
			height: vp.height - (d.top || d.bottom || 0)
		};
		if (d.width) {
			s.width = Math.min(d.width, s.width);
		}
		if (d.height) {
			s.height = Math.min(d.height, s.height);
		}
		//
		// adjust by content v. this size delta
		var d = this.calcContentSizeDelta();
		s.height -= d.height;
		s.width -= d.width;
		return s;
	},
	calcContentSizeDelta: function() {
		var d = {height: 0, width: 0};
		var c = this.getContentControl();
		if (c != this) {
			// adjust by the popup's pad/border
			var ns = this.calcSize();
			d.height = ns.offsetHeight - ns.clientHeight;
			d.width = ns.offsetWidth - ns.clientWidth;
			// then offset by content control's margin
			var m = enyo.dom.calcMarginExtents(c.hasNode());
			if (m) {
				d.height += m.t + m.b;
				d.width += m.l + m.r;
			}
		}
		return d;
	},
	// measure the size of the viewport.
	calcViewport: function() {
		// memoize
		if (this._viewport) {
			return this._viewport;
		} else {
			var vp;
			if (this.parent && this.parent.hasNode()) {
				vp = enyo.calcModalControlBounds(this.parent);
			} else {
				vp = enyo.getModalBounds();
			}
			return this._viewport = vp;
		}
	},
	// measure the size of the popup.
	calcSize: function() {
		if (!this.generated) {
			this.render();
		}
		// memoize
		if (this._size) {
			return this._size;
		} else if (this.hasNode()) {
			// briefly show node so we can measure it.
			this.beginMeasureSize();
			var s = {h: 0, w: 0};
			// FIXME: measure border (equivalent to enyo.dom.fetchBorderExtents?)
			s.height = s.offsetHeight = this.node.offsetHeight;
			s.width = s.offsetWidth = this.node.offsetWidth;
			s.clientHeight = this.node.clientHeight;
			s.clientWidth = this.node.clientWidth;
			this.finishMeasureSize();
			return (this._size = s);
		}
	},
	beginMeasureSize: function() {
		if (this.hasNode()) {
			var h = this._measuredWhenHidden = (this.node.style.display == "none");
			if (h) {
				this.node.style.display = "block";
			}
		}
	},
	finishMeasureSize: function() {
		if (this.hasNode()) {
			if (this._measuredWhenHidden) {
				this.node.style.display = "none";
			}
		}
	},
	clearSizeCache: function() {
		this._viewport = null;
		this._size = null;
	}
});

// base/controls/Scrim.js

enyo.kind({
name: "enyo.Scrim",
kind: enyo.Control,
showing: !1,
className: "enyo-scrim",
transparent: !1,
showingClassName: "enyo-scrim-dim",
animateShowing: !0,
create: function() {
this.inherited(arguments), this.zStack = [], this.animateShowing = this.animateShowing && this.showingClassName, this.transparent && (this.showingClassName = "enyo-scrim-transparent", this.animateShowing = !1);
},
rendered: function() {
this.inherited(arguments), this.addListeners();
},
teardownRender: function() {
this.removeListeners(), this.inherited(arguments);
},
addListeners: function() {
this.hasNode() && (this.transitionEndListener = enyo.bind(this, "webkitTransitionEndHandler"), this.node.addEventListener("webkitTransitionEnd", this.transitionEndListener, !1));
},
removeListeners: function() {
this.hasNode() && this.node.removeEventListener("webkitTransitionEnd", this.transitionEndListener, !1);
},
showingChanged: function() {
!this.generated && this.showing && (this.flow(), this.renderNode()), this.inherited(arguments), enyo.asyncMethod(this, "addRemoveShowingClassName", this.showing);
},
webkitTransitionEndHandler: function() {
this.showing || (this._endingTransition = !0, this.setShowing(!1), this._endingTransition = !1);
},
addRemoveShowingClassName: function(a) {
this.addRemoveClass(this.showingClassName, a);
},
addZIndex: function(a) {
enyo.indexOf(a, this.zStack) < 0 && this.zStack.push(a);
},
removeZIndex: function(a) {
enyo.remove(a, this.zStack);
},
showAtZIndex: function(a) {
this.addZIndex(a), a !== undefined && this.setZIndex(a), this.show();
},
hideAtZIndex: function(a) {
this.removeZIndex(a);
if (!this.zStack.length) this.hide(); else {
var b = this.zStack[this.zStack.length - 1];
this.setZIndex(b);
}
},
setZIndex: function(a) {
this.zIndex = a, this.applyStyle("z-index", a);
},
make: function() {
return this;
}
}), enyo.kind({
name: "enyo.scrimSingleton",
constructor: function(a, b) {
this.instanceName = a, enyo.setObject(this.instanceName, this), this.props = b || {};
},
make: function() {
var a = enyo.mixin(this.props, {
parent: enyo.getPopupLayer()
}), b = new enyo.Scrim(a);
return enyo.setObject(this.instanceName, b), b.renderNode(), b;
},
show: function() {
var a = this.make();
a.show();
},
showAtZIndex: function(a) {
var b = this.make();
b.showAtZIndex(a);
},
hideAtZIndex: enyo.nop,
hide: enyo.nop,
destroy: enyo.nop
}), new enyo.scrimSingleton("enyo.scrim"), new enyo.scrimSingleton("enyo.scrimTransparent", {
showingClassName: "enyo-scrim-transparent",
animateShowing: !1
});

// base/controls/LabeledContainer.js

enyo.kind({
name: "enyo.LabeledContainer",
kind: enyo.HFlexBox,
published: {
label: ""
},
chrome: [ {
name: "label",
flex: 1
}, {
name: "client"
} ],
create: function(a) {
this.inherited(arguments), this.layout.align = "center", this.label = this.label || this.caption, this.labelChanged();
},
labelChanged: function() {
this.$.label.setContent(this.label);
}
});

// base/controls/Progress.js

/**
A virtual base class for anything with a range and position
within that range, like a <a href="#enyo.ProgressBar">ProgressBar</a> or
<a href="#enyo.Slider">Slider</a>.

To set the progress, do this:

	madeProgress: function(inValue) {
		this.$.progress.setPosition(inValue);
	}

The default range is 0-100, but it can be customized like so:

	{kind: "Progress", minimum: 50, maximum: 220, position: 70}

This will make a progress with a range of 50-220 and an initial position of 70.
*/
enyo.kind({
	name: "enyo.Progress",
	kind: enyo.Control,
	published: {
		/** The maximum value of the range. */
		maximum: 100,
		/** The minimum value of the range. */
		minimum: 0,
		/** The current progress. */
		position: 0,
		/** The position will be rounded to a multiple of this property. */
		snap: 1
	},
	lastPosition: -1,
	statified: {
		lastPosition: 0
	},
	//* @protected
	create: function() {
		this.inherited(arguments);
		this.lastPosition=NaN;
		this.positionChanged();
	},
	positionChanged: function(inOldPosition) {
		this.position = this.calcNormalizedPosition(this.position);
		if (this.lastPosition != this.position) {
			this.applyPosition();
			this.lastPosition = this.position;
		}
	},
	applyPosition: function() {
	},
	minimumChanged:function(){this.refreshRange();},
	maximumChanged:function(){this.refreshRange();},
	snapChanged:function(){this.refreshRange();},
	refreshRange:function(){
		if(this.$ && this.$.animator)this.$.animator.stop();
		this._displayPercent=null;this.lastPosition=NaN;this.positionChanged();
	},
	calcNormalizedPosition: function(inPosition) {
		var min=Number(this.minimum),max=Number(this.maximum),step=Number(this.snap),p=Number(inPosition);
		if(!isFinite(min))min=0;if(!isFinite(max)||max<min)max=min;
		if(!isFinite(p))p=min;
		p=Math.max(min,Math.min(max,p));
		if(p!==min&&p!==max&&isFinite(step)&&step>0)p=Math.round(p/step)*step;
		return Math.max(min,Math.min(max,p));
	},
	calcRange: function() {
		var range=Number(this.maximum)-Number(this.minimum);
		return isFinite(range)&&range>0?range:0;
	},
	calcPercent: function(inPosition) {
		var range=this.calcRange(),p=range?100*(Number(inPosition)-Number(this.minimum))/range:0;
		return isFinite(p)?Math.max(0,Math.min(100,p)):0;
	},
	calcPositionByPercent: function(inPercent) {
		var p=Number(inPercent);if(!isFinite(p))p=0;
		return Math.max(0,Math.min(100,p))/100*this.calcRange()+(Number(this.minimum)||0);
	}
});

// base/containers/Box.js

enyo.kind({
name: "enyo.Box",
kind: enyo.Control,
create: function() {
this.inherited(arguments), this.addClass("enyo-box");
},
_flow: function(a, b, c, d, e, f) {
var g, h = 0, i = {}, j = "pad" in this ? Number(this.pad) : 0, k;
i[d] = j, i[e] = j;
var l = this.children;
for (var m = 0; k = l[m]; m++) {
h += j, k.addClass(f + "-div");
if (k[a] == "fill" || k[a] == "100%") break;
i[a] = g = Number(k[a]) || 96, i[b] = h, k.setBox(i, this.unit), h += g;
}
delete i[b];
if (k) {
var n = k, o = 0;
for (m = l.length - 1; k = l[m]; m--) {
k.addClass(f + "-div"), o += j;
if (k == n) break;
i[a] = g = Number(k[a]) || 96, i[c] = o, k.setBox(i, this.unit), o += g;
}
delete i[a], i[b] = h, i[c] = o, n.setBox(i, this.unit);
}
},
flow: function() {
this.orient == "h" ? this._flow("w", "l", "r", "t", "b", "enyo-hbox") : this._flow("h", "t", "b", "l", "r", "enyo-vbox");
},
getInnerHtml: function() {
return this.flow(), this.inherited(arguments);
}
}), enyo.kind({
name: "enyo.HBox",
kind: enyo.Box,
orient: "h"
}), enyo.kind({
name: "enyo.VBox",
kind: enyo.Box,
orient: "v"
});

// base/containers/BasicDrawer.js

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

// base/containers/Drawer.js

/**
A drawer control with a label, which animates vertically to open and close.
The drawer may be opened by calling setOpen(true) or just open; it 
may be closed by calling setOpen(false) or just close. For example,

	{kind: "Drawer", caption: "Drawer", components: [
		{content: "Now you see me now you don't"},
		{kind: "Button", caption: "Close drawer", onclick: "closeDrawer"}
	]}

Then, to close the drawer:

	closeDrawer: function(inSender) {
		this.$.drawer.close();
	}

*/
enyo.kind({
	name: "enyo.Drawer",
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
		animate: true,
		/**
		CSS class to apply to the drawer caption.
		*/
		captionClassName: "",
		/**
		Caption to display above drawer content.
		*/
		caption: ""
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
		{name: "caption", kind: "enyo.MotionButton", onclick: "toggleOpen",
			style:"display:block;text-align:left;background:none;border:0;padding:0;color:inherit;font:inherit;width:100%;"},
		{name: "client", kind: enyo.BasicDrawer, onOpenChanged: "doOpenChanged", onOpenAnimationComplete: "doOpenAnimationComplete"}
	],
	create: function(inProps) {
		this.inherited(arguments);
		this.captionContainer = this.$.caption;
		this.captionChanged();
		this.captionClassNameChanged();
		this.canChangeOpenChanged();
		this.animateChanged();
		this.openChanged();
	},
	captionChanged: function() {
		this.$.caption.setContent(this.caption);
		// NOTE: caption is displayed only if one is provided
		this.captionContainer.applyStyle("display", this.caption ? "block" : "none");
	},
	captionClassNameChanged: function(inOldClassName) {
		if (inOldClassName) {
			this.$.caption.removeClass(inOldClassName);
		}
		this.$.caption.addClass(this.captionClassName);
	},
	openChanged: function(inOldValue) {
		if (this.canChangeOpen) {
			this.$.client.setOpen(this.open);
			this.$.caption.setAttribute("aria-expanded",String(!!this.open));
			this.$.caption.setAttribute("aria-controls",this.$.client.id);
		} else {
			this.open = inOldValue;
		}
	},
	canChangeOpenChanged: function() {
		this.$.client.setCanChangeOpen(this.canChangeOpen);
		this.$.caption.setDisabled(!this.canChangeOpen);
	},
	animateChanged: function() {
		this.$.client.setAnimate(this.animate);
	},
	//* @public
	/**
	Convenience method to open a drawer; equivalent to setOpen(true).
	*/
	open: function() {
		this.setOpen(true);
	},
	/**
	Convenience method to close a drawer; equivalent to setOpen(false).
	*/
	close: function() {
		this.setOpen(false);
	},
	/**
	Toggles the open state of the drawer.
	*/
	toggleOpen: function() {
		this.setOpen(!this.open);
	}
});

// base/containers/Pane.js

enyo.kind({
name: "enyo.Pane",
kind: enyo.Control,
layoutKind: "PaneLayout",
published: {
transitionKind: "enyo.transitions.Fade"
},
view: null,
lastView: null,
events: {
onSelectView: "",
onCreateView: ""
},
maxHistory: 40,
create: function() {
this.queue = [], this.history = [], this.views = [], this.lazyViews = this.lazyViews || [], this.inherited(arguments), this.addClass("enyo-pane"), this.transitionKindChanged(), this.view = this.findDefaultView();
},
initComponents: function() {
this._extractLazyViews("components"), this._extractLazyViews("kindComponents", this), this.inherited(arguments);
},
_extractLazyViews: function(a, b) {
var c = this[a];
if (c) {
var d = [];
for (var e = 0, f; f = c[e]; e++) f.lazy ? (b && (f = enyo.mixin(enyo.clone(f), {
owner: b
})), this.lazyViews.push(f)) : d.push(f);
this[a] = d;
}
},
addControl: function(a) {
this.inherited(arguments), this.controlIsView(a) ? this.addView(a) : this.finishTransition();
},
removeControl: function(a) {
this.controlIsView(a) && (this.finishTransition(), this.removeView(a)), this.inherited(arguments);
},
controlIsView: function(a) {
return !a.isChrome;
},
transitioneeForView: function(a) {
return a;
},
findDefaultView: function() {
return this.getViewList()[0];
},
addView: function(a) {
this.views.push(a);
},
removeView: function(a) {
enyo.remove(a, this.views), this.removeHistoryItem(a);
},
flow: function() {
var a = this.getControls();
for (var b = 0, c; c = a[b]; b++) c != this.view && !this.$.transition.isTransitioningView(c) && c.applyStyle("display", "none");
this.inherited(arguments);
},
getInnerHtml: function() {
return this.finishTransition(), this.flow(), this.inherited(arguments);
},
_selectView: function(a) {
this.lastView = this.view, this.view = a, this.transitionView(this.lastView, this.view), this.view.resized();
},
_selectViewBack: function(a) {
this._selectView(a), this.doSelectView(this.view, this.lastView);
},
reallySelectView: function(a) {
a != this.view && (this._selectView(a), this.addHistoryItem(this.lastView)), this.doSelectView(this.view, this.lastView);
},
selectView: function(a, b) {
b ? this.reallySelectView(a) : enyo.asyncMethod(this, "reallySelectView", a);
},
selectViewByName: function(a, b) {
var c = this.viewByName(a);
return c && this.selectView(c, b), c;
},
selectViewByIndex: function(a, b) {
var c = this.viewByIndex(a);
return c && this.selectView(c, b), c;
},
getViewList: function() {
return this.views;
},
getViewCount: function() {
return this.getViewList().length;
},
getView: function() {
return this.view;
},
getViewIndex: function() {
return this.indexOfView(this.view);
},
getViewName: function() {
return this.view && this.view.name;
},
validateView: function(a) {
return this.viewByName(a);
},
viewByName: function(a) {
var b = this.getViewList();
for (var c = 0, d; d = b[c]; c++) if (d.name == a) return d;
return this.createView(a);
},
viewByIndex: function(a) {
return this.getViewList()[a];
},
indexOfView: function(a) {
var b = this.getViewList();
return enyo.indexOf(a, b);
},
findLazyView: function(a) {
for (var b = 0, c; c = this.lazyViews[b]; b++) if (c.name == a) return c;
},
createView: function(a) {
var b = this.findLazyView(a) || this.doCreateView(a);
if (b) {
var c = this.createContainedComponent(b);
return this.flow(), c.render(), c;
}
},
transitionView: function(a, b) {
if (this._transitioning) this.addToQueue({
from: a,
to: b
}); else if (a != b) {
var c = this.transitioneeForView(b);
c && c.start && enyo.asyncMethod(c, c.start), a && (a.broadcastMessage("hidden"), this.dispatch(this.owner, a.onHide)), this.hasNode() ? this.transitionBegin(a, b) : this.transitionDone(a, b);
}
},
transitionBegin: function(a, b) {
enyo.scrimTransparent.showAtZIndex(10), this._transitioning = !0, this.$.transition.viewChanged(a, b);
},
transitionDone: function(a, b) {
enyo.scrimTransparent.hideAtZIndex(10), this._transitioning = !1, a && a.setShowing(!1), b && (b.setShowing(!0), this.selectNextInQueue() || this.dispatch(this.owner, b.onShow));
},
transitionKindChanged: function() {
this.$.transition && this.$.transition.destroy(), this.createComponent({
name: "transition",
kind: this.transitionKind,
pane: this
});
},
finishTransition: function() {
this._transitioning && (this.queue = [], this.$.transition.done ? this.$.transition.done() : this.transitionDone());
},
addToQueue: function(a) {
this.queue.push(a);
},
selectNextInQueue: function() {
var a = this.queue.shift();
if (a) return this.transitionView(a.from, a.to), !0;
},
addHistoryItem: function(a) {
this.history.push(this.indexOfView(a)) > this.maxHistory && this.history.shift();
},
removeHistoryItem: function(a) {
var b = this.getViewList();
while (enyo.indexOf(a, b) > -1) enyo.remove(a, b);
a == this.lastView && (this.lastView = this.history[this.history.length - 1] || 0);
},
backHandler: function(a, b) {
this.back(b);
},
back: function(a) {
if (this.history.length) {
a && a.preventDefault();
var b = this.indexOfView(this.view);
do var c = this.history.pop(); while (c == b);
c >= 0 && this._selectViewBack(this.viewByIndex(c));
}
},
next: function() {
this.selectViewByIndex((this.indexOfView(this.view) + 1) % this.getViewCount());
}
});

// base/containers/PaneLayout.js

enyo.kind({
name: "enyo.PaneLayout",
flow: function(a) {
for (var b = 0, c = a.getViewList(), d; d = c[b]; b++) d.addClass("enyo-view");
}
});

// base/containers/Transitions.js

enyo.transitions = {}, enyo.kind({
name: "enyo.transitions.Simple",
kind: enyo.Component,
viewChanged: function(a, b) {
this.fromView = a, this.toView = b, this.begin();
},
isTransitioningView: function(a) {
return a == this.fromView || a == this.toView;
},
begin: function() {
var a = this.pane.transitioneeForView(this.fromView);
a && a.hide();
var b = this.pane.transitioneeForView(this.toView);
b && b.show(), this.done();
},
done: function() {
this.pane.transitionDone(this.fromView, this.toView);
}
}), enyo.kind({
name: "enyo.transitions.LeftRightFlyin",
kind: enyo.transitions.Simple,
duration: 300,
begin: function() {
var a, b, c = this.pane.transitioneeForView(this.fromView);
c && c.hasNode() && (b = c.node.style, b.zIndex = 1);
var d = this.pane.transitioneeForView(this.toView);
d && d.hasNode() && (a = d.node.style, a.zIndex = 2, a.display = "");
var e = this.pane.hasNode().offsetWidth;
a && this.flyin("left", e, 0, this.duration, a, b);
},
flyin: function(a, b, c, d, e, f) {
var g = c - b, h = this, i = -1, j = function() {
i == -1 && (i = (new Date).getTime());
var c = enyo.easedLerp(i, d, enyo.easing.cubicOut), k = b + c * g;
e[a] = Math.max(k, 0) + "px", c < 1 ? h.handle = setTimeout(j, 30) : (f && (f.display = "none"), h.done());
};
e[a] = Math.max(b, 0) + "px", this.handle = setTimeout(j, 10);
},
done: function() {
clearTimeout(this.handle);
var a = this.pane.transitioneeForView(this.fromView);
if (a && a.hasNode()) {
var b = a.node.style;
b.left = "", b.right = "0px", b.display = "", b.zIndex = null, b.top = null;
}
this.inherited(arguments);
}
}), enyo.kind({
name: "enyo.transitions.Fade",
kind: enyo.transitions.Simple,
duration: 300,
begin: function() {
var a = this.pane.transitioneeForView(this.fromView);
if (a && a.hasNode()) {
var b = a.node.style;
b.zIndex = 1;
}
var c = this.pane.transitioneeForView(this.toView);
if (c && c.hasNode()) {
var d = c.node.style;
d.zIndex = 2, d.opacity = 0, d.display = "";
}
b && d ? this.fade(this.duration, b, d) : this.done();
},
fade: function(a, b, c) {
var d = this, e = -1, f = function() {
e == -1 && (e = (new Date).getTime());
var g = enyo.easedLerp(e, a, enyo.easing.cubicOut);
c.opacity = g, g < 1 ? d.handle = setTimeout(f, 1) : (b && (b.display = "none"), d.done());
};
this.handle = setTimeout(f, 10);
},
done: function() {
clearTimeout(this.handle);
var a = this.pane.transitioneeForView(this.toView);
if (a && a.hasNode()) {
var b = a.node.style;
b.position = null, b.display = "", b.zIndex = null, b.opacity = null, b.top = null;
}
this.inherited(arguments);
}
});

// base/containers/FloatingHeader.js

enyo.kind({
name: "enyo.FloatingHeader",
kind: enyo.Control,
className: "enyo-floating-header"
});

// base/services/BasicService.js

enyo.kind({
name: "enyo.BasicService",
kind: enyo.Component,
published: {
service: "",
timeout: 0
},
events: {
onSuccess: "",
onFailure: "",
onResponse: ""
},
requestKind: "Request",
masterService: enyo.nob,
create: function() {
this.defaultKind = this.kindName, this.inherited(arguments);
},
importProps: function(a) {
this.inherited(arguments);
var b = this.masterService;
this.service = this.service || b.service, this.onResponse = this.onResponse || b.onResponse, this.onSuccess = this.onSuccess || b.onSuccess, this.onFailure = this.onFailure || b.onFailure;
},
adjustComponentProps: function(a) {
this.inherited(arguments), a.masterService = this;
},
makeRequestProps: function(a) {
var b = {
kind: this.requestKind,
timeout: this.timeout
};
return a && enyo.mixin(b, a), b;
},
cancel: function() {
this.destroyComponents();
},
request: function(a) {
return this.createComponent(this.makeRequestProps(a));
},
response: function(a) {
this.doResponse(a.response, a);
},
responseSuccess: function(a) {
this.doSuccess(a.response, a);
},
responseFailure: function(a) {
this.doFailure(a.response, a);
}
}), enyo.kind({
name: "enyo.Request",
kind: enyo.Component,
events: {
onRequestSuccess: "responseSuccess",
onRequestFailure: "responseFailure",
onRequestResponse: "response"
},
create: function() {
this.inherited(arguments), this.startTimer(), this.call();
},
destroy: function() {
this.endTimer(), this.inherited(arguments);
},
call: function() {},
isFailure: function(a) {
return !Boolean(a);
},
setResponse: function(a) {
this.response = a;
},
receive: function(a) {
this.destroyed || (this.endTimer(), this.setResponse(a), this.processResponse());
},
processResponse: function() {
this.isFailure(this.response) ? this.failure() : this.success(), this.doRequestResponse(), this.finish();
},
failure: function() {
this.doRequestFailure();
},
success: function() {
this.doRequestSuccess();
},
startTimer: function() {
this.startTime = Date.now(), this.timeout && (this.timeoutJob = setTimeout(enyo.bind(this, "timeoutComplete"), this.timeout));
},
endTimer: function() {
clearTimeout(this.timeoutJob), this.endTime = Date.now(), this.latency = this.endTime - this.startTime;
},
timeoutComplete: function() {
this.didTimeout = !0, this.receive();
},
finish: function() {
this.destroy();
}
});

// base/services/Service.js

enyo.kind({
name: "enyo.Service",
kind: enyo.BasicService,
methodHandlers: {},
call: function(a, b) {
var c = b || {};
c.params = c.params || a || this.params || {};
var d = this.findMethodHandler(c.method || this.method) || "request";
return this[d](c);
},
cancelCall: function(a) {
enyo.call(this.$[a], "destroy");
},
findMethodHandler: function(a) {
if (a in this.methodHandlers) return this.methodHandlers[a] || a;
},
makeRequestProps: function(a) {
var b = {
onResponse: this.onResponse,
onSuccess: this.onSuccess,
onFailure: this.onFailure
}, c = this.inherited(arguments);
return enyo.mixin(b, c);
},
dispatchResponse: function(a, b) {
this.dispatch(this.owner, a, [ b.response, b ]);
},
response: function(a) {
this.dispatchResponse(a.onResponse, a);
},
responseSuccess: function(a) {
this.dispatchResponse(a.onSuccess, a);
},
responseFailure: function(a) {
this.dispatchResponse(a.onFailure, a);
}
});

// base/services/MockService.js

enyo.kind({
name: "enyo.MockService",
kind: enyo.Service,
requestKind: "MockService.Request",
published: {
method: "",
subscribe: !1
},
importProps: function(a) {
a.method = a.method || a.name, this.inherited(arguments);
},
call: function() {
return this.request({
method: this.method,
subscribe: this.subscribe
});
}
}), enyo.kind({
name: "enyo.MockService.Request",
kind: enyo.Request,
destroy: function() {
this.inherited(arguments), clearInterval(this.job);
},
_call: function() {
setTimeout(enyo.bind(this, "receive", this.makeResponse()), enyo.irand(200) + 100);
},
call: function() {
this._call(), this.subscribe && (this.job = setInterval(enyo.bind(this, "_call"), 3e3));
},
makeResponse: function() {
return enyo.irand(1e3) + 1e3;
},
isFailure: function(a) {
return a < 1250;
},
finish: function() {
this.subscribe || this.destroy();
}
});

// base/services/WebService.js

enyo.kind({
name: "enyo.WebService",
kind: enyo.Service,
requestKind: "WebService.Request",
published: {
url: "",
method: "GET",
handleAs: "json",
contentType: "application/x-www-form-urlencoded",
sync: !1,
headers: null,
username: "",
password: ""
},
constructor: function() {
this.inherited(arguments), this.headers = {};
},
makeRequestProps: function(a) {
var b = {
params: a,
url: this.url,
method: this.method,
handleAs: this.handleAs,
contentType: this.contentType,
sync: this.sync,
headers: this.headers,
username: this.username,
password: this.password
};
return enyo.mixin(b, this.inherited(arguments));
}
}), enyo.kind({
name: "enyo.WebService.Request",
kind: enyo.Request,
call: function() {
var a = this.params || "";
a = enyo.isString(a) ? a : enyo.objectToQuery(a);
var b = this.url;
this.method == "GET" && a && (b += (b.indexOf("?") >= 0 ? "&" : "?") + a, a = null);
var c = {
"Content-Type": this.contentType
};
enyo.mixin(c, this.headers), enyo.xhr.request({
url: b,
method: this.method,
callback: enyo.bind(this, "receive"),
body: a,
headers: c,
sync: window.PalmSystem ? !1 : this.sync,
username: this.username,
password: this.password
});
},
isHttpUrl: function() {
return this.url.indexOf("http") == 0;
},
isFailure: function(a) {
var b = this.xhr;
return !b || !this.isSuccess(b.status);
},
isSuccess: function(a) {
return (!window.PalmSystem || this.isHttpUrl()) && !a || a >= 200 && a < 300;
},
receive: function(a, b) {
this.xhr = b, this.inherited(arguments, [ b ]);
},
setResponse: function(a) {
var b, c;
if (!a) {
this.response = null;
return;
}
switch (this.handleAs) {
case "json":
c = a.responseText;
try {
b = c && enyo.json.parse(c);
} catch (d) {
b = c;
}
break;
case "xml":
b = a.responseXML;
break;
default:
b = a.responseText;
}
this.response = b;
}
});

// base/media/sound.js

enyo.kind({
name: "enyo.Sound",
kind: enyo.Component,
published: {
src: "",
preload: !0,
audioClass: null
},
create: function() {
this.inherited(arguments), this.srcChanged(), this.preloadChanged(), this.audioClassChanged();
},
srcChanged: function() {
var a = enyo.path.rewrite(this.src);
window.PhoneGap ? this.media = new Media(a) : (this.audio = new Audio, this.audio.src = a);
},
preloadChanged: function() {
this.audio && this.audio.setAttribute("preload", this.preload ? "auto" : "none");
},
audioClassChanged: function() {
this.audio && (this.audioClass ? this.audio.setAttribute("x-palm-media-audio-class", this.audioClass) : this.audio.removeAttribute("x-palm-media-audio-class"));
},
play: function() {
window.PhoneGap ? this.media.play() : this.audio.paused ? this.audio.play() : this.audio.currentTime = 0;
}
});

// base/media/video.js

enyo.kind({
name: "enyo.Video",
kind: enyo.Control,
published: {
src: "",
poster: "",
showControls: !0,
autoplay: !1,
loop: !1,
fitToWindow: !1
},
components: [ {
name: "mediad",
kind: "PalmService"
} ],
nodeTag: "video",
create: function() {
this.inherited(arguments), this.srcChanged(), this.posterChanged(), this.showControlsChanged(), this.autoplayChanged(), this.loopChanged();
},
rendered: function() {
this.fitToWindowChanged();
},
srcChanged: function() {
var a = enyo.path.rewrite(this.src);
this.setAttribute("src", a), this.hasNode() && this.node.load();
},
posterChanged: function() {
if (this.poster) {
var a = enyo.path.rewrite(this.poster);
this.setAttribute("poster", a);
} else this.setAttribute("poster", null);
},
showControlsChanged: function() {
this.setAttribute("controls", this.showControls ? "controls" : null);
},
autoplayChanged: function() {
this.setAttribute("autoplay", this.autoplay ? "autoplay" : null);
},
loopChanged: function() {
this.setAttribute("loop", this.loop ? "loop" : null);
},
fitToWindowChanged: function() {
if (!this.hasNode()) return;
var a = this.node.getAttribute("x-palm-media-control");
a && this.$.mediad.call({
args: this.fitToWindow ? [ "VIDEO_FIT" ] : [ "VIDEO_FILL" ]
}, {
service: a,
method: "setFitMode"
});
},
play: function() {
this.hasNode() && (this.node.paused ? this.node.play() : this.node.currentTime = 0);
},
pause: function() {
this.hasNode() && this.node.pause();
}
});

// palm/platform/startup.js

(function() {
enyo.requiresWindow = function(b) {
enyo.isBuiltin && a ? a.push(b) : b();
};
var a = [];
enyo.hasWindow = function() {
for (var b = 0, c; c = a[b]; b++) c();
a = null;
};
})();;


//
// this code specially inserted by builder tool
//
enyo.requiresWindow(function(){enyo.sheet(enyo.path.rewrite("$enyo/enyo-build.css"));});
enyo.paths({"kernel":"$enyo/kernel/","g11n":"$enyo/g11n/","g11n-base":"$enyo/g11n/base/","dom":"$enyo/dom/","compatibility":"$enyo/compatibility/","base":"$enyo/base/","base-layout":"$enyo/base/layout/","base-scroller":"$enyo/base/scroller/","base-list":"$enyo/base/list/","base-repeaters":"$enyo/base/repeaters/","base-controls":"$enyo/base/controls/","base-containers":"$enyo/base/containers/","base-services":"$enyo/base/services/","base-media":"$enyo/base/media/","base-themes-default-theme":"$enyo/base/themes/default-theme/","palm":"$enyo/palm/","palm-platform":"$enyo/palm/platform/","palm-system":"$enyo/palm/system/","palm-layout":"$enyo/palm/layout/","palm-controls":"$enyo/palm/controls/","palm-containers":"$enyo/palm/containers/","palm-services":"$enyo/palm/services/","palm-services-bridge":"$enyo/palm/services/bridge/","palm-list":"$enyo/palm/list/","palm-tellurium":"$enyo/palm/tellurium/","palm-themes-Onyx":"$enyo/palm/themes/Onyx/","enyo-lib":"$enyo/../lib/"});
//
//
//
;


// palm/system/system.js

enyo.fittingClassName = "enyo-fit", enyo.fetchConfigFile = function(a) {
if (a) {
var b = enyo.windows.getRootWindow();
a = enyo.makeAbsoluteUrl(b, enyo.path.rewrite(a));
if (window.PalmSystem) return palmGetResource(a, "const json");
if (b.enyo) {
var c = b.enyo.xhr.request({
url: a,
sync: !0
});
if (c.status != 404 && c.status != -1100 && c.responseText !== "") try {
return enyo.json.parse(c.responseText);
} catch (d) {
enyo.warn("Could not parse", a, d);
}
}
}
}, enyo.logTimers = function(a) {
var b = a ? " (" + a + ")" : "";
console.log("*** Timers " + b + " ***");
var c = enyo.time.timed;
for (var d in c) console.log(d + ": " + c[d] + "ms");
console.log("***************");
}, enyo.setAllowedOrientation = function(a) {
enyo._allowedOrientation = a, window.PalmSystem && PalmSystem.setWindowOrientation(a);
}, enyo.getWindowOrientation = function() {
if (window.PalmSystem) return PalmSystem.screenOrientation;
}, enyo.sendOrientationChange = function() {
var a = enyo.getWindowOrientation();
a != enyo.lastWindowOrientation && enyo.dispatch({
type: "windowRotated",
orientation: a
}), enyo.lastWindowOrientation = a;
}, enyo.setFullScreen = function(a) {
window.PalmSystem && window.PalmSystem.enableFullScreenMode(a);
}, enyo.ready = function() {
window.PalmSystem && (setTimeout(function() {
PalmSystem.stageReady();
}, 1), enyo.setAllowedOrientation(enyo._allowedOrientation ? enyo._allowedOrientation : "free"));
}, enyo.fetchAppId = function() {
if (window.PalmSystem) return PalmSystem.identifier.split(" ")[0];
}, enyo.fetchAppRootPath = function() {
var a = enyo.windows.getRootWindow(), b = a.document, c = b.baseURI.match(new RegExp(".*://[^#]*/"));
if (c) return c[0];
}, enyo.fetchAppInfo = function() {
return enyo.fetchConfigFile("appinfo.json");
}, enyo.fetchFrameworkConfig = function() {
return enyo.fetchConfigFile("framework_config.json");
}, enyo.fetchRootFrameworkConfig = function() {
return enyo.fetchConfigFile("$enyo/../framework_config.json");
}, enyo.fetchDeviceInfo = function() {
return window.PalmSystem ? JSON.parse(PalmSystem.deviceInfo) : undefined;
}, enyo.requiresWindow(function() {
window.addEventListener("load", enyo.ready, !1), window.addEventListener("resize", enyo.sendOrientationChange, !1), Mojo = window.Mojo || {}, Mojo.lowMemoryNotification = function(a) {
enyo.dispatch({
type: "lowMemory",
state: a.state
});
};
});

// palm/system/keyboard.js

enyo.getModalBounds = function() {
return enyo.keyboard.modalBounds || {
width: window.innerWidth,
height: window.innerHeight - enyo.keyboard.height
};
}, enyo.keyboard = {
height: 0,
events: {
resize: 1,
focus: 1,
keydown: 1,
keyboardShown: 1
},
resizesWindow: !0,
positiveSpaceChanged: function(a, b) {
enyo.keyboard.modalBounds = {
width: a,
height: b
}, enyo.dispatch({
type: "resize"
}), this.scrollIntoView();
},
scrollIntoView: function() {
enyo.job("enyo.keyboard.scrollIntoView", enyo.bind(enyo.keyboard, "_scrollIntoView"), 100);
},
_scrollIntoView: function() {
var a = this.findFocusedScroller();
if (a) {
this.scroller = a;
var b = this.getCaretPosition();
enyo.call(a, "scrollOffsetIntoView", [ b.y, b.x, b.height ]);
}
},
resetScroller: function() {
this.scroller && (this.scroller.stabilize(), this.scroller = null);
},
findFocusedScroller: function() {
var a = document.activeElement, b;
while (a) {
b = enyo.$[a.id];
if (b instanceof enyo.DragScroller) return b;
a = a.parentNode;
}
},
getFocusedControl: function() {
return enyo.dispatcher.findDispatchTarget(document.activeElement);
},
getCaretPosition: function() {
if (window.caretRect) {
var a = window.caretRect();
if (a.x !== 0 || a.y !== 0) return a;
a = this.getControlCaretPosition();
if (a) return a;
}
return this.getSimulatedCaretPosition();
},
getControlCaretPosition: function() {
var a = this.getFocusedControl();
if (a && a.caretRect) return a.caretRect;
},
getSimulatedCaretPosition: function() {
var a = this.getFocusedControl(), b = {
x: 0,
y: 0,
height: 20,
width: 0
};
if (a) {
var c = a.getOffset();
b.x = c.left, b.y = c.top;
}
return b;
},
resize: function() {
enyo.keyboard.scrollIntoView();
},
focus: function() {
enyo.keyboard.scrollIntoView();
},
keydown: function(a) {
a.keyCode != 9 && enyo.keyboard.scrollIntoView();
},
keyboardShown: function(a) {
a.showing || enyo.asyncMethod(enyo.keyboard, "resetScroller");
}
}, enyo.keyboard.setResizesWindow = function(a) {}, enyo.keyboard.setManualMode = function(a) {}, enyo.keyboard.suspend = function() {}, enyo.keyboard.resume = function() {}, enyo.keyboard.show = function(a) {}, enyo.keyboard.typeText = 0, enyo.keyboard.typePassword = 1, enyo.keyboard.typeSearch = 2, enyo.keyboard.typeRange = 3, enyo.keyboard.typeEmail = 4, enyo.keyboard.typeNumber = 5, enyo.keyboard.typePhone = 6, enyo.keyboard.typeURL = 7, enyo.keyboard.typeColor = 8, enyo.keyboard.hide = function() {}, enyo.keyboard.forceShow = function(a) {}, enyo.keyboard.forceHide = function() {}, enyo.keyboard.isShowing = function() {}, enyo.keyboard.isManualMode = function() {}, enyo.keyboard.warnManual = function() {
enyo.warn("Cannot show or hide keyboard when not in manual mode; call enyo.keyboard.setManualMode(true)");
}, enyo.requiresWindow(function() {
Mojo = window.Mojo || {}, Mojo.positiveSpaceChanged = function(a, b) {
a !== 0 && b !== 0 && enyo.keyboard.positiveSpaceChanged(a, b);
}, Mojo.keyboardShown = function(a) {
enyo.keyboard._isShowing = a, enyo.dispatch({
type: "keyboardShown",
showing: a
});
}, enyo.dispatcher.features.push(function(a) {
if (enyo.keyboard.events[a.type]) return enyo.keyboard[a.type](a);
}), window.PalmSystem && PalmSystem.setManualKeyboardEnabled && (enyo.keyboard.setResizesWindow = function(a) {
this.resizesWindow = a, this.resizesWindow && (enyo.keyboard.modalBounds = null), PalmSystem.allowResizeOnPositiveSpaceChange ? PalmSystem.allowResizeOnPositiveSpaceChange(a) : console.log("Keyboard resizing cannot be changed.");
}, enyo.keyboard.setManualMode = function(a) {
enyo.keyboard._manual = a, PalmSystem.setManualKeyboardEnabled(a);
}, enyo.keyboard.isManualMode = function() {
return enyo.keyboard._manual;
}, enyo.keyboard.suspend = function() {
enyo.keyboard.isManualMode() && enyo.warn("Keyboard suspended when in manual mode"), PalmSystem.setManualKeyboardEnabled(!0);
}, enyo.keyboard.resume = function() {
enyo.keyboard.isManualMode() || enyo.keyboard.setManualMode(!1);
}, enyo.keyboard.show = function(a) {
enyo.keyboard.isManualMode() ? PalmSystem.keyboardShow(a || 0) : enyo.keyboard.warnManual();
}, enyo.keyboard.hide = function() {
enyo.keyboard.isManualMode() ? PalmSystem.keyboardHide() : enyo.keyboard.warnManual();
}, enyo.keyboard.forceShow = function(a) {
enyo.keyboard.setManualMode(!0), PalmSystem.keyboardShow(a || 0);
}, enyo.keyboard.forceHide = function() {
enyo.keyboard.setManualMode(!0), PalmSystem.keyboardHide();
}, enyo.keyboard.isShowing = function() {
return enyo.keyboard._isShowing;
});
});

// palm/system/windows/windows.js

enyo.windows = {
openWindow: function(a, b, c, d, e) {
var f = d || {};
f.window = f.window || "card";
var g = f._enyoOpener || this.getRootWindow();
delete f._enyoOpener;
var h = this.fetchWindow(b);
if (h) console.warn('Window "' + b + '" already exists, activating it'), this.activateWindow(h, c); else {
if (c) {
var i = enyo.fetchAppRootPath();
if (a[0] === "/" && a.indexOf(i.slice(7)) !== 0 || a.indexOf("file:///") === 0 && a.indexOf(i) !== 0) a = a + "?enyoWindowParams=" + encodeURIComponent(enyo.json.stringify(c));
}
h = this.agent.open(g, a, b || "", f, e), this.finishOpenWindow(h, c), this.manager.setPendingParamsList(h, []);
}
return h;
},
finishOpenWindow: function(a, b) {
a.name = enyo.windows.ensureUniqueWindowName(a, a.name), this.assignWindowParams(a, b), this.manager.addWindow(a);
},
ensureUniqueWindowName: function(a, b) {
var c = this.getWindows(), d = c[b];
return this.agent.isValidWindowName(b) && (!d || d == a) ? b : this.calcUniqueWindowName();
},
calcUniqueWindowName: function() {
var a = this.getWindows(), b = "window";
for (var c = 1, d; Boolean(a[d = b + (c > 1 ? String(c) : "")]); c++) ;
return d;
},
openDashboard: function(a, b, c, d) {
return d = d || {}, d.window = "dashboard", this.openWindow(a, b, c, d);
},
openPopup: function(a, b, c, d, e, f) {
d = d || {}, d.window = "popupalert";
var g = this.openWindow(a, b, c, d, "height=" + (e || 200));
return f && g.PalmSystem && g.PalmSystem.addNewContentIndicator(), g;
},
activate: function(a, b, c, d, e) {
var f = this.fetchWindow(b);
return f ? this.activateWindow(f, c) : a && (f = this.openWindow(a, b, c, d, e)), f;
},
activateWindow: function(a, b) {
this.agent.activate(a), b && this.setWindowParams(a, b);
},
deactivate: function(a) {
var b = this.fetchWindow(a);
this.deactivateWindow(b);
},
deactivateWindow: function(a) {
a && this.agent.deactivate(a);
},
addBannerMessage: function(a, b, c, d, e, f) {
return this.agent.addBannerMessage.apply(this.agent, arguments);
},
removeBannerMessage: function(a) {
this.agent.removeBannerMessage.apply(this.agent, arguments);
},
setWindowProperties: function(a, b) {
this.agent.setWindowProperties.apply(this.agent, arguments);
},
setWindowParams: function(a, b) {
var c = this.manager.getPendingParamsList(a);
c ? c.push(b) : a.postMessage("enyoWindowParams=" + enyo.json.stringify(b), "*");
},
assignWindowParams: function(a, b) {
var c;
try {
c = b && enyo.isString(b) ? enyo.json.parse(b) : b || {};
} catch (d) {
console.error("Invalid window params: " + d), c = {};
}
a.enyo = a.enyo || {}, a.enyo.windowParams = c || {};
},
fetchWindow: function(a) {
return this.manager.fetchWindow(a);
},
getRootWindow: function() {
return this.manager.getRootWindow();
},
getWindows: function() {
return this.manager.getWindows();
},
getActiveWindow: function() {
return this.manager.getActiveWindow();
},
renameWindow: function(a, b) {
var c = this.manager.getPendingParamsList(a);
return this.manager.removeWindow(a), a.name = enyo.windows.ensureUniqueWindowName(a, b), this.manager.addWindow(a), this.manager.setPendingParamsList(a, c), a.name;
}
};

// palm/system/windows/agent.js

enyo.windows.agent = {
open: function(a, b, c, d, e) {
var f = enyo.makeAbsoluteUrl(window, b), g = d && enyo.isString(d) ? d : enyo.json.stringify(d), g = "attributes=" + g, h = e ? e + ", " : "";
return a.open(f, c, h + g);
},
activate: function(a) {
a.PalmSystem && a.PalmSystem.activate();
},
deactivate: function(a) {
a.PalmSystem && a.PalmSystem.deactivate();
},
addBannerMessage: function() {
return PalmSystem.addBannerMessage.apply(PalmSystem, arguments);
},
removeBannerMessage: function(a) {
PalmSystem.removeBannerMessage.apply(PalmSystem, arguments);
},
setWindowProperties: function(a, b) {
a.PalmSystem.setWindowProperties(b);
},
isValidWindow: function(a) {
return Boolean(a && a.closed === !1);
},
isValidWindowName: function(a) {
return a;
}
};

// palm/system/windows/browserAgent.js

enyo.windows.browserAgent = {
open: function(a, b, c, d, e) {
var f = enyo.makeAbsoluteUrl(window, b), g = a.document, h = g.createElement("iframe");
h.src = f, h._enyoWrapperIframe = !0, h.setAttribute("frameborder", 0);
var i = (e || "").match(/height=(.*)($|,)/), j = i && i[1] || d.window == "dashboard" && 96;
j ? h.style.cssText = "position:absolute; left: 0; right: 0; bottom: 0px; height: " + j + "px; width:100%" : h.style.cssText = "position:absolute; left: 0; right: 0; width:100%;height:100%;", g.body.appendChild(h);
var k = h.contentWindow;
return k.name = c, k.close = function() {
this.frameElement.parentNode.removeChild(this.frameElement);
}, k;
},
activate: function(a) {
var b = enyo.windows.getWindows(), c;
for (var d in b) c = b[d].frameElement, c && c._enyoWrapperIframe && (c.style.display = a.name == d ? "" : "none");
a.enyo.windows.events.handleActivated();
},
deactivate: function(a) {
var b = a.frameElement;
b && (b.style.zIndex = -1), a.enyo.windows.events.handleDeactivated();
},
addBannerMessage: function() {
console.log("addBannerMessage", arguments);
},
removeBanner: function() {
console.log("removeBanner");
},
isValidWindow: function(a) {
return Boolean(a && !a.closed);
},
isValidWindowName: function(a) {
return a && a.charAt(0) != "<";
},
asyncActivate: function() {
enyo.asyncMethod(enyo.windows, "activateWindow", window);
}
}, enyo.requiresWindow(function() {
window.PalmSystem || (enyo.dispatcher.features.push(function(a) {
a.type == "keydown" && a.ctrlKey && a.keyCode == 192 && enyo.appMenu.toggle();
}), enyo.mixin(enyo.windows.agent, enyo.windows.browserAgent), window.addEventListener("pagehide", function(event) {
if (event.persisted) return;
enyo.windows.events.handleDeactivated();
var a = window.parent;
if (a !== window && a.enyo) a.enyo.windows.agent.asyncActivate();
}, !1), window.addEventListener("load", function() {
enyo.windows.activateWindow(window);
}));
});

// palm/system/windows/events.js

enyo.windows.events = {
dispatchEvent: function(a, b) {
a.enyo.dispatch(b);
},
handleAppMenu: function(a) {
var b = enyo.windows.getActiveWindow();
if (b && a["palm-command"] == "open-app-menu" && b.enyo) return b.enyo.appMenu.toggle(), !0;
},
handleActivated: function() {
this.dispatchEvent(window, {
type: "windowActivated"
});
},
handleDeactivated: function() {
enyo.appMenu.close(), this.dispatchEvent(window, {
type: "windowDeactivated"
});
},
handleWindowHidden: function() {
this.dispatchEvent(window, {
type: "windowHidden"
});
},
handleWindowShown: function() {
this.dispatchEvent(window, {
type: "windowShown"
});
},
handleRelaunch: function() {
var a = enyo.windows.getRootWindow(), b = PalmSystem.launchParams;
try {
b = b && enyo.json.parse(b);
} catch (c) {
console.error("Invalid launch params: " + c), b = {};
}
return this.handleAppMenu(b) ? !0 : (enyo.windows.assignWindowParams(a, b), enyo.windows.setWindowParams(a, b), this.dispatchApplicationRelaunch(a));
},
dispatchWindowParamsChange: function(a) {
var b = a.enyo.windowParams, c = "windowParamsChange", d = c + "Handler";
this.dispatchEvent(a, {
type: c,
params: b
}), enyo.call(a.enyo, d, [ b ]);
},
dispatchApplicationRelaunch: function(a) {
var b = a.enyo.windowParams, c = "applicationRelaunch", d = c + "Handler", e = {
type: c,
params: b
};
this.dispatchEvent(a, e);
var f = enyo.call(a.enyo, d, [ b ]), g = enyo.call(enyo.application, d, [ b ]);
return Boolean(e.handler || f || g);
}
}, enyo.requiresWindow(function() {
Mojo = window.Mojo || {}, Mojo.stageActivated = function() {
enyo.windows.events.handleActivated();
}, Mojo.stageDeactivated = function() {
enyo.windows.events.handleDeactivated();
}, Mojo.hide = function() {
enyo.windows.events.handleWindowHidden();
}, Mojo.show = function() {
enyo.windows.events.handleWindowShown();
}, Mojo.relaunch = function() {
return enyo.windows.events.handleRelaunch();
};
});

// palm/system/windows/manager.js

enyo.windows.manager = {
getRootWindow: function() {
var a = window.opener || window.rootWindow || window.top || window;
return a.setTimeout || (a = window), a;
},
getWindows: function() {
var a = this.getRootWindow(), b = a.enyo.windows.manager, c = b._windowList, d = {};
for (var e in c) this.isValidWindow(c[e]) && (d[e] = c[e]);
return b._windowList = d, d;
},
getWindowName: function(a) {
if (a.name) return a.name;
var b = this.getRootWindow().enyo.windows.manager._windowList, c = Object.keys(b);
for (var d = 0; d < c.length; d++) if (b[c[d]] === a) return c[d];
return undefined;
},
_windowList: {},
_pendingWindowParams: {},
getPendingParamsList: function(a) {
var b = this.getRootWindow().enyo.windows.manager;
return b._pendingWindowParams[a.name];
},
setPendingParamsList: function(a, b) {
var c = this.getRootWindow().enyo.windows.manager;
c._pendingWindowParams[a.name] = b;
return;
},
executePendingWindowParams: function(a) {
var b = this.getWindowName(a), c = this.getRootWindow().enyo.windows.manager, d = c._pendingWindowParams[b];
delete c._pendingWindowParams[b], d || console.warn("WARNING: Executing pending window params, but no params list found.");
while (d && d.length) enyo.windows.setWindowParams(a, d.shift());
},
isValidWindow: function(a) {
return enyo.windows.agent.isValidWindow(a);
},
addWindow: function(a) {
var b = this.getWindows();
b[a.name] = a;
},
removeWindow: function(a) {
var b = this.getWindows();
delete b[a.name];
},
fetchWindow: function(a) {
var b = this.getWindows();
return b[a];
},
getActiveWindow: function() {
var a = this.getWindows(), b;
for (var c in a) {
b = a[c];
if (b.PalmSystem && b.PalmSystem.isActivated) return b;
}
},
resetRootWindow: function(a) {
var b = this.getWindows(), c, d = this.findRootableWindow(b);
if (d) {
this.transferRootToWindow(d, a);
for (var e in b) c = b[e], c.rootWindow = c == d ? null : d, this.setupApplication(c);
}
},
findRootableWindow: function(a) {
var b;
for (var c in a) {
b = a[c];
if (b.enyo && b.enyo.windows) return a[c];
}
},
setupApplication: function(a) {
var b = a.enyo;
b && (b.application = (b.windows.getRootWindow().enyo || b).application || {});
},
transferRootToWindow: function(a, b) {
var c = a.enyo.windows.manager, d = b.enyo.windows.manager;
c._windowList = enyo.clone(d._windowList), c._activeWindow = d._activeWindow;
},
addUnloadListener: function() {
window.addEventListener(window.PalmSystem ? "unload" : "pagehide", enyo.hitch(this, function(event) {
if (event && event.persisted) return;
this.removeWindow(window), this.getRootWindow() == window && this.resetRootWindow(window);
}), !1);
},
addLoadListener: function() {
window.addEventListener("load", function() {
enyo.windows.events.dispatchWindowParamsChange(window);
}, !1);
},
addMessageListener: function() {
var a = this;
window.addEventListener("message", function(b) {
var c = "enyoWindowParams=";
b.data.indexOf(c) === 0 ? (enyo.windows.assignWindowParams(window, b.data.slice(c.length)), enyo.windows.events.dispatchWindowParamsChange(window)) : b.data === "enyoWindowReady" && a.executePendingWindowParams(b.source);
}, !1);
}
}, enyo.requiresWindow(function() {
var a = enyo.windowParams || window.PalmSystem && PalmSystem.launchParams;
!a && enyo.args.enyoWindowParams && (a = decodeURIComponent(enyo.args.enyoWindowParams)), enyo.windows.finishOpenWindow(window, a);
var b = enyo.windows.manager;
b.addUnloadListener(), b.addLoadListener(), b.addMessageListener(), (window.opener || window.parent).postMessage("enyoWindowReady", "*"), b.setupApplication(window);
});

// palm/system/setuplogging.js

(function() {
setupLoggingLevel = function() {
var a = enyo.fetchRootFrameworkConfig();
a && enyo.setLogLevel(a.logLevel);
var b = enyo.fetchFrameworkConfig();
b && enyo.setLogLevel(b.logLevel);
var c = enyo.fetchAppInfo();
c && enyo.setLogLevel(c.logLevel);
}, setupLoggingLevel();
})();

// palm/system/Dashboard.js

enyo.kind({
name: "enyo.Dashboard",
kind: enyo.Component,
published: {
layers: null,
smallIcon: ""
},
events: {
onIconTap: "",
onMessageTap: "",
onTap: "",
onUserClose: "",
onLayerSwipe: "",
onDashboardActivated: "",
onDashboardDeactivated: ""
},
components: [ {
kind: "ApplicationEvents",
onUnload: "destroy"
} ],
indexPath: "$palm-system/dashboard-window/dashboard.html",
create: function() {
this.inherited(arguments), this.layers = [], this.dashboardId = Math.random(), this.handleMessageHitched = enyo.hitch(this, "handleMessage"), window.addEventListener("message", this.handleMessageHitched);
},
destroy: function() {
this.layers.length = 0, this.updateWindow(), window.removeEventListener("message", this.handleMessageHitched), this.inherited(arguments);
},
push: function(a) {
a && (this.layers.push(a), this.updateWindow());
},
pop: function() {
var a = this.layers.pop();
return this.updateWindow(), a;
},
setLayers: function(a) {
this.layers = a.slice(0), this.updateWindow();
},
updateWindow: function() {
var a = this.window && this.window.closed === !1;
if (this.layers.length) {
var b = {
layers: this.layers,
docPath: document.location.pathname,
dashboardId: this.dashboardId
};
if (!a) {
var c = {
webosDragMode: "manual",
window: "dashboard",
_enyoOpener: window
};
this.smallIcon && (c.icon = this.smallIcon), this.window = enyo.windows.openDashboard(enyo.path.rewrite(this.indexPath), this.name, b, c);
} else enyo.windows.activate(undefined, this.name, b);
} else a && this.window.close(), this.window = undefined;
},
handleMessage: function(a) {
if (!this.window) return;
var b = a.source === this.window || a.source === undefined && this.window.closed !== !1;
if (!b) return;
var c = "enyoDashboardEvent=";
if (a.data.indexOf(c) !== 0) return;
var d = enyo.json.parse(a.data.slice(c.length));
if (d.dashboardId !== this.dashboardId || !d.event || d.event.indexOf("do") !== 0 || !this[d.event]) return;
switch (d.event) {
case "doLayerSwipe":
this.layers.pop(), this.doLayerSwipe.apply(this, d.args);
break;
case "doUserClose":
this.layers.length = 0, this.window = undefined, this.doUserClose();
break;
default:
this[d.event].apply(this, d.args);
}
}
});

// palm/system/CrossAppUI.js

enyo.kind({
name: "enyo.CrossAppUI",
kind: enyo.Iframe,
published: {
app: "",
path: "",
params: null
},
events: {
onResult: ""
},
components: [ {
name: "getAppPath",
kind: "enyo.PalmService",
service: "palm://com.palm.applicationManager/",
method: "getAppBasePath",
onResponse: "gotAppInfo"
} ],
className: "enyo-iframe enyo-view",
create: function() {
this.inherited(arguments), this.params = this.params || {}, this.appPath = "", this.checkLoadHitched = enyo.hitch(this, "checkLoad"), this.handleMessageHitched = enyo.hitch(this, "handleMessage"), window.addEventListener("message", this.handleMessageHitched);
},
destroy: function() {
window.removeEventListener("message", this.handleMessageHitched), this.inherited(arguments);
},
rendered: function() {
this.inherited(arguments), this.app ? this.appChanged() : this.path && this.pathChanged();
},
appChanged: function() {
this.appPath = "", this.app ? this.$.getAppPath.call({
appId: this.app
}) : this.pathChanged();
},
gotAppInfo: function(a, b) {
if (!b || !b.returnValue) {
console.error("Could not get app path: " + (b && b.errorText));
return;
}
this.appPath = b.basePath, this.appPath = this.appPath || "", this.appPath && (this.appPath = this.appPath.slice(0, this.appPath.lastIndexOf("/") + 1), this.pathChanged());
},
pathChanged: function() {
var a = "";
this.path && (this.appPath ? a = this.appPath + this.path : this.app || (a = this.path), a && (console.log("CrossAppUI: Loading cross-app UI at " + a), a = a + "?enyoWindowParams=" + encodeURIComponent(enyo.json.stringify(this.params)), this._checkLoadTimerId || (this._checkLoadTimerId = window.setTimeout(this.checkLoadHitched, 1e3)))), this.setAttribute("src", a);
},
checkLoad: function() {
var a = this.node, b = a && a.contentDocument;
this._checkLoadTimerId = undefined, b && b.readyState === "complete" && b.location.href === "about:blank" && this.path ? (console.log("CrossAppUI: checkLoad: Kicking iframe."), this.pathChanged()) : console.log("CrossAppUI: checkLoad: things look okay.");
},
paramsChanged: function() {
this.path && this.node && this.node.contentWindow && enyo.windows.setWindowParams(this.node.contentWindow, this.params);
},
handleMessage: function(a) {
var b = "enyoCrossAppResult=";
a.source === (this.node && this.node.contentWindow) && a.data.indexOf(b) === 0 && this.doResult(enyo.json.parse(a.data.slice(b.length)));
}
});

// palm/system/CrossAppResult.js

enyo.kind({
name: "enyo.CrossAppResult",
kind: enyo.Component,
sendResult: function(a) {
window.parent && window.parent.postMessage("enyoCrossAppResult=" + enyo.json.stringify(a), "*");
}
});

// palm/system/FilePicker.js

enyo.kind({
name: "enyo.FilePicker",
kind: "enyo.Popup",
className: "enyo-popup enyo-filepicker",
published: {
fileType: undefined,
previewLabel: undefined,
extensions: undefined,
allowMultiSelect: !1,
currentRingtonePath: undefined,
cropWidth: undefined,
cropHeight: undefined
},
events: {
onPickFile: ""
},
dismissWithClick: !1,
modal: !0,
scrim: !0,
filePickerPath: "/usr/lib/luna/system/luna-systemui/app/FilePicker/filepicker.html",
components: [ {
className: "enyo-filepicker-container",
components: [ {
name: "crossapp",
kind: "CrossAppUI",
onResult: "handleResult"
} ]
} ],
pickFile: function() {
this.validateComponents(), this.updateParams(), this.$.crossapp.setPath(this.filePickerPath), this.openAtCenter();
},
updateParams: function() {
var a = {}, b = this;
Object.keys(this.published).forEach(function(c) {
b[c] !== undefined && (a[c] = b[c]);
}), this.fileType && !enyo.isString(this.fileType) && (a.fileTypes = this.fileType, a.fileType = undefined), this.$.crossapp.setParams(a);
},
handleResult: function(a, b) {
this.$.crossapp.setPath(""), b.result && this.doPickFile(b.result), this.close();
}
});

// palm/layout/OrderedLayout.js

enyo.kind({
name: "enyo.OrderedLayout",
getShowingChildren: function(a) {
var b = [];
for (var c = 0, d = a.children, e; e = d[c]; c++) e.showing && b.push(e);
return b;
},
flow: function(a) {
var b = this.getShowingChildren(a), c = b.length;
for (var d = 0, e, f; e = b[d]; d++) f = c === 1 ? "single" : d === 0 ? "first" : d === c - 1 ? "last" : "middle", this.styleChild(e, "enyo-" + f);
},
styleChild: function(a, b) {
a.setOrderStyle ? a.setOrderStyle(b) : this.defaultStyleChild(a, b);
},
defaultStyleChild: function(a, b) {
var c = a._orderStyle;
c && a.removeClass(c), a.addClass(b), a._orderStyle = b;
}
});

// palm/controls/button/NotificationButton.js

enyo.kind({
name: "enyo.NotificationButton",
kind: enyo.Button,
className: "enyo-button enyo-notification-button"
});

// palm/controls/button/IconButton.js

enyo.kind({
name: "enyo.IconButton",
kind: enyo.CustomButton,
className: "enyo-button",
published: {
icon: "",
iconIsClassName: !1
},
components: [ {
name: "icon",
className: "enyo-button-icon",
showing: !1
}, {
name: "caption",
className: "enyo-button-icon-text"
} ],
create: function() {
this.inherited(arguments), this.captionChanged(), this.iconChanged();
},
iconChanged: function(a) {
this.$.icon.setShowing(Boolean(this.icon)), this.iconIsClassName ? this.applyIconClassName(a) : this.applyIconImage(a);
},
applyIconImage: function() {
this.$.icon.applyStyle("background-image", "url(" + enyo.path.rewrite(this.icon) + ")"), this.$.icon.applyStyle("background-repeat", "no-repeat");
},
applyIconClassName: function(a) {
a && this.$.icon.removeClass(a), this.$.icon.addClass(this.icon);
},
captionChanged: function() {
this.$.caption.setContent(this.caption), this.$.caption.setShowing(this.caption);
}
});

// palm/controls/button/Pushable.js

enyo.kind({
name: "enyo.Pushable",
kind: enyo.Control,
events: {
ondown: "",
onup: ""
},
styleForDown: function() {
this.applyStyle("background-color", "gray");
},
styleForUp: function() {
this.applyStyle("background-color", "inherit");
},
mousedownHandler: function(a, b) {
this.styleForDown(), this.doDown();
},
mouseupHandler: function(a, b) {
this.styleForUp(), this.doUp();
}
});

// palm/controls/button/ActivityButton.js

enyo.kind({
name: "enyo.ActivityButton",
kind: enyo.Button,
published: {
active: !1
},
layoutKind: "HFlexLayout",
chrome: [ {
name: "caption",
flex: 1
}, {
name: "spinner",
kind: "Spinner",
className: "enyo-activitybutton-spinner"
} ],
create: function() {
this.inherited(arguments), this.activeChanged();
},
activeChanged: function() {
this.$.spinner.setShowing(this.active);
},
captionChanged: function() {
this.$.caption.setContent(this.caption);
}
});

// palm/controls/button/GrabButton.js

enyo.kind({
name: "enyo.GrabButton",
kind: enyo.CustomButton,
className: "enyo-grabbutton",
slidingHandler: !0,
allowDrag: !0
});

// palm/controls/input/PasswordInput.js

enyo.kind({
name: "enyo.PasswordInput",
kind: enyo.Input,
create: function() {
this.inherited(arguments), this.$.input.setAttribute("type", "password"), this.setAutoCapitalize("lowercase"), this.setSpellcheck(!1), this.setAutocorrect(!1);
}
});

// palm/controls/input/RoundedInput.js

enyo.kind({
name: "enyo.RoundedInput",
kind: enyo.Input,
alwaysLooksFocused: !0,
className: "enyo-input enyo-rounded-input"
});

// palm/controls/input/ToolInput.js

enyo.kind({
name: "enyo.ToolInput",
kind: enyo.Input,
className: "enyo-input enyo-tool-input"
});

// palm/controls/input/SearchInput.js

enyo.kind({
name: "enyo.SearchInput",
kind: enyo.Input,
changeOnInput: !0,
alwaysLooksFocused: !0,
hint: enyo._$L("Search"),
keypressInputDelay: 250,
events: {
onCancel: ""
},
components: [ {
name: "icon",
kind: "CustomButton",
className: "enyo-search-input-search",
onclick: "iconClick"
} ],
iconClick: function() {
this.isEmpty() || (this.setValue(""), this.doCancel());
},
inputHandler: function() {
return this.updateIconClass(), this.inherited(arguments);
},
updateIconClass: function() {
var a = this.isEmpty();
a != this.lastEmpty && this.$.icon.addRemoveClass("enyo-search-input-cancel", !a), this.lastEmpty = a;
},
valueChanged: function() {
this.inherited(arguments), this.updateIconClass();
}
});

// palm/controls/input/RoundedSearchInput.js

enyo.kind({
name: "enyo.RoundedSearchInput",
kind: enyo.SearchInput,
className: "enyo-input enyo-rounded-input"
});

// palm/controls/input/ToolSearchInput.js

enyo.kind({
name: "enyo.ToolSearchInput",
kind: enyo.SearchInput,
className: "enyo-input enyo-tool-input"
});

// palm/controls/input/RoundedInputBox.js

enyo.kind({
name: "enyo.RoundedInputBox",
kind: enyo.InputBox,
className: "enyo-input enyo-rounded-input",
alwaysLooksFocused: !0
});

// palm/controls/input/ToolInputBox.js

enyo.kind({
name: "enyo.ToolInputBox",
kind: enyo.InputBox,
className: "enyo-input enyo-tool-input"
});

// palm/controls/OrderedContainer.js

enyo.kind({
name: "enyo.OrderedContainer",
kind: enyo.Control,
layoutKind: "HFlexLayout",
create: function() {
this.inherited(arguments), this.orderedLayout = new enyo.OrderedLayout(this);
},
flow: function() {
this.orderedLayout.flow(this), this.inherited(arguments);
}
});

// palm/controls/button/ToolButton.js

enyo.kind({
name: "enyo.ToolButton",
kind: enyo.IconButton,
className: "enyo-tool-button",
captionedClassName: "enyo-tool-button-captioned",
chrome: [ {
name: "client",
className: "enyo-tool-button-client"
} ],
captionChanged: function() {
this.inherited(arguments), this.$.client.addRemoveClass(this.captionedClassName, this.caption);
},
setState: function(a, b) {
this.$.client.addRemoveClass(this.cssNamespace + "-" + a, Boolean(b));
}
});

// palm/controls/button/ButtonHeader.js

enyo.kind({
name: "enyo.ButtonHeader",
kind: enyo.Button,
style: "display: block",
className: "enyo-button enyo-button-header",
chrome: [ {
name: "client",
className: "enyo-button-header-client"
} ],
create: function() {
this.inherited(arguments), this.contentChanged();
},
layoutKindChanged: function() {
this.$.client.setLayoutKind(this.layoutKind);
},
contentChanged: function() {
this.$.client.setContent(this.content);
}
});

// palm/controls/button/ToggleButton.js

/**
A control that looks like a switch with labels for two states. Each time a ToggleButton is tapped,
it switches its state and fires an onChange event.

	{kind: "ToggleButton", onLabel: "foo", offLabel: "bar", onChange: "buttonToggle"}

	buttonToggle: function(inSender, inState) {
		this.log("Toggled to state" + inState);
	}

To find out the state of the button, use getState:

	queryToggleState: function() {
		return this.$.toggleButton.getState();
	}
*/
enyo.kind({
	name: "enyo.ToggleButton", 
	kind: enyo.Control,
	published: {
		state: false,
		onLabel: enyo._$L("On"),
		offLabel: enyo._$L("Off"),
		disabled: false
	},
	events: {
		/**
		The onChange event fires when the user changes the state of the toggle button, 
		but not when the state is changed programmatically.
		*/
		onChange: ""
	},
	className: "enyo-toggle-button",
	domAttributes:{role:"switch",tabindex:"0","aria-checked":"false"},
	layoutKind: "HFlexLayout", 
	align: "center",
	chrome: [
		{name: "bar", className: "enyo-toggle-button-bar", components: [
			{name: "labelOn", nodeTag: "span", className: "enyo-toggle-label-on", content: "On"},
			{name: "labelOff", nodeTag: "span", className: "enyo-toggle-label-off", content: "Off"}
		]}
	],
	//* @protected
	labels: {"true": "ON&nbsp;", "false": "OFF"},
	ready: function() {
		this.stateChanged();
		this.onLabelChanged();
		this.offLabelChanged();
		this.disabledChanged();
	},
	onLabelChanged: function() {
		this.$.labelOn.setContent(this.onLabel);
	},
	offLabelChanged: function() {
		this.$.labelOff.setContent(this.offLabel);
	},
	stateChanged: function() {
		this.setAttribute("aria-checked",String(!!this.state));
		this.$.bar.setClassName("enyo-toggle-button-bar " + (this.state ? "on" : "off"));
		this.$.labelOn.applyStyle("display", this.state ? "inline" : "none");
		this.$.labelOff.applyStyle("display", this.state ? "none" : "inline");
	},
	disabledChanged: function() {
		this.setAttribute("aria-disabled",String(!!this.disabled));
		this.setAttribute("tabindex",this.disabled?"-1":"0");
		this.$.bar.addRemoveClass("disabled", this.disabled);
		this.$.labelOn.addRemoveClass("enyo-disabled", this.disabled);
		this.$.labelOff.addRemoveClass("enyo-disabled", this.disabled);
	},
	updateState: function(inState) {
		if (!this.disabled && this.state!==!!inState) {
			this.setState(!!inState);
			this.doChange(this.state);
		}
	},
	clickHandler: function() {
		this.updateState(!this.getState());
	},
	keydownHandler:function(inSender,e){
		if(e.key==="Enter"||e.key===" "||e.keyCode===13||e.keyCode===32){
			e.preventDefault();if(!e.repeat)this.updateState(!this.getState());return true;
		}
	},
	flickHandler: function(inSender, inEvent) {
		if (Math.abs(inEvent.xVel) > Math.abs(inEvent.yVel)) {
			this.updateState(inEvent.xVel > 0);
		}
	},
	dragstartHandler: function(inSender, inEvent) {
		this._dx0 = inEvent.dx;
	},
	dragHandler: function(inSender, inEvent) {
		var d = inEvent.dx - this._dx0;
		if (Math.abs(d) > 15) {
			this.updateState(d > 0);
			this._dx0 = inEvent.dx;
		}
	},
	dragfinishHandler: function(inSender, inEvent) {
		inEvent.preventClick();
	}
});

// palm/controls/button/CheckBox.js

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

// palm/controls/PrevNextBanner.js

enyo.kind({
name: "enyo.PrevNextBanner",
published: {
previousDisabled: !1,
nextDisabled: !1
},
events: {
onPrevious: "",
onNext: ""
},
kind: enyo.HFlexBox,
align: "center",
chrome: [ {
name: "previous",
className: "enyo-banner-prev",
kind: enyo.CustomButton,
onclick: "doPrevious"
}, {
name: "client",
flex: 1,
kind: enyo.HFlexBox,
align: "center",
className: "enyo-banner-content"
}, {
name: "next",
className: "enyo-banner-next",
kind: enyo.CustomButton,
onclick: "doNext"
} ],
create: function() {
this.addClass("enyo-prev-next-banner"), this.inherited(arguments), this.contentChanged(), this.nextDisabledChanged(), this.previousDisabledChanged();
},
contentChanged: function() {
this.$.client.setContent(this.content);
},
_disabledChanged: function(a, b) {
a.setDisabled(b);
},
nextDisabledChanged: function() {
this._disabledChanged(this.$.next, this.nextDisabled);
},
previousDisabledChanged: function() {
this._disabledChanged(this.$.previous, this.previousDisabled);
}
});

// palm/controls/BasicWebView.js

enyo.weightedAverage = {
data: {},
count: 4,
weights: [ 1, 2, 4, 8 ],
compute: function(a, b) {
this.data[b] || (this.data[b] = []);
var c = this.data[b];
c.push(a), c.length > this.count && c.shift();
for (var d = 0, e = 0, f = 0, g, h; (g = c[d]) && (h = this.weights[d]); d++) f += g * h, e += h;
return e = e || 1, f /= e, f;
},
clear: function(a) {
this.data[a] = [];
}
}, enyo.kind({
name: "enyo.BasicWebView",
kind: enyo.Control,
published: {
identifier: "",
url: "",
minFontSize: 16,
enableJavascript: !0,
blockPopups: !0,
acceptCookies: !0,
headerHeight: 0,
redirects: [],
systemRedirects: [],
networkInterface: "",
dnsServers: [],
ignoreMetaTags: !1,
cacheAdapter: !0
},
domAttributes: {
onblur: enyo.bubbler,
tabIndex: 0
},
requiresDomMousedown: !0,
events: {
onMousehold: "",
onResized: "",
onPageTitleChanged: "",
onUrlRedirected: "",
onSingleTap: "",
onLoadStarted: "",
onLoadProgress: "",
onLoadStopped: "",
onLoadComplete: "",
onFileLoad: "",
onAlertDialog: "",
onConfirmDialog: "",
onPromptDialog: "",
onSSLConfirmDialog: "",
onUserPasswordDialog: "",
onOpenSelect: "",
onNewPage: "",
onPrint: "",
onEditorFocusChanged: "",
onScrolledTo: "",
onConnected: "",
onDisconnected: "",
onError: ""
},
lastUrl: "",
style: "display: block; -webkit-transform:translate3d(0,0,0)",
nodeTag: "object",
create: function() {
this.inherited(arguments), this.history = [], this.callQueue = [], this.dispatcher = enyo.dispatcher, this.domAttributes.type = "application/x-palm-browser", this.log("cache", this.cacheAdapter), this.domAttributes["x-palm-cache-plugin"] = this.cacheAdapter, this._flashGestureLock = !1;
},
destroy: function() {
this.callQueue = null, this.node.eventListener = null, this.inherited(arguments);
},
rendered: function() {
this.inherited(arguments), this.hasNode() && (this.node.eventListener = this, this.node.addEventListener("touchstart", enyo.bind(this, "touchHandler")), this.node.addEventListener("touchmove", enyo.bind(this, "touchHandler")), this.node.addEventListener("touchend", enyo.bind(this, "touchHandler")), this.history = [], this.lastUrl = "", this.adapterReady() && this.connect());
},
blurHandler: function() {
window.PalmSystem && window.PalmSystem.editorFocused(!1, 0, 0);
},
touchHandler: function() {},
adapterReady: function() {
return this.hasNode() && this.node.openURL;
},
adapterInitialized: function() {
this.log("node", this.hasNode(), "func", this.node && this.node.openUrl), this._serverConnected = !1, this.connect();
},
serverConnected: function() {
this.log(), this._serverConnected = !0, this.initView(), this.doConnected();
},
connect: function() {
this.adapterReady() && !this._serverConnected && this._connect();
},
_connect: function() {
try {
this.node.setPageIdentifier(this.identifier || this.id), this.node.connectBrowserServer();
} catch (a) {}
},
initView: function() {
this.adapterReady() && this._serverConnected && (this.cacheBoxSize(), this.node.interrogateClicks(!1), this.node.setShowClickedLink(!0), this.node.pageFocused(!0), this.blockPopupsChanged(), this.acceptCookiesChanged(), this.enableJavascriptChanged(), this.systemRedirectsChanged(), this.redirectsChanged(), this.updateViewportSize(), this.minFontSizeChanged(), this.urlChanged());
},
resize: function() {
var a = enyo.fetchControlSize(this);
this._boxSize && (this._boxSize.w != a.w || this._boxSize.h != a.h) && this.cacheBoxSize(), this.updateViewportSize();
},
cacheBoxSize: function() {
this._boxSize = enyo.fetchControlSize(this), this.applyStyle("width", this._boxSize.w + "px"), this.applyStyle("height", this._boxSize.h + "px");
},
updateViewportSize: function() {
var a = enyo.calcModalControlBounds(this);
a.width && a.height && this.callBrowserAdapter("setVisibleSize", [ a.width, a.height ]);
},
urlChanged: function() {
this.url && this.callBrowserAdapter("openURL", [ this.url ]);
},
minFontSizeChanged: function() {
this.callBrowserAdapter("setMinFontSize", [ Number(this.minFontSize) ]);
},
dragstartHandler: function() {
return !0;
},
flickHandler: function(a, b) {
return this.callBrowserAdapter("handleFlick", [ b.xVel, b.yVel ]), !0;
},
enableJavascriptChanged: function() {
this.callBrowserAdapter("setEnableJavaScript", [ this.enableJavascript ]);
},
blockPopupsChanged: function() {
this.callBrowserAdapter("setBlockPopups", [ this.blockPopups ]);
},
acceptCookiesChanged: function() {
this.callBrowserAdapter("setAcceptCookies", [ this.acceptCookies ]);
},
headerHeightChanged: function() {
this.callBrowserAdapter("setHeaderHeight", [ this.headerHeight ]);
},
systemRedirectsChanged: function(a) {
this._redirectsChanged(this.systemRedirects, a);
},
redirectsChanged: function(a) {
this._redirectsChanged(this.redirects, a);
},
_redirectsChanged: function(a, b) {
for (var c = 0, d; d = b && b[c]; c++) this.callBrowserAdapter("addUrlRedirect", [ d.regex, !1, d.cookie, d.type || 0 ]);
for (c = 0, d; d = a[c]; c++) this.callBrowserAdapter("addUrlRedirect", [ d.regex, d.enable, d.cookie, d.type || 0 ]);
},
networkInterfaceChanged: function() {
this.networkInterface && this.callBrowserAdapter("setNetworkInterface", [ this.networkInterface ]);
},
dnsServersChanged: function() {
if (this.networkInterface) {
var a = this.dnsServers.join(",");
this.callBrowserAdapter("setDNSServers", [ a ]);
}
},
ignoreMetaTagsChanged: function() {
this.callBrowserAdapter("ignoreMetaTags", [ this.ignoreMetaTags ]);
},
clearHistory: function() {
this.callBrowserAdapter("clearHistory");
},
cutHandler: function() {
this.callBrowserAdapter("cut");
},
copyHandler: function() {
this.callBrowserAdapter("copy");
},
pasteHandler: function() {
this.callBrowserAdapter("paste");
},
selectAllHandler: function() {
this.callBrowserAdapter("selectAll");
},
callBrowserAdapter: function(a, b) {
if (this.adapterReady() && this._serverConnected) {
for (var c = 0, d; d = this.callQueue[c]; c++) this._callBrowserAdapter(d.name, d.args);
this.callQueue = [], this._callBrowserAdapter(a, b);
} else a !== "disconnectBrowserServer" && (this.log("queued!", a), this.callQueue.push({
name: a,
args: b
}), this.adapterReady() && !this._serverConnected && this.connect());
},
_callBrowserAdapter: function(a, b) {
a == "setHTML" ? this.log(a) : this.log(a, b), this.node[a] ? this.node[a].apply(this.node, b) : this.log("no such function", a);
},
showFlashLockedMessage: function() {
this.flashPopup == null && (this.flashPopup = this.createComponent({
kind: "Popup",
modal: !0,
style: "text-align:center",
components: [ {
content: $L("Tap outside or pinch when finished")
} ]
}), this.flashPopup.render(), this.flashPopup.hasNode() && (this.flashTransitionEndHandler = enyo.bind(this, "flashPopupTransitionEndHandler"), this.flashPopup.node.addEventListener("webkitTransitionEnd", this.flashTransitionEndHandler, !1))), this.flashPopup.applyStyle("opacity", 1), this.flashPopup.openAtCenter(), enyo.job(this.id + "-hideFlashPopup", enyo.bind(this, "hideFlashLockedMessage"), 2e3);
},
hideFlashLockedMessage: function() {
this.flashPopup.addClass("enyo-webview-flashpopup-animate"), this.flashPopup.applyStyle("opacity", 0);
},
flashPopupTransitionEndHandler: function() {
this.flashPopup.removeClass("enyo-webview-flashpopup-animate"), this.flashPopup.close();
},
urlTitleChanged: function(a, b, c, d) {
this.lastUrl = this.url, this.url = a, this.doPageTitleChanged(enyo.string.escapeHtml(b), a, c, d);
},
loadStarted: function() {
this.log(), this.doLoadStarted();
},
loadProgressChanged: function(a) {
this.doLoadProgress(a);
},
loadStopped: function() {
this.log(), this.doLoadStopped();
},
documentLoadFinished: function() {
this.log(), this.doLoadComplete();
},
mainDocumentLoadFailed: function(a, b, c, d) {
this.doError(b, d + ": " + c);
},
linkClicked: function(a) {},
urlRedirected: function(a, b) {
this.doUrlRedirected(a, b);
},
updateGlobalHistory: function(a, b) {},
firstPaintCompleted: function() {},
editorFocused: function(a, b, c) {
window.PalmSystem && (a && this.node.focus(), window.PalmSystem.editorFocused(a, b, c)), this.doEditorFocusChanged(a, b, c);
},
scrolledTo: function(a, b) {
this.doScrolledTo(a, b);
},
dialogAlert: function(a) {
this.doAlertDialog(a);
},
dialogConfirm: function(a) {
this.doConfirmDialog(a);
},
dialogPrompt: function(a, b) {
this.doPromptDialog(a, b);
},
dialogSSLConfirm: function(a, b, c) {
this.doSSLConfirmDialog(a, b, c);
},
dialogUserPassword: function(a) {
this.doUserPasswordDialog(a);
},
mimeNotSupported: function(a, b) {
this.doFileLoad(a, b);
},
mimeHandoffUrl: function(a, b) {
this.doFileLoad(a, b);
},
mouseInInteractiveChange: function(a) {
this._mouseInInteractive = a;
},
mouseInFlashChange: function(a) {
this._mouseInFlash = a;
},
flashGestureLockChange: function(a) {
this._flashGestureLock = a, this._flashGestureLock && this.showFlashLockedMessage();
},
createPage: function(a) {
this.doNewPage(a);
},
scrollTo: function(a, b) {},
metaViewportSet: function(a, b, c, d, e, f) {},
browserServerDisconnected: function() {
this.log(), this._serverConnected = !1, this.doDisconnected();
},
showPrintDialog: function() {
this.doPrint();
},
textCaretRectUpdate: function(a, b, c, d) {},
eventFired: function(a, b) {
var c = {
type: a.type,
pageX: a.pageX,
pageY: a.pageY
}, d = {
isNull: b.isNull,
isLink: b.isLink,
isImage: b.isImage,
x: b.x,
y: b.y,
bounds: {
left: b.bounds && b.bounds.left || 0,
top: b.bounds && b.bounds.top || 0,
right: b.bounds && b.bounds.right || 0,
bottom: b.bounds && b.bounds.bottom || 0
},
element: b.element,
title: b.title,
linkText: b.linkText,
linkUrl: b.linkUrl,
linkTitle: b.linkTitle,
altText: b.altText,
imageUrl: b.imageUrl,
editable: b.editable,
selected: b.selected
}, e = "do" + a.type.substr(0, 1).toUpperCase() + a.type.substr(1);
return this[e].apply(this, [ c, d ]);
},
showPopupMenu: function(a, b) {
this.doOpenSelect(a, b);
},
didFinishDocumentLoad: function() {
this.documentLoadFinished();
},
failedLoad: function(a, b, c, d) {},
setMainDocumentError: function(a, b, c, d) {
this.mainDocumentLoadFailed(a, b, c, d);
},
firstPaintComplete: function() {
this.firstPaintCompleted();
},
loadProgress: function(a) {
this.loadProgressChanged(a);
},
pageDimensions: function(a, b) {},
smartZoomCalculateResponseSimple: function(a, b, c, d, e, f, g) {},
titleURLChange: function(a, b, c, d) {
this.urlTitleChanged(b, a, c, d);
}
});

// palm/controls/WebView.js

enyo.kind({
name: "enyo.WebView",
kind: enyo.Control,
published: {
identifier: "",
url: "",
minFontSize: 16,
enableJavascript: !0,
blockPopups: !0,
acceptCookies: !0,
headerHeight: 0,
redirects: [],
networkInterface: "",
dnsServers: [],
ignoreMetaTags: !1,
cacheAdapter: !0
},
events: {
onMousehold: "",
onResized: "",
onPageTitleChanged: "",
onUrlRedirected: "",
onSingleTap: "",
onLoadStarted: "",
onLoadProgress: "",
onLoadStopped: "",
onLoadComplete: "",
onFileLoad: "",
onAlertDialog: "",
onConfirmDialog: "",
onPromptDialog: "",
onSSLConfirmDialog: "",
onUserPasswordDialog: "",
onNewPage: "",
onPrint: "",
onEditorFocusChanged: "",
onScrolledTo: "",
onError: "",
onDisconnected: ""
},
chrome: [ {
name: "view",
kind: enyo.BasicWebView,
onclick: "webviewClick",
onMousehold: "doMousehold",
onResized: "doResized",
onPageTitleChanged: "pageTitleChanged",
onUrlRedirected: "doUrlRedirected",
onSingleTap: "doSingleTap",
onLoadStarted: "doLoadStarted",
onLoadProgress: "doLoadProgress",
onLoadStopped: "doLoadStopped",
onLoadComplete: "doLoadComplete",
onFileLoad: "doFileLoad",
onAlertDialog: "alertDialog",
onConfirmDialog: "confirmDialog",
onPromptDialog: "promptDialog",
onSSLConfirmDialog: "sslConfirmDialog",
onUserPasswordDialog: "userPasswordDialog",
onOpenSelect: "showSelect",
onNewPage: "doNewPage",
onPrint: "doPrint",
onEditorFocusChanged: "doEditorFocusChanged",
onScrolledTo: "doScrolledTo",
onConnected: "connected",
onDisconnected: "disconnected",
onError: "doError"
}, {
name: "spinnerPopup",
kind: "Popup",
className: "enyo-webview-popup-spinner",
scrim: !0,
components: [ {
name: "spinner",
kind: "SpinnerLarge"
} ]
} ],
_freeSelectPopups: [],
_cachedSelectPopups: {},
create: function(a) {
this.chrome[0].cacheAdapter = a.cacheAdapter, this.inherited(arguments), this.identifierChanged(), this.minFontSizeChanged(), this.enableJavascriptChanged(), this.blockPopupsChanged(), this.acceptCookiesChanged(), this.headerHeightChanged(), this.addSystemRedirects(), this.redirectsChanged(), this.networkInterfaceChanged(), this.ignoreMetaTagsChanged(), this.urlChanged();
},
identifierChanged: function() {
this.$.view.setIdentifier(this.identifier);
},
urlChanged: function(a) {
this.$.view.setUrl(this.url);
},
minFontSizeChanged: function() {
this.$.view.setMinFontSize(this.minFontSize);
},
enableJavascriptChanged: function() {
this.$.view.setEnableJavascript(this.enableJavascript);
},
blockPopupsChanged: function() {
this.$.view.setBlockPopups(this.blockPopups);
},
acceptCookiesChanged: function() {
this.$.view.setAcceptCookies(this.acceptCookies);
},
headerHeightChanged: function() {
this.$.view.setHeaderHeight(this.headerHeight);
},
redirectsChanged: function(a) {
this.$.view.setRedirects(this.redirects);
},
networkInterfaceChanged: function() {
this.$.view.setNetworkInterface(this.networkInterface);
},
dnsServersChanged: function() {
this.$.view.setDnsServers(this.dnsServers);
},
ignoreMetaTagsChanged: function() {
this.$.view.setIgnoreMetaTags(this.ignoreMetaTags);
},
showSelect: function(a, b, c) {
this._cachedSelectPopups[b] ? (this._cachedSelectPopups[b]._response = -1, this.openSelect(this._cachedSelectPopups[b])) : (this.showSpinner(), enyo.asyncMethod(this, "createSelectPopup", b, c));
},
openSelect: function(a) {
var b = this._selectRect;
if (b) {
var c = a.calcSize(), d = this.getOffset(), e = Math.max(0, b.right - (b.right - b.left) / 2 - c.width / 2), f = Math.max(0, b.bottom - (b.bottom - b.top) / 2 - c.height / 2);
a.openAt({
left: e + d.left,
top: f + d.top
});
} else a.openAtCenter();
},
createSelectPopup: function(a, b) {
var c = this._freeSelectPopups.pop();
c ? (c._webviewId = a, c._response = -1) : c = this.createComponent({
kind: "PopupList",
name: "select-" + a,
_webviewId: a,
_response: -1,
onSelect: "selectPopupSelect",
onClose: "selectPopupClose"
});
var d = [], e = enyo.json.parse(b);
for (var f = 0, g; g = e.items[f]; f++) d.push({
caption: g.text,
disabled: !g.isEnabled
});
c.setItems(d), c.render(), this._cachedSelectPopups[a] = c, this.hideSpinner(), this.openSelect(c);
},
selectPopupSelect: function(a, b, c) {
a._response = b;
},
selectPopupClose: function(a) {
enyo.asyncMethod(this, "selectPopupReply", a);
},
selectPopupReply: function(a) {
this.callBrowserAdapter("selectPopupMenuItem", [ a._webviewId, a._response ]);
},
connected: function() {
this.hideSpinner();
},
disconnected: function() {
var a = this._requestDisconnect;
this._requestDisconnect ? this._requestDisconnect = !1 : (this.showSpinner(), setTimeout(enyo.hitch(this, "reinitialize"), 5e3)), this.doDisconnected(a);
},
reinitialize: function() {
this.$.view.connect();
},
showSpinner: function() {
this.$.spinnerPopup.isOpen || (this.$.spinnerPopup.validateComponents(), this.$.spinner.show(), this.$.spinnerPopup.openAtCenter());
},
hideSpinner: function() {
this.$.spinnerPopup.validateComponents(), this.$.spinnerPopup.close(), this.$.spinner.hide();
},
pageTitleChanged: function(a, b, c, d, e) {
for (var f in this._cachedSelectPopups) this._freeSelectPopups.push(this._cachedSelectPopups[f]);
this._cachedSelectPopups = {}, this.doPageTitleChanged(b, c, d, e);
},
alertDialog: function() {
this.handleDialog("AlertDialog", arguments);
},
confirmDialog: function() {
this.handleDialog("ConfirmDialog", arguments);
},
promptDialog: function() {
this.handleDialog("PromptDialog", arguments);
},
sslConfirmDialog: function() {
this.handleDialog("SSLConfirmDialog", arguments);
},
userPasswordDialog: function() {
this.handleDialog("UserPasswordDialog", arguments);
},
handleDialog: function(a, b) {
var c = this["on" + a];
if (this.owner && this.owner[c]) {
var d = Array.prototype.slice.call(b, 1);
this["do" + a].apply(this, d);
} else this.cancelDialog();
},
activate: function() {
this.$.view.callBrowserAdapter("pageFocused", [ !0 ]);
},
deactivate: function() {
this.$.view.callBrowserAdapter("pageFocused", [ !1 ]);
},
deferSetUrl: function(a) {
this.setUrl(a);
},
resize: function() {},
resizeHandler: function() {
this.$.view.resize();
},
disconnect: function() {
this.$.view.callBrowserAdapter("disconnectBrowserServer"), this._requestDisconnect = !0;
},
clearCache: function() {
this.$.view.callBrowserAdapter("clearCache");
},
clearCookies: function() {
this.$.view.callBrowserAdapter("clearCookies");
},
clearHistory: function() {
this.$.view.clearHistory();
},
deleteImage: function(a) {
this.$.view.callBrowserAdapter("deleteImage", [ a ]);
},
generateIconFromFile: function(a, b, c, d, e, f) {
this.$.view.callBrowserAdapter("generateIconFromFile", [ a, b, c, d, e, f ]);
},
goBack: function() {
this.$.view.callBrowserAdapter("goBack");
},
goForward: function() {
this.$.view.callBrowserAdapter("goForward");
},
reloadPage: function() {
this.$.view.callBrowserAdapter("reloadPage");
},
resizeImage: function(a, b, c, d) {
this.$.view.callBrowserAdapter("resizeImage", [ a, b, c, d ]);
},
saveViewToFile: function(a, b, c, d, e) {
this.$.view.callBrowserAdapter("saveViewToFile", [ a, b, c, d, e ]);
},
stopLoad: function() {
this.$.view.callBrowserAdapter("stopLoad");
},
acceptDialog: function() {
var a = [].slice.call(arguments);
a.unshift("1"), this.$.view.callBrowserAdapter("sendDialogResponse", a);
},
cancelDialog: function() {
this.$.view.callBrowserAdapter("sendDialogResponse", [ "0" ]);
},
sendDialogResponse: function(a) {
this.$.view.callBrowserAdapter("sendDialogResponse", [ a ]);
},
inspectUrlAtPoint: function(a, b, c) {
this.$.view.callBrowserAdapter("inspectUrlAtPoint", [ a, b, c ]);
},
insertStringAtCursor: function(a) {
this.$.view.callBrowserAdapter("insertStringAtCursor", [ a ]);
},
saveImageAtPoint: function(a, b, c, d) {
this.$.view.callBrowserAdapter("saveImageAtPoint", [ a, b, c, d ]);
},
getImageInfoAtPoint: function(a, b, c) {
this.$.view.callBrowserAdapter("getImageInfoAtPoint", [ a, b, c ]);
},
setHTML: function(a, b) {
this.$.view.callBrowserAdapter("setHTML", [ a, b ]);
},
printFrame: function(a, b, c, d, e, f, g) {
this.$.view.callBrowserAdapter("printFrame", [ a, b, c, d, e, f, g ]);
},
findInPage: function(a) {
this.$.view.callBrowserAdapter("findInPage", [ a ]);
},
getHistoryState: function(a) {
this.$.view.getHistoryState(a);
},
redirectUrl: function(a, b, c) {
this.$.view.callBrowserAdapter("addUrlRedirect", [ a, c, b, 0 ]);
},
addSystemRedirects: function() {
enyo.xhr.request({
url: "/usr/palm/command-resource-handlers.json",
method: "GET",
callback: enyo.hitch(this, "gotSystemRedirects")
});
},
gotSystemRedirects: function(a, b) {
var c = b && enyo.json.parse(b.responseText), d = [];
for (var e = 0, f; c && c.redirects && (f = c.redirects[e]); e++) f.appId != enyo.fetchAppId() && d.push({
regex: f.url,
enable: !0,
cookie: f.appId,
type: 0
});
for (e = 0, f; c && c.commands && (f = c.commands[e]); e++) f.appId != enyo.fetchAppId() && f.appId != "com.palm.app.browser" && d.push({
regex: f.url,
enable: !0,
cookie: f.appId,
type: 1
});
this.$.view.setSystemRedirects(d);
},
callBrowserAdapter: function(a, b) {
this.$.view.callBrowserAdapter(a, b);
},
webviewClick: function(a, b, c) {
c && (c.element == "SELECT" ? this._selectRect = c.bounds : this._selectRect = null, this.doClick(b, c));
}
}), window.PalmSystem || (enyo.WebView = enyo.Iframe);

// palm/controls/image/sizeable.js

enyo.sizeableMixin = {
zoom: 1,
getClientRect: function() {
var a = this.hasNode();
if (a) return a.getBoundingClientRect();
},
getZoomRect: function() {
var a = this.getClientRect();
return {
left: 0,
top: 0,
width: a.width,
height: a.height
};
},
centeredZoomStart: function(a) {
var b = this.getClientRect(), c = this.getZoomRect(), d = this.fetchScrollPosition();
this._zoomStart = {
scale: a.scale,
zoom: this.zoom,
centerX: a.centerX - (b.left + c.left),
centerY: a.centerY - (b.top + c.top),
scrollX: d.l,
scrollY: d.t,
offsetLeft: b.left + c.left,
offsetTop: b.top + c.top,
zoomOffsetLeft: c.left,
zoomOffsetTop: c.top,
zoomWidth: c.width,
zoomHeight: c.height,
clientWidth: b.width,
clientHeight: b.height
};
},
centeredZoomChange: function(a) {
var b = this._zoomStart;
a.scale = a.scale || b.scale;
var c = a.centerX - b.offsetLeft || b.centerX, d = a.centerY - b.offsetTop || b.centerY, e = this.calcScale(a.scale, b.zoom), f = e.scale, g = this.calcScaledOffset(f, b.centerX, b.clientWidth, b.zoomWidth, b.zoomOffsetLeft);
g += f * b.scrollX, g += f * (b.centerX - c);
var h = this.calcScaledOffset(f, b.centerY, b.clientHeight, b.zoomHeight, b.zoomOffsetTop);
return h += f * b.scrollY, h += f * (b.centerY - d), {
zoom: e.zoom,
x: g,
y: h
};
},
calcScale: function(a, b) {
var c = Math.round(a * 100) / 100, d = b * c;
return d > this.getMaxZoom() && (c = this.getMaxZoom() / b), d < this.getMinZoom() && (c = this.getMinZoom() / b), {
scale: c,
zoom: d
};
},
calcScaledOffset: function(a, b, c, d, e) {
return c - d < 0 || (a - 1) * d / 2 > e ? d * a > c ? (a - 1) * b - e : (a - 1) * b + (c - d * a) / 2 : (a - 1) * (b - d / 2);
},
calcScaledCenter: function(a, b, c, d, e, f, g) {
return a -= b * c, d - e < 0 || (b - 1) * e / 2 > g ? e * b > d ? (a + g) / (b - 1) + (f + g) : (a - (d - e * b) / 2) / (b - 1) + (f + g) : a / (b - 1) + e / 2 + (f + g);
},
calcZoomCenter: function(a, b, c) {
var d = this.getClientRect(), e = this.getZoomRect(), f = this.fetchScrollPosition(), g = this.calcScale(a, this.zoom), h = g.scale, i = this.calcScaledCenter(b, h, f.l, d.width, e.width, d.left, e.left), j = this.calcScaledCenter(c, h, f.t, d.height, e.height, d.top, e.top);
return {
x: i,
y: j
};
},
resetZoom: function() {
this.setZoom(this.getMinZoom());
},
findScroller: function() {
if (this._scroller) return this._scroller;
var a = this.hasNode(), b;
while (a) {
b = enyo.$[a.id];
if (b && b instanceof enyo.BasicScroller) return this._scroller = b;
a = a.parentNode;
}
},
fetchScrollPosition: function() {
var a = {
t: 0,
l: 0
}, b = this.findScroller();
return b && (a.l = b.getScrollLeft(), a.t = b.getScrollTop()), a;
},
setScrollPosition: function(a, b) {
var c = this.findScroller();
c && (c.setScrollTop(b), c.setScrollLeft(a));
},
setScrollPositionDirect: function(a, b) {
var c = this.findScroller();
c && c.setScrollPositionDirect(a, b);
}
};

// palm/controls/image/SizeableImage.js

enyo.fetchControlSize = function(a) {
var b = a.hasNode(), c = b && b.parentNode, d;
while (c) {
if (c.clientWidth && c.clientHeight) {
d = {
w: c.clientWidth,
h: c.clientHeight
};
break;
}
c = c.parentNode;
}
return d = d || {
w: window.innerWidth,
h: window.innerHeight
}, d;
}, enyo.kind({
name: "enyo.SizeableImage",
kind: enyo.VFlexBox,
align: "center",
pack: "center",
mixins: [ enyo.sizeableMixin ],
published: {
src: "",
zoom: 1,
autoSize: !0,
maxZoomRatio: 2
},
maxZoom: 2,
disableZoom: !1,
events: {
onImageLoaded: ""
},
chrome: [ {
name: "animator",
kind: "Animator",
onAnimate: "stepAnimation",
onEnd: "endAnimation"
}, {
name: "image",
kind: "Image"
} ],
create: function() {
this.bufferImage = new Image, this.bufferImage.onload = enyo.hitch(this, "imageLoaded"), this.bufferImage.onerror = enyo.hitch(this, "imageError"), this.inherited(arguments), this.srcChanged();
},
rendered: function() {
this.inherited(arguments), this.loadPendingRender && (this.imageLoaded(), this.loadPendingRender = null);
},
srcChanged: function() {
this.src && this.bufferImage.src == this.src ? this.imageLoaded() : this.src && (this.bufferImage.src || this.$.image.setSrc("$base-themes-default-theme/images/blank.gif"), this.bufferImage.src = this.src);
},
imageLoaded: function(a) {
this.hasNode() ? this.destroyed || (this.$.image.setSrc(this.bufferImage.src), this.adjustSize(), this.doImageLoaded()) : this.loadPendingRender = !0;
},
imageError: function(a) {
this.log(a);
},
maxZoomRatioChanged: function() {
this.maxZoom = this.minZoom * this.maxZoomRatio;
},
getMaxZoom: function() {
return this.maxZoom;
},
getMinZoom: function() {
return this.minZoom;
},
adjustSize: function() {
var a = this._imageWidth = this.bufferImage.width, b = this._imageHeight = this.bufferImage.height, c = this._boxSize = enyo.fetchControlSize(this);
if (this.autoSize) {
var d = a / b, e = this.node;
a = c.w, b = c.h, b * d > a ? b = a / d : a = b * d;
}
this.minZoom = a / this._imageWidth, this.maxZoomRatioChanged(), this.setZoom(this.minZoom);
},
zoomChanged: function(a) {
this.zoom = Math.max(this.getMinZoom(), Math.min(this.zoom, this.maxZoom));
if (this.zoom == a) return;
if (!this._imageWidth || !this._imageHeight) return;
var b = this.zoom * this._imageWidth, c = this.zoom * this._imageHeight;
b && c && this.sizeImage(b, c);
},
sizeImage: function(a, b) {
this.$.image.applyStyle("width", a + "px"), this.$.image.applyStyle("height", b + "px");
},
isZoomIn: function() {
return Math.round((this.zoom - this.minZoom) * 100) / 100 != 0;
},
getZoomRect: function() {
var a = this.$.image.hasNode(), b = this.hasNode();
if (a && b) {
var c = enyo.dom.calcNodeOffset(a, b), d = a.getBoundingClientRect();
return {
left: c.left > 0 ? c.left : 0,
top: c.top > 0 ? c.top : 0,
width: d.width,
height: d.height
};
}
},
updateZoomPosition: function(a) {
this.setZoom(a.zoom), this.setScrollPositionDirect(a.x, a.y);
},
gesturestartHandler: function(a, b) {
if (this.disableZoom) return;
this.panning = !0;
var c = this.findScroller();
c && (c.stop(), c._preventDrag = !0, c.dragstartHandler(a, b)), this.centeredZoomStart(b);
},
gesturechangeHandler: function(a, b) {
if (this.disableZoom) return;
var c = this.centeredZoomChange(b);
this.updateZoomPosition(c);
},
gestureendHandler: function(a, b) {
if (this.disableZoom) return;
this.panning = !1;
var c = this.findScroller();
c && (c._preventDrag = !1, b.preventClick = function() {
this._preventClick = !0;
}, c.dragfinishHandler(a, b));
var d = this.fetchScrollPosition();
this.setScrollPosition(d.l, d.t);
},
clickHandler: function(a, b) {
if (!this._clickMode) return this._clickMode = -1, this._clickJob = setTimeout(enyo.hitch(this, function() {
this._clickMode = 1, enyo.dispatch(b);
}), 300), !0;
var c = this._clickMode != 1;
return this._clickMode = 0, c;
},
dblclickHandler: function(a, b) {
if (this._clickJob && this._clickMode != -1) {
this._clickMode = 0, clearTimeout(this._clickJob), this._clickJob = null, this.smartZoom(b);
return;
}
return !0;
},
calcCenterForSmartZoom: function(a) {
if (this.toZoom == this.minZoom) return this.calcZoomCenter(1 / this.maxZoomRatio, 0, 0);
var b = this.getClientRect(), c = {
x: a.clientX,
y: a.clientY
}, d = this.calcZoomCenter(this.maxZoomRatio, 0, 0), e = this.calcZoomCenter(this.maxZoomRatio, this.maxZoom * this._imageWidth - b.width, this.maxZoom * this._imageHeight - b.height), f = c.x < d.x || d.x > e.x ? d.x : c.x > e.x ? e.x : c.x, g = c.y < d.y || d.y > e.y ? d.y : c.y > e.y ? e.y : c.y;
return {
x: f,
y: g
};
},
smartZoom: function(a, b) {
if (this.disableZoom) return;
this.smartZooming = !0, this.fromZoom = this.zoom, this.toZoom = Math.abs(this.zoom - this.minZoom) > .1 && !b ? this.minZoom : this.maxZoom;
var c = this.calcCenterForSmartZoom(a);
this.centeredZoomStart({
scale: 1,
centerX: c.x,
centerY: c.y
}), this.$.animator.play(1, this.toZoom / this.fromZoom);
},
stepAnimation: function(a, b) {
var c = this.centeredZoomChange({
scale: b
});
this.updateZoomPosition(c);
},
endAnimation: function() {
this.smartZooming = !1;
var a = this.findScroller();
a && a.start();
}
}), enyo.kind({
name: "enyo.SizeableCanvas",
kind: enyo.SizeableImage,
chrome: [ {
name: "animator",
kind: "Animator",
onAnimate: "stepAnimation",
onEnd: "endAnimation"
}, {
name: "image",
nodeTag: "canvas"
} ],
create: function() {
this.inherited(arguments), this.$.image.setSrc = enyo.nop;
},
fetchContext: function() {
var a = this.$.image.hasNode();
return a && a.getContext("2d");
},
clearImage: function() {
var a = this.fetchContext();
a && this._zoomedWidth && this._zoomedHeight && a.clearRect(0, 0, this._zoomedWidth, this._zoomedHeight);
},
sizeImage: function(a, b) {
this.clearImage(), this._zoomedWidth = a, this._zoomedHeight = b;
var c = this.fetchContext();
c && (this.$.image.setAttribute("width", a), this.$.image.setAttribute("height", b), c.drawImage(this.bufferImage, 0, 0, a, b));
}
});

// palm/controls/image/ScrollingImage.js

enyo.kind({
name: "enyo.ScrollingImage",
kind: enyo.SizeableImage,
autoSize: !1,
className: "enyo-scrolling-image",
chrome: [ {
name: "animator",
kind: "Animator",
onAnimate: "stepAnimation",
onEnd: "endAnimation"
}, {
name: "scroller",
kind: "BasicScroller",
className: "enyo-fit",
components: [ {
name: "image",
kind: "Image"
} ]
} ],
create: function() {
this.inherited(arguments), this._scroller = this.$.scroller;
}
});

// palm/controls/image/CroppableImage.js

enyo.kind({
name: "enyo.CroppableImage",
kind: "enyo.ScrollingImage",
events: {
onCrop: ""
},
getCropParams: function() {
var a = this.getZoom(), b = this._imageHeight, c = this._imageWidth, d = this._scroller.getBounds(), e = this._scroller.getScrollTop(), f = this._scroller.getScrollLeft(), g = (f + d.width / 2) / (c * a), h = (e + d.height / 2) / (b * a), i = d.height / a, j = d.width / a, k = {
scale: a,
suggestedXtop: Math.max(0, Math.round(c * g - j / 2)),
suggestedYtop: Math.max(0, Math.round(b * h - i / 2)),
suggestedScale: a * 100,
suggestedXsize: Math.round(j),
suggestedYsize: Math.round(i),
sourceWidth: c,
sourceHeight: b,
sourceImage: enyo.makeAbsoluteUrl(window, this.src),
focusX: g,
focusY: h
};
this.doCrop(k);
},
autoSize: !0,
className: "enyo-croppable-image"
});

// palm/controls/image/RotatingImage.js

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

// palm/controls/Spinner.js

enyo.kind({
name: "enyo.Spinner",
kind: "enyo.RotatingImage",
className: "enyo-spinner enyo-rotating-image",
showing: !1
}), enyo.kind({
name: "enyo.SpinnerLarge",
kind: "enyo.Spinner",
className: "enyo-spinner-large enyo-rotating-image"
});

// palm/controls/BasicCarousel.js

enyo.kind({
name: "enyo.BasicCarousel",
kind: enyo.SnapScroller,
published: {
views: [],
dragSnapThreshold: .01
},
chrome: [ {
name: "client",
kind: "Control"
} ],
create: function(a) {
var b = [];
a && (b = a.components, delete a.components), b = b || this.kindComponents || [], this.inherited(arguments), this.$.scroll.kFrictionDamping = .75, this.$.scroll.kSpringDamping = .8, this.$.scroll.kFrictionEpsilon = .1, this.views = this.views.length ? this.views : b, this.viewsChanged();
},
rendered: function() {
this.inherited(arguments), this.resize(), this.dragSnapThresholdChanged();
},
layoutKindChanged: function() {
this.inherited(arguments), this.setVertical(!this.scrollH), this.setHorizontal(this.scrollH);
},
dragSnapThresholdChanged: function() {
this.dragSnapWidth = (this.scrollH ? this._controlSize.width : this._controlSize.height) * this.dragSnapThreshold;
},
dragstartHandler: function() {
return this.snapping || this.dragging ? (this._preventClick = !0, this.preventDragPropagation) : this.inherited(arguments);
},
dragfinishHandler: function(a, b) {
this._preventClick && (this._preventClick = !1, b.preventClick()), this.inherited(arguments);
},
flickHandler: function(a, b) {
return this.snapping ? this.preventDragPropagation : this.inherited(arguments);
},
viewsChanged: function() {
this.destroyControls(), this.createViews(this.views), this.generated && this.render();
},
createViews: function(a) {
for (var b = 0, c; c = a[b]; b++) this.createView(this, c);
},
createView: function(a, b, c) {
var d = enyo.mixin(this.constructViewInfo(b), c), e = a.createComponent(d);
return enyo.call(e, "setOuterScroller", [ this ]), e;
},
constructViewInfo: function(a) {
return enyo.isString(a) ? {
src: a
} : a;
},
addViews: function(a) {
this.views = this.views.concat(a), this.createViews(a), this.contentChanged();
},
resizeHandler: function() {
this.resize(), this.broadcastToControls("resize");
},
resize: function() {
this.sizeControls("100%", "100%"), this.measureControlSize(), this._controlSize[this.scrollH ? "width" : "height"] = this._controlSize[this.scrollH ? "width" : "height"] - 2 * this.revealAmount, this.sizeControls(this._controlSize.width + "px", this._controlSize.height + "px", !0), this.snapping || this.setIndex(this.index);
},
measureControlSize: function() {
this._controlSize = this.getBounds();
if (!this._controlSize.width || !this._controlSize.height) {
var a = enyo.fetchControlSize(this);
this._controlSize = {
width: a.w,
height: a.h
};
}
},
sizeControls: function(a, b, c) {
for (var d = 0, e = this.getControls(), f; f = e[d]; d++) a && f.applyStyle("width", a), b && f.applyStyle("height", b), c && this.resetView(d);
},
calcPos: function(a) {
if (!this.getControls()[a]) return;
var b = 0, c = this._controlSize[this.scrollH ? "width" : "height"];
for (var d = 0, e = this.getControls(), f; d < a && (f = e[d]); d++) f.showing && (b += c);
return b;
},
snapFinish: function() {
this.resetView(this.oldIndex), this.inherited(arguments);
},
snapTo: function(a) {
this.inherited(arguments), this.index != this.oldIndex && this.resetView(this.index);
},
findView: function(a) {
return a;
},
applyToView: function(a, b, c) {
var d = a[b] ? a : this.findView(a);
enyo.call(d, b, c);
},
resetView: function(a) {
var b = this.getControls()[a];
b && this.applyToView(b, "reset", []);
}
});

// palm/controls/Carousel.js

enyo.kind({
	name: "enyo.CarouselInternal",
	kind: enyo.BasicCarousel,
	components: [
		{name: "left", kind: "Control"},
		{name: "center", kind: "Control"},
		{name: "right", kind: "Control"}
	],
	centerIndex: 1,
	/**
	 Fetches the view corresponding to the view position "center", "left" or "right".
	 "center" would always refer to the view currently displayed.  "left" and "right" would be the left/right of currently displayed.
	 Use this function to update the view already being shown.
	 @param {String} position of the view to be fetched.  Possible values are "center", "left" or "right".
	 */
	fetchView: function(inViewPos) {
		var vm = {left: 0, center: 1, right: 2};
		var i = vm[inViewPos];
		i = this.index === 0 ? i-1 : (this.index == 2 ? i+1 : i);
		var c = this.getControls()[i];
		return c&&c.showing?this.findView(c):null;
	},
	/**
	 Returns the currently displayed view.
	 */
	fetchCurrentView: function() {
		return this.fetchView("center");
	},
	//* @protected
	newView: function(inViewHolder, inInfo, inRender) {
		inViewHolder.setShowing(inInfo ? true : false);
		if (inInfo) {
			inViewHolder.destroyControls();
			this.createView(inViewHolder, inInfo, {
				kind: inInfo.kind || this.defaultKind, owner: this.owner, width: "100%", height: "100%", accelerated: this.accelerated
			});
			inRender && inViewHolder.render();
		}
	},
	moveView: function(inViewHolder, inView) {
		if(!inViewHolder||!inView)return;
		if (!inViewHolder.showing) {
			inViewHolder.show();
		}
		inView.setContainer(inViewHolder);
		inView.setParent(inViewHolder);
	},
	findView: function(inControl) {
		var c = inControl.getControls();
		if (c.length) {
			return c[0];
		}
	},
	scrollStop: function() {
		this.inherited(arguments);
		if (!this._controlSize) {
			return;
		}
		var s = this.scrollH ? this._controlSize.width : this._controlSize.height;
		if (this.startPos!=null && (this.pos >= this.startPos + s || this.pos <= this.startPos - s) && this.index == 1 && this.oldIndex == this.index) {
			// scroll pass the next view so need to trigger snapFinish manually
			this.index = this.index + (this.startPos < this.pos ? 1 : -1);
			this.snapFinish();
		}
	},
	snapFinish: function() {
		this.adjustViews();
		this.inherited(arguments);
	},
	previous: function() {
		if (this.index !== 1 || this.$.left.showing) {
			this.inherited(arguments);
		}
	},
	next: function() {
		if (this.index !== 1 || this.$.right.showing) {
			this.inherited(arguments);
		}
	}
});

/**
A control that provides the ability to slide back and forth between different views without having to load all the views initially.

A single carousel could contain thousands of views/images.  Loading all of them into memory at once would not be feasible.
Carousel solves this problem by only holding onto the center view (C), the previous view (P), and the next view (N).
Additional views are loaded as the user flips through the items in the Carousel.

	| 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
	              P   C   N

To initialize a carousel:

	{kind: "Carousel", flex: 1, onGetLeft: "getLeft", onGetRight: "getRight"}

Use <code>setCenterView</code> to set the center view, and the <code>onGetLeft</code> and <code>onGetRight</code> events to build a scrolling list of views.

	create: function() {
		this.inherited(arguments);
		this.$.carousel.setCenterView(this.getView(this.index));
	},
	getView: function(inIndex) {
		return {kind: "HFlexBox", align: "center", pack: "center", content: inIndex};
	},
	getLeft: function(inSender, inSnap) {
		inSnap && this.index--;
		return this.getView(this.index-1);
	},
	getRight: function(inSender, inSnap) {
		inSnap && this.index++;
		return this.getView(this.index+1);
	}
*/
enyo.kind({
	name: "enyo.Carousel",
	kind: enyo.CarouselInternal,
	events: {
		/**
		 Gets the left view and also indicates if it is fired after a left transition.
		 */
		onGetLeft: "",
		/**
		 Gets the right view and also indicates if it is fired after a right transition.
		 */
		onGetRight: ""
	},
	/**
	 Sets the view to be used as the center view.
	 This function will create the center view and fires events onGetLeft and onGetRight to get the view infos
	 for creating left and right views.
	 @param {Object} inInfo A config block describing the view control.
	 */
	setCenterView: function(inInfo) {
		this.newView(this.$.left, this.doGetLeft(false));
		this.newView(this.$.center, inInfo);
		this.newView(this.$.right, this.doGetRight(false));
		this.index = this.centerIndex;
		if (this.hasNode()) {
			this.render();
		}
	},
	//* @protected
	adjustViews: function() {
		var goRight = this.index > this.oldIndex, src;
		if (this.index != this.centerIndex || !this._info) {
			this._info = this["doGet" + (goRight ? "Right" : "Left")](true);
		}
		if (this.index != this.centerIndex) {
			if (this._info) {
				var vh1 = goRight ? this.$.right : this.$.left;
				var vh2 = goRight ? this.$.left : this.$.right;
				var v = this.findView(this.$.center);
				this.moveView(this.$.center, this.findView(vh1));
				this.newView(vh1, this._info, true);
				vh2.destroyControls();
				this.moveView(vh2, v);
				this.setIndex(this.centerIndex);
			}
		}
	}
});

// palm/controls/VirtualCarousel.js

enyo.kind({
name: "enyo.VirtualCarousel",
kind: enyo.CarouselInternal,
events: {
onSetupView: ""
},
viewControl: {
kind: enyo.Control
},
viewIndex: 0,
renderViews: function(a, b) {
this.viewIndex = a || 0, this.index = this.centerIndex, this.createViewsFromViewControl(b), this.updateView(this.$.left, this.viewIndex - 1, !0), this.updateView(this.$.center, this.viewIndex, !0), this.updateView(this.$.right, this.viewIndex + 1, !0);
},
createViewsFromViewControl: function(a) {
if (!this._viewsCreated || a) this.newView(this.$.left, this.viewControl), this.newView(this.$.center, this.viewControl), this.newView(this.$.right, this.viewControl), this.hasNode() && this.render(), this._viewsCreated = !0;
},
updateView: function(a, b, c) {
var d = this.doSetupView(this.findView(a), b);
return c && a.setShowing(d ? !0 : !1), d;
},
adjustViews: function() {
var a = this.index > this.oldIndex, b = a ? this.$.right : this.$.left, c = a ? this.$.left : this.$.right;
a ? ++this.viewIndex : --this.viewIndex;
if (this.index != this.centerIndex && this.updateView(c, a ? this.viewIndex + 1 : this.viewIndex - 1)) {
var d = this.findView(this.$.center);
this.moveView(this.$.center, this.findView(b)), this.moveView(b, this.findView(c)), this.moveView(c, d), this.setIndex(this.centerIndex);
}
}
});

// palm/controls/image/ViewImage.js

enyo.kind({
name: "enyo.ViewImageScroller",
kind: enyo.BasicScroller,
published: {
overscrollH: !0,
overscrollV: !0
},
preventDragPropagation: !1,
overscrollWidth: 0,
chrome: [ {
name: "client",
align: "center"
} ],
adjustKFrictionDamping: function(a) {
this.$.scroll.kFrictionDamping = a;
},
scroll: function(a) {
var b = this.overscrollWidth, c = this.getBoundaries(), d = c.left - 1 - b, e = c.right + 1 + b, f = c.top - 1 - b, g = c.bottom + 1 + b, h = -a.x, i = -a.y;
this.overscrollH || h >= d && h <= e ? this.scrollLeft = h : this.scrollLeft = h < 0 ? d : e, this.overscrollV || i >= f && i <= g ? this.scrollTop = i : this.scrollTop = i < 0 ? f : g, this.effectScroll(), this.doScroll();
},
shouldDrag: function(a) {
return !0;
},
dragHandler: function(a, b) {
this._preventDrag || this.inherited(arguments);
}
}), enyo.kind({
name: "enyo.ViewImage",
kind: enyo.ScrollingImage,
autoSize: !0,
published: {
accelerated: !0
},
events: {
onImageLoaded: "imageLoaded"
},
className: "enyo-viewimage",
chrome: [ {
name: "animator",
kind: "Animator",
onAnimate: "stepAnimation",
onEnd: "endAnimation"
}, {
name: "scroller",
kind: "ViewImageScroller",
layoutKind: "HFlexLayout",
className: "enyo-fit",
autoVertical: !0,
components: [ {
name: "image",
kind: "Image",
className: "enyo-viewimage-image"
} ]
} ],
overscrollWidth: 100,
zoomInDragSnapThreshold: .2,
kFrictionDamping: .9,
create: function() {
this.inherited(arguments), this.acceleratedChanged(), this.$.scroller.overscrollWidth = this.overscrollWidth, this.$.scroller.adjustKFrictionDamping(this.kFrictionDamping);
},
acceleratedChanged: function() {
this.$.scroller.setAccelerated(this.accelerated);
},
dragHandler: function(a, b) {
var c = this.$.scroller, d = this.outerScroller, e = d.scrollH ? c.getScrollLeft() : c.getScrollTop(), f = c.getBoundaries(), g = d.scrollH ? c.horizontal : c.vertical, h = d.scrollH ? f.left : f.top, i = d.scrollH ? f.right : f.bottom;
if (this.panning || g && e + this.overscrollWidth >= h && e - this.overscrollWidth <= i) return b.preventClick = function() {
this._preventClick = !0;
}, d.dragfinishHandler(a, b), !0;
d.dragging || d.dragstartHandler(a, b);
},
flickHandler: function() {
return this.isZoomIn();
},
zoomChanged: function() {
this.inherited(arguments), this.outerScroller && this.outerScroller.setDragSnapThreshold(this.isZoomIn() ? this.zoomInDragSnapThreshold : .01);
},
setOuterScroller: function(a) {
this.outerScroller = a, this.$.scroller.setOverscrollH(!a.scrollH), this.$.scroller.setOverscrollV(a.scrollH);
},
reset: function() {
this.adjustSize();
var a = this.$.scroller;
a.setScrollPositionDirect(0, 0);
}
});

// palm/controls/image/ImageView.js

enyo.kind({
name: "enyo.ImageView",
kind: enyo.Carousel,
published: {
images: [],
centerSrc: ""
},
defaultKind: "ViewImage",
create: function() {
this.inherited(arguments), this.centerSrcChanged(), this.images && this.images.length && this.imagesChanged();
},
centerSrcChanged: function() {
this.centerSrc && this.setCenterView(this.centerSrc);
},
imagesChanged: function() {
this.setViews(this.images);
},
getImages: function() {
return this.views;
},
addImages: function(a) {
this.addViews(a);
}
}), enyo.BasicImageView = enyo.ImageView;

// palm/controls/Divider.js

enyo.kind({
name: "enyo.Divider",
kind: enyo.HFlexBox,
align: "center",
published: {
icon: "",
iconBorderCollapse: !0,
caption: "Divider"
},
chrome: [ {
name: "rightCap",
className: "enyo-divider-right-cap"
}, {
name: "icon",
className: "enyo-divider-icon",
nodeTag: "img"
}, {
name: "caption",
className: "enyo-divider-caption"
}, {
className: "enyo-divider-left-cap"
}, {
name: "client",
kind: enyo.HFlexBox,
align: "center",
className: "enyo-divider-client"
} ],
create: function() {
this.inherited(arguments), this.$.caption.allowHtml = this.allowHtml, this.iconChanged(), this.captionChanged();
},
iconChanged: function() {
this.$.icon.setAttribute("src", this.icon), this.icon ? (this.$.icon.show(), this.iconBorderCollapse ? (this.$.rightCap.hide(), this.$.icon.setClassName("enyo-divider-icon")) : this.$.icon.setClassName("enyo-divider-icon-collapse")) : (this.$.icon.hide(), this.$.rightCap.show());
},
captionChanged: function() {
this.$.caption.setContent(this.caption);
}
});

// palm/controls/AlphaDivider.js

enyo.kind({
name: "enyo.AlphaDivider",
kind: enyo.Control,
className: "enyo-divider-alpha",
published: {
caption: ""
},
components: [ {
name: "caption",
className: "enyo-divider-alpha-caption"
} ],
create: function() {
this.inherited(arguments), this.captionChanged();
},
captionChanged: function() {
this.$.caption.setContent(this.caption);
}
});

// palm/controls/Header.js

enyo.kind({
name: "enyo.Header",
kind: enyo.Control,
layoutKind: "HFlexLayout",
className: "enyo-header",
chrome: [ {
name: "client",
flex: 1,
align: "center",
className: "enyo-header-inner"
} ],
create: function() {
this.inherited(arguments), this.layout = new enyo.HFlexLayout, this.contentChanged();
},
layoutKindChanged: function() {
this.align && (this.$.client.align = this.align), this.pack && (this.$.client.pack = this.pack), this.$.client.setLayoutKind(this.layoutKind);
},
contentChanged: function() {
this.$.client.setContent(this.content);
}
});

// palm/controls/PageHeader.js

enyo.kind({
name: "enyo.PageHeader",
kind: enyo.Header
});

// palm/controls/Toolbar.js

/**
A container for items presented at the bottom of the screen. By default, the
items are instances of <a href="#enyo.ToolButton">ToolButton</a>.

Example toolbar with three buttons equally spaced apart:

	{kind: "Toolbar", components: [
		{caption: "foo"},
		{kind: "Spacer"},
		{caption: "bar"},
		{kind: "Spacer"},
		{caption: "baz"}
	]}

Other controls to put in a Toolbar are <a href="#enyo.RadioToolButtonGroup">RadioToolButtonGroup</a> and <a href="#enyo.ToolButtonGroup">ToolButtonGroup</a>.
*/
enyo.kind({
	name: "enyo.Toolbar",
	kind: enyo.HFlexBox,
	published: {
		//* Fade the toolbar into view when the virtual keyboard is hidden or raised
		fadeOnKeyboard: false
	},
	chrome: [
		{kind: "enyo.ApplicationEvents", onKeyboardShown: "fadeHandler"}
	],
	pack: "center",
	align: "center",
	className: "enyo-toolbar",
	defaultKind: "ToolButton",
	//* @protected
	fadeHandler: function(inSender, inKeyboardParams) {
		if (this.fadeOnKeyboard && inKeyboardParams.showing) {
			this.fadeIn();
		}
	},
	destroy:function(){enyo.job.stop(this.id+"fade");this.inherited(arguments);},
	fadeIn: function() {
		if(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches){
			enyo.job.stop(this.id+"fade");this.removeClass("enyo-toolbar-snap-out");this.removeClass("enyo-toolbar-fade-in");return;
		}
		this.removeClass("enyo-toolbar-fade-in");
		this.addClass("enyo-toolbar-snap-out");
		/* FIXME: wait for keyboard to raise, need real event to say it's done */
		enyo.job(this.id + "fade", enyo.bind(this, "_fadeIn"), 300);
	},
	_fadeIn: function() {
		if(!this.destroyed)this.addClass("enyo-toolbar-fade-in");
	}
});

// palm/controls/Item.js

enyo.kind({
name: "enyo.Item",
kind: enyo.Stateful,
className: "enyo-item",
published: {
tapHighlight: !1,
held: !1,
disabled: !1
},
create: function() {
this.inherited(arguments), this.disabledChanged();
},
destroy: function() {
this.cancelClickJob(), this.inherited(arguments);
},
heldChanged: function() {
if (!this.tapHighlight) return;
this.stateChanged("held");
},
disabledChanged: function() {
this.stateChanged("disabled");
},
mouseholdHandler: function(a, b) {
if (this.disabled) return;
this.setHeld(!0), this.fire("onmousehold", b);
},
mousereleaseHandler: function(a, b) {
this.setHeld(!1), this.fire("onmouserelease", b);
},
clickHandler: function(a, b) {
this.disabled || (enyo.Item.clickJob && enyo.Item.clickJob(), this.setHeld(!0), enyo.Flyweight.callWithoutNode(this, enyo.bind(this, "setHeld", !1)), this.makeClickJob(this.hasNode(), this.domAttributes.className, b));
},
_clickJobName: "enyo.Item:click",
makeClickJob: function(a, b, c) {
enyo.Item.clickJob = enyo.hitch(this, function() {
a && (a.className = b), this.cancelClickJob(), this.doClick(c, c.rowIndex);
}), enyo.job(this._clickJobName, enyo.Item.clickJob, 100);
},
cancelClickJob: function() {
enyo.job.stop(this._clickJobName), enyo.Item.clickJob = null;
}
});

// palm/controls/SwipeableItem.js

enyo.kind({
name: "enyo.SwipeableItem",
kind: enyo.Item,
published: {
swipeable: !0,
confirmRequired: !0,
confirmCaption: enyo._$L("Delete"),
cancelCaption: enyo._$L("Cancel"),
confirmShowing: !1,
confirmWhenAutoHidden: !1,
allowLeft: !0
},
triggerRatio: .35,
className: "enyo-item enyo-swipeableitem",
lastConfirmIndex: null,
events: {
onConfirm: "",
onCancel: "",
onSwipe: "",
onConfirmShowingChanged: "",
onDrag: ""
},
chrome: [ {
name: "confirm",
canGenerate: !1,
showing: !1,
kind: "ScrimmedConfirmPrompt",
className: "enyo-fit",
onConfirm: "confirmSwipe",
onCancel: "cancelSwipe"
} ],
statified: {
confirmGenerated: !1
},
create: function() {
this.inherited(arguments), this.confirmCaptionChanged(), this.cancelCaptionChanged();
},
confirmCaptionChanged: function() {
this.$.confirm.setConfirmCaption(this.confirmCaption);
},
cancelCaptionChanged: function() {
this.$.confirm.setCancelCaption(this.cancelCaption);
},
clickHandler: function(a, b) {
this.confirmShowing || this.inherited(arguments);
},
flickHandler: function(a, b) {
return this.handlingDrag;
},
dragstartHandler: function(a, b) {
return this.resetPosition(), this.swipeable && b.horizontal && !this.confirmShowing && this.hasNode() ? (this.triggerDistance = this.fetchTriggerDistance(), this.index = b.rowIndex, this.handlingDrag = !0, !0) : this.fire("ondragstart", b);
},
dragHandler: function(a, b) {
var c = this.getDx(b);
if (this.handlingDrag) return this.hasNode() ? (this.node.style.webkitTransform = "translate3d(" + c + "px, 0, 0)", this.doDrag(c)) : enyo.log("drag with no node!"), !0;
},
dragfinishHandler: function(a, b) {
if (this.handlingDrag) {
var c = this.getDx(b);
return b.preventClick(), this.handlingDrag = !1, this.resetPosition(), Math.abs(c) > this.triggerDistance && this.handleSwipe(), !0;
}
this.fire("ondragfinish", b);
},
handleSwipe: function() {
this.doSwipe(this.index), this.confirmRequired ? this.setConfirmShowing(!0) : this.doConfirm(this.index);
},
resetPosition: function() {
this.hasNode() && (this.node.style.webkitTransform = "", this.doDrag(0));
},
confirmShowingChanged: function() {
if (!this.confirmGenerated) {
var a = this.$.confirm;
this.confirmGenerated = !0, a.canGenerate = !0, a.renderNode(), this.node && (a.node = this.node.querySelector("[id=" + a.id + "]"));
}
this.$.confirm.canGenerate = this.confirmGenerated;
var b = this.confirmShowing, c;
b ? (c = this.confirmFlyweightSiblings(), this.lastConfirmIndex = this.index) : this.lastConfirmIndex = null, this.applyStyle("position", b ? "relative" : null), this.$.confirm.setShowing(b), this.doConfirmShowingChanged(b, this.index, c);
},
findRowManager: function() {
var a = this.parent;
while (a) {
if (a.prepareRow) return this.rowManager = a;
a = a.parent;
}
},
confirmFlyweightSiblings: function() {
var a, b = this.rowManager || this.findRowManager();
if (b && b.prepareRow && this.lastConfirmIndex != null) {
b.prepareRow(this.lastConfirmIndex);
if (this.confirmShowing) {
var c = this.index;
this.index = this.lastConfirmIndex, this.setConfirmShowing(!1), this.confirmWhenAutoHidden && (a = !0, this.doConfirm(this.index)), this.index = c;
}
b.prepareRow(this.index);
}
return a;
},
confirmSwipe: function(a) {
return this.setConfirmShowing(!1), this.doConfirm(this.index), !0;
},
cancelSwipe: function(a) {
return this.setConfirmShowing(!1), this.doCancel(this.index), !0;
},
getDx: function(a) {
return a.dx > 0 || this.allowLeft ? a.dx : 0;
},
fetchTriggerDistance: function() {
var a = this.getBounds().width || 0;
return Math.floor(a * this.triggerRatio);
}
});

// palm/controls/menu/Menu.js

/**
A control that displays a set of items in a popup.

	{kind: "Menu"}
	
Items can be specified as child components of the Menu:

	{kind: "Menu", components: [
		{caption: "Palm"},
		{caption: "Yahoo"},
		{caption: "Facebook"}
	]}

Items can also be set with <code>setItems</code>, like this:

	this.$.menu.setItems(["Palm", "Yahoo", "Facebook"]);

By default, items are instances of <a href="#enyo.MenuItem">MenuItem</a>.  But you can change this to use different kinds for items.
Here is an example using <a href="#enyo.MenuCheckItem">MenuCheckItem</a>:

	{kind: "Menu", defaultKind: "MenuCheckItem"}

To open the popup menu at the center, do the following:

	openPopup: function() {
		this.$.menu.openAtCenter();
	}
*/
enyo.kind({
	name: "enyo.Menu",
	kind: enyo.Popup,
	published: {
		// whenever the menu is opened, any sub-items will be shown closed
		autoCloseSubItems: true
	},
	modal: true,
	showFades: true,
	className: "enyo-popup enyo-popup-menu",
	chrome: [
		{name: "client", className: "enyo-menu-inner", kind: "BasicScroller", onScroll: "scrollerScroll", autoVertical: true, vertical: false, layoutKind: "OrderedLayout"}
	],
	defaultKind: "MenuItem",
	//* @protected
	create: function() {
		this.inherited(arguments);
		this.styleLastItem();
		if (this.showFades) {
			this.createChrome([{kind: "ScrollFades", className: "enyo-menu-scroll-fades", topFadeClassName: "enyo-menu-top-fade", bottomFadeClassName: "enyo-menu-bottom-fade", leftFadeClassName: "", rightFadeClassName: ""}]);
		}
	},
	removeControl: function(inControl) {
		this.inherited(arguments);
		if (inControl == this._lastItem) {
			this._lastItem = null;
		}
	},
	destroyControls: function() {
		this._lastItem = null;
		this.inherited(arguments);
	},
	showingChanged: function() {
		if (this.showing) {
			if (this.autoCloseSubItems) {
				for (var i=0, c$=this.getControls(), c; c=c$[i]; i++) {
					enyo.call(c, "closeAll");
				}
			}
		}
		this.inherited(arguments);
	},
	scrollerScroll: function() {
		this.$.scrollFades && this.$.scrollFades.showHideFades(this.$.client);
	},
	fetchItemByValue: function(inValue) {
		var items=this.getControls(),fallback;
		for(var i=0,c;c=items[i];i++){
			if(!c.getValue)continue;
			var value=c.getValue();
			if(value===inValue)return c;
			if(fallback===undefined&&value!==""&&inValue!==""&&value!=null&&inValue!=null&&value==inValue)fallback=c;
		}
		return fallback;
	},
	scrollIntoView: function(inY, inX) {
		this.$.client.scrollIntoView(inY, inX);
		this.$.client.calcAutoScrolling();
	},
	flow: function() {
		this.inherited(arguments);
		this.styleLastItem();
	},
	_locateLastItem: function(inControl) {
		if (inControl.getOpen && !inControl.getOpen()) {
			return inControl;
		} else {
			var controls = inControl.getControls();
			var c = controls.length;
			return c ? this._locateLastItem(controls[c-1]) : inControl;
		}
	},
	locateLastItem: function() {
		return this._locateLastItem(this);
	},
	// NOTE: dynamically style the very bottom visible menu item
	// this is so that we can make sure to hide any bottom border.
	styleLastItem: function() {
		if (this._lastItem && !this._lastItem.destroyed) {
			this._lastItem.addRemoveMenuLastStyle(false);
		}
		var b = this.locateLastItem();
		if (b && b.addRemoveMenuLastStyle) {
			b.addRemoveMenuLastStyle(true);
			this._lastItem = b;
		}
	}
});

// palm/controls/menu/MenuItem.js

/**
A labeled item with icon.  It is meant to go inside a <a href="#enyo.Menu">Menu</a>.
*/
// FIXME: do we need (for simplicity / performance) an item that doesn't support sub-items?
enyo.kind({
	name: "enyo.MenuItem",
	kind: enyo.Control,
	published: {
		caption: "",
		value: undefined,
		icon: "",
		orderStyle: "",
		open: false,
		disabled: false,
		hideIcon: false,
		tapHighlight: true
	},
	indentPadding: 24,
	needsItemChrome: false,
	events: {
		onclick: "menuItemClick"
	},
	defaultKind: "MenuItem",
	chrome: [
		{name: "item", kind: enyo.Item, className: "enyo-menuitem", tapHighlight: true, align: "center", onclick: "itemClick"}
		// NOTE: item chrome and client are created if needed
	],
	itemChrome: [
		{name: "icon", kind: enyo.Image, className: "enyo-menuitem-icon"},
		{name: "caption", flex: 1},
		{name: "arrow", kind: enyo.CustomButton, toggling: true, showing: false, className: "enyo-menuitem-arrow"}
	],
	captionClassName: "enyo-menuitem-caption",
	_depth: 0,
	//* @protected
	create: function(inProps) {
		this.inherited(arguments);
		if (this.value === undefined) {
			this.value = this.caption;
		}
		this.caption = this.caption || this.content || this.value;
		if (this.needsItemChrome) {
			this.validateItemChrome();
		}
		this.setCaptionControl(this.$.item);
		this.$.item.addClass(this.itemClassName);
		this.iconChanged();
		this.captionChanged();
		this.openChanged();
		this.disabledChanged();
		this.tapHighlightChanged();
	},
	addControl: function(inControl) {
		// Optimization: dynamically add a client region, if we have controls.
		// FIXME: this optimization makes using MenuItem in a flyweight context problematic
		// because our controls can change while rendering.
		// For example, if a PopupList, which uses a flyweigted MenuItem has an icon only in 
		// its second item, but not its first, then these controls will change when the 2nd row
		// is rendered due to the call to setIcon.
		if (!inControl.isChrome && !this.$.client) {
			this.validateItemChrome();
			this.$.arrow.setShowing(true);
			this.createChrome([{
				name: "client",
				kind: enyo.BasicDrawer,
				open: false,
				layoutKind: "OrderedLayout"
			}]);
		}
		this.inherited(arguments);
	},
	validateItemChrome: function() {
		if (!this.$.caption) {
			this.createItemChrome();
		}
	},
	createItemChrome: function() {
		this.$.item.setLayoutKind("HFlexLayout");
		this.$.item.createComponents(this.itemChrome, {owner: this});
		if (this.generated) {
			this.$.item.render();
		}
		this.setCaptionControl(this.$.caption);
		this.captionChanged();
	},
	styleDepth: function() {
		this.$.item.applyStyle("padding-left", (this._depth * this.indentPadding) + "px");
	},
	hasControls: function() {
		return this.getControls().length;
	},
	flowMenu: function() {
		var controls = this.getControls();
		this.$.item.addRemoveClass("enyo-menu-has-items", controls.length);
		for (var i=0, c; c=controls[i]; i++) {
			if (c.styleDepth) {
				c._depth = this._depth +1;
				c.styleDepth();
			}
		}
	},
	flow: function() {
		this.flowMenu();
		// FIXME: it's important that captionClassName be set right before rendering to ensure
		// that it's not incorrectly set on the wrong captionControl.
		this.captionControl && this.captionControl.addClass(this.captionClassName);
		this.inherited(arguments);
	},
	setCaptionControl: function(inControl) {
		this.captionControl = inControl;
	},
	captionChanged: function() {
		this.captionControl.setContent(this.caption);
	},
	iconChanged: function() {
		if (this.icon) {
			this.validateItemChrome();
		}
		if (this.$.icon) {
			this.$.icon.setSrc(this.icon ? enyo.path.rewrite(this.icon) : "");
			this.$.icon.setShowing(!this.hideIcon && this.icon);
		}
	},
	hideIconChanged: function() {
		if(this.$.icon)this.$.icon.setShowing(!this.hideIcon&&!!this.icon);
	},
	disabledChanged: function() {
		this.$.item.setDisabled(this.disabled);
	},
	tapHighlightChanged: function() {
		this.$.item.tapHighlight = this.tapHighlight;
	},
	fetchMenu: function() {
		var m = this.parent;
		while (m) {
			if (m instanceof enyo.Menu) {
				return m;
			}
			m = m.parent;
		}
	},
	itemClick: function(inSender, inEvent) {
		if(this.disabled)return true;
		// automate closing of menu on click
		if (this.hasControls()) {
			this.setOpen(!this.open);
		} else {
			var m = this.fetchMenu();
			if (m) {
				m.close();
			}
		}
		this.doClick(inEvent);
	},
	// defeat default click handling in favor of clicking on item.
	clickHandler: function() {
	},
	isLastControl: function() {
		var controls = this.container ? this.container.getControls() : [];
		return this == controls[controls.length-1];
	},
	openChanged: function() {
		if (this.$.client) {
			this.$.item.addRemoveClass("collapsed", !this.open);
			this.$.arrow.setDepressed(this.open);
			this.$.client.setOpen(this.open);
		}
		// NOTE: if we are the bottom control, tell menu we need to update bottom styling
		if (this.generated && this.isLastControl()) {
			var m = this.fetchMenu();
			if (m) {
				m.styleLastItem();
			}
		}
	},
	closeAll: function() {
		this.setOpen(false);
		for (var i=0, c$=this.getControls(), c; c=c$[i]; i++) {
			enyo.call(c, "closeAll");
		}
	},
	addRemoveMenuLastStyle: function(inLast) {
		this.$.item.addRemoveClass("enyo-menu-last", inLast);
	},
	orderStyleChanged: function(inOldOrderStyle) {
		this.$.item.removeClass(inOldOrderStyle);
		this.$.item.addClass(this.orderStyle);
	},
	addRemoveItemClass: function(inClass, inTrueToAdd) {
		this.$.item.addRemoveClass(inClass, inTrueToAdd);
	}
});

/**
An labeled item with icon and checkmark.  It is meant to go inside a <a href="#enyo.Menu">Menu</a>.
*/
enyo.kind({
	name: "enyo.MenuCheckItem",
	kind: enyo.MenuItem,
	published: {
		checked: false
	},
	captionClassName: "enyo-menucheckitem-caption",
	//* @protected
	create: function() {
		this.inherited(arguments);
		this.checkedChanged();
	},
	checkedChanged: function() {
		this.$.item.checked = this.checked;
		this.$.item.stateChanged("checked");
	},
	setSelected: function(inSelected) {
		this.setChecked(inSelected);
	}
});

// palm/controls/popup/PopupSelect.js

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

// palm/controls/popup/PopupList.js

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

// palm/controls/popup/ModalDialog.js

enyo.kind({
name: "enyo.ModalDialog",
kind: enyo.Popup,
className: "enyo-popup enyo-modaldialog",
scrim: !0,
modal: !0,
showHideMode: "transition",
openClassName: "enyo-modaldialog-open",
dismissWithClick: !1,
published: {
caption: "",
contentHeight: "",
contentClassName: ""
},
chrome: [ {
className: "enyo-modaldialog-container",
components: [ {
name: "modalDialogTitle",
className: "enyo-modaldialog-title"
}, {
name: "client",
className: "enyo-modaldialog-content"
} ]
} ],
create: function() {
this.inherited(arguments), this.caption = this.caption || this.label || this.content;
},
calcContentSizeDelta: function() {
var a = this.inherited(arguments);
this.beginMeasureSize();
var b = this.hasNode(), c = this.$.client.hasNode(), d = enyo.dom.calcNodeOffset(c, b), e = enyo.dom.calcBorderExtents(b), f = d.top - e.t;
return a.height += f, this.finishMeasureSize(), a;
},
componentsReady: function() {
this.inherited(arguments), this.contentHeightChanged(), this.contentClassNameChanged(), this.layoutKindChanged(), this.captionChanged();
},
captionChanged: function() {
this.$.modalDialogTitle.setContent(this.caption);
},
contentHeightChanged: function() {
this.$.client.applyStyle("height", this.contentHeight || null);
},
contentClassNameChanged: function(a) {
a && this.$.client.removeClass(a), this.$.client.addClass(this.contentClassName);
},
layoutKindChanged: function() {
this.$.client && (this.$.client.align = this.align, this.$.client.pack = this.pack, this.$.client.setLayoutKind(this.layoutKind));
}
});

// palm/controls/CustomListSelector.js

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

// palm/controls/ListSelector.js

/**
A control that provides a display similar to an html select, used to 
select one item from a set of many choices. When the ListSelector is tapped, 
a scrolling popup of available choices is shown. The user taps an item
to select it, closing the popup and changing the displayed item to the selected one.

The items for a ListSelector can be specified as an array of strings
or objects specifying a caption and a value. For example:

	components: [
		{kind: "ListSelector", value: 2, onChange: "itemChanged", items: [
			{caption: "One", value: 1},
			{caption: "Two", value: 2},
			{caption: "Three", value: 3},
		]}
	],
	itemChanged: function(inSender, inValue, inOldValue) {
		this.setSomeOption(inValue);
	}
	
ListSelector uses <a href="#enyo.PopupList">PopupList</a> which uses
<a href="#enyo.VirtualRepeater">VirtualRepeater</a> to render items to optimize
creation and rendering time.  This makes ListSelector less customizable, for example
it can't have different kinds for items.  If you need to customize ListSelector use
<a href="#enyo.CustomListSelector">CustomListSelector</a>.

The onChange event fires when the selected item changes. Note that the onSelect event
fires whenever an item is selected.

The value of a ListSelector may be set directly or retrieved as follows:

	buttonClick: function() {
		if (this.$.listSelector.getValue() > 10) {
			this.$.listSelector.setValue(10);
		}
	}

Note that you cannot set a value not in the items list.

The property <code>hideItem</code> can be used to hide the displayed item.

*/
enyo.kind({
	name: "enyo.ListSelector",
	kind: enyo.CustomListSelector,
	//* @protected
	makePopup: function() {
		this.popup = this.createComponent({
			kind: "PopupList",
			onSelect: "popupSelect",
			onBeforeOpen: "popupBeforeOpen",
			onClose:"popupClosed",
			onSetupItem: "popupSetupItem",
			defaultKind: this.itemKind
		});
	},
	popupBeforeOpen: function() {
		this.valueChanged();
	},
	valueChanged: function(inOldValue) {
		var i=this.popup.fetchIndexByValue(this.value);
		if(i===undefined){
			var previous=this.popup.fetchIndexByValue(inOldValue);
			i=previous;
			if(i===undefined)for(var j=0;j<this.items.length;j++)if(this.items[j]!=null){i=j;break;}
		}
		if(i===undefined){
			this.value=undefined;this.popup.selected=null;this.item.setShowing(false);return;
		}
		var old=this.popup.selected;
		this.value=this.popup.fetchValue(i);this.popup.selected=i;
		var item=this.items[i];
		this.updateItem(enyo.isString(item)?{caption:item}:item);
		if(old!==i)this.updateSelected(i,old);
	},
	popupSetupItem: function(inSender, inItem, inRowIndex, inRowItem) {
		inItem.setIcon(inRowItem.icon);
		inItem.setChecked(inRowIndex == inSender.selected);
	},
	updateSelected: function(inSelected, inOldSelected) {
		this.addRemoveChecked(inOldSelected, false);
		this.addRemoveChecked(inSelected, true);
	},
	addRemoveChecked: function(inIndex, inChecked) {
		if (typeof inIndex==="number"&&inIndex>=0) {
			var item = this.popup.fetchItem(inIndex);
			if (item) {
				item.setChecked(inChecked);
			}
		}
	},
	popupSelect: function(inSender, inSelected, inOldSelected) {
		var v = this.popup.fetchValue(inSelected);
		this.doSelect(inSelected, this.item);
		if (v !== undefined) {
			var oldValue = this.value;
			this.setValue(v);
			if (this.value !== oldValue) {
				this.doChange(this.value, oldValue);
			}
		}
	}
});

// palm/controls/button/RadioGroup.js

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

// palm/controls/button/RadioButton.js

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

// palm/controls/button/TabGroup.js

enyo.kind({
name: "enyo.TabGroup",
kind: enyo.RadioGroup,
defaultKind: "TabButton"
});

// palm/controls/button/TabButton.js

enyo.kind({
name: "enyo.TabButton",
kind: enyo.RadioButton,
className: "enyo-tabbutton"
});

// palm/controls/menu/AppMenu.js

enyo.kind({
name: "enyo.AppMenu",
kind: enyo.Menu,
className: "enyo-popup enyo-appmenu",
defaultKind: "AppMenuItem",
published: {
automatic: !0
},
initComponents: function() {
this.inherited(arguments), this.createComponent({
kind: "ApplicationEvents",
onOpenAppMenu: "openAppMenu",
onCloseAppMenu: "closeAppMenu"
});
},
componentsReady: function() {
this.inherited(arguments), this.$.client.addClass("enyo-appmenu-inner");
},
canOpen: function() {
return this.inherited(arguments) && !enyo.BasicPopup.modalCount;
},
openAppMenu: function() {
this.automatic && this.open();
},
closeAppMenu: function() {
this.automatic && this.close();
},
showingChanged: function() {
this.inherited(arguments), enyo.appMenu.isOpen = this.showing;
},
open: function() {
this.setBoundsInfo("applyBounds"), this.inherited(arguments);
},
close: function(a, b) {
this.inherited(arguments);
}
}), enyo.appMenu = {
isOpen: !1,
toggle: function() {
enyo.appMenu.isOpen ? enyo.appMenu.close() : enyo.appMenu.open();
},
open: function() {
enyo.dispatch({
type: "openAppMenu"
});
},
close: function() {
enyo.dispatch({
type: "closeAppMenu"
});
}
};

// palm/controls/menu/AppMenuItem.js

enyo.kind({
name: "enyo.AppMenuItem",
kind: enyo.MenuItem,
defaultKind: "AppMenuItem",
create: function() {
this.inherited(arguments), this.$.item.addClass("enyo-appmenu-item");
}
});

// palm/controls/menu/HelpMenu.js

enyo.kind({
name: "enyo.HelpMenu",
kind: enyo.AppMenuItem,
caption: enyo._$L("Help"),
published: {
target: ""
},
helpAppId: "com.palm.app.help",
components: [ {
name: "launchHelp",
kind: "PalmService",
service: "palm://com.palm.applicationManager/",
method: "open"
} ],
itemClick: function() {
this.inherited(arguments);
var a = this.target.match(/^http[sS]?:\/\/([^\/:?]+)/), b = a && a.length >= 2 && this.stringEndsWith(a[1], "palm.com");
b ? this.$.launchHelp.call({
id: this.helpAppId,
params: {
target: this.target
}
}) : this.$.launchHelp.call({
target: this.target
});
},
stringEndsWith: function(a, b) {
var c = a.length - b.length;
return c >= 0 && a.lastIndexOf(b) === c;
}
});

// palm/controls/button/ToolButtonGroup.js

enyo.kind({
name: "enyo.ToolButtonGroup",
kind: enyo.OrderedContainer,
className: "enyo-menu-toolbar",
defaultKind: "GroupedToolButton"
});

// palm/controls/menu/EditMenu.js

enyo.kind({
name: "enyo.EditMenu",
kind: enyo.AppMenuItem,
caption: enyo._$L("Edit"),
published: {
autoDisableItems: !0,
selectAllDisabled: !1,
cutDisabled: !1,
copyDisabled: !1,
pasteDisabled: !1,
showShortcuts: !1
},
events: {
onSelectAll: "",
onCut: "",
onCopy: "",
onPaste: ""
},
defaultKind: "EditMenuItem",
components: [ {
name: "selectAll",
caption: enyo._$L("Select All"),
command: "selectAll",
onclick: "send",
shortcut: "A"
}, {
name: "cut",
caption: enyo._$L("Cut"),
command: "cut",
onclick: "send",
shortcut: "X"
}, {
name: "copy",
caption: enyo._$L("Copy"),
command: "copy",
onclick: "send",
shortcut: "C"
}, {
name: "paste",
caption: enyo._$L("Paste"),
command: "paste",
onclick: "send",
shortcut: "P"
} ],
create: function() {
this.inherited(arguments), this.selectAllDisabledChanged(), this.cutDisabledChanged(), this.copyDisabledChanged(), this.pasteDisabledChanged(), this.showShortcutsChanged();
},
mousedownHandler: function(a, b) {
b.preventDefault();
},
send: function(a) {
this["do" + enyo.cap(a.command)](), enyo.dispatch({
type: a.command,
target: document.activeElement
});
},
openChanged: function() {
this.inherited(arguments), this.open && this.autoDisableItems && this.setItemsDisabled(this.shouldDisableItems());
},
shouldDisableItems: function() {
var a = document.activeElement;
return !Boolean(a && a.parentNode && a.parentNode.querySelector(a.nodeName + ":focus"));
},
setItemsDisabled: function(a) {
this.setSelectAllDisabled(a), this.setCutDisabled(a), this.setCopyDisabled(a), this.setPasteDisabled(a);
},
selectAllDisabledChanged: function() {
this.$.selectAll.setDisabled(this.selectAllDisabled);
},
cutDisabledChanged: function() {
this.$.cut.setDisabled(this.cutDisabled);
},
copyDisabledChanged: function() {
this.$.copy.setDisabled(this.copyDisabled);
},
pasteDisabledChanged: function() {
this.$.paste.setDisabled(this.pasteDisabled);
},
showShortcutsChanged: function() {
this.$.selectAll.setShowShortcut(this.showShortcuts), this.$.cut.setShowShortcut(this.showShortcuts), this.$.copy.setShowShortcut(this.showShortcuts), this.$.paste.setShowShortcut(this.showShortcuts);
}
});

// palm/controls/menu/EditMenuItem.js

enyo.kind({
name: "enyo.EditMenuItem",
kind: enyo.AppMenuItem,
published: {
showShortcut: !1
},
needsItemChrome: !0,
shortcutChrome: [ {
name: "shortcutIcon",
className: "enyo-editmenuitem-icon"
}, {
name: "shortcut",
className: "enyo-menuitem-caption enyo-editmenuitem-shortcut"
} ],
create: function() {
this.inherited(arguments), this.showShortcutChanged();
},
shortcutChanged: function() {
this.$.shortcut && this.$.shortcut.setContent("+" + this.shortcut);
},
showShortcutChanged: function() {
var a = this.$.shortcut;
this.showShortcut && !a && this.makeShortcutChrome(), a && (this.$.shortcut.setShowing(this.showShortcut), this.$.shortcutIcon.setShowing(this.showShortcut));
},
makeShortcutChrome: function() {
this.$.item.createComponents(this.shortcutChrome, {
owner: this
}), this.shortcutChanged(), this.generated && this.render();
}
});

// palm/controls/button/GroupedToolButton.js

enyo.kind({
name: "enyo.GroupedToolButton",
kind: enyo.IconButton,
className: "enyo-grouped-toolbutton"
});

// palm/controls/button/RadioToolButton.js

enyo.kind({
name: "enyo.RadioToolButton",
kind: enyo.RadioButton,
className: "enyo-grouped-toolbutton"
});

// palm/controls/button/RadioToolButtonGroup.js

enyo.kind({
name: "enyo.RadioToolButtonGroup",
kind: enyo.RadioGroup,
className: "enyo-radio-toolbutton-group",
defaultKind: "RadioToolButton"
});

// palm/controls/picker/PickerButton.js

enyo.kind({
name: "enyo.PickerButton",
kind: enyo.CustomButton,
className: "enyo-custom-button enyo-picker-button",
published: {
focus: !1
},
events: {
onFocusChange: ""
},
chrome: [ {
name: "caption",
className: "enyo-picker-button-caption"
} ],
create: function() {
this.inherited(arguments), this.focusChanged();
},
captionChanged: function() {
this.$.caption.setContent(this.caption);
},
focusChanged: function() {
this.stateChanged("focus"), this.doFocusChange();
}
});

// palm/controls/picker/Picker.js

enyo.kind({
name: "enyo.Picker",
kind: enyo.PickerButton,
published: {
value: "",
textAlign: "center",
items: [],
scrim: !1,
modal: !0
},
events: {
onChange: ""
},
create: function(a) {
this.inherited(arguments), this.makePopup(), this.textAlignChanged(), this.itemsChanged(), this.valueChanged();
},
makePopup: function() {
this.popup = this.createComponent({
kind: "PopupList",
className: "enyo-picker-popup",
onSelect: "popupSelect",
onClose: "popupClose",
onclick: "popupClick",
scrim: this.scrim,
modal: this.modal
});
},
scrimChanged: function() {
this.popup.setScrim(this.scrim), this.popup.setScrimWhenModal(this.scrim);
},
modalChanged: function() {
this.popup.setModal(this.modal);
},
clickHandler: function(a, b) {
return this.openPopup(b), this.doClick(b);
},
resizeHandler: function() {
this.inherited(arguments), this.popup.resized();
},
openPopup: function(a) {
this.setFocus(!0), this.dispatch(this.container, this.containerOpenPopup);
var b = this.hasNode();
b && this.popup.applyStyle("min-width", b.offsetWidth + "px"), this.popup.openAtControl(this), this.valueChanged(), this.popup.scrollToSelected();
},
popupClose: function(a, b) {
this.setFocus(!1), this.dispatch(this.container, this.containerClosePopup, [ b ]);
},
closePopup: function() {
this.popup.close();
},
itemsChanged: function() {
this.items = this.items || [], this.popup.setItems(this.items);
},
textAlignChanged: function() {
this.popup.applyStyle("text-align", this.textAlign);
},
valueChanged: function(a) {
if (this.value != a) {
var b = this.popup.fetchIndexByValue(this.value);
if (b === undefined) this.value = a; else {
this.popup.selected = b;
var c = this.items[b], d = enyo.isString(c) ? c : c.caption;
this.setCaption(d), this.updateSelected(b, this.popup.fetchIndexByValue(a));
}
}
},
updateSelected: function(a, b) {
this.addRemoveSelectedStyle(b, !1), this.addRemoveSelectedStyle(a, !0);
},
addRemoveSelectedStyle: function(a, b) {
if (a >= 0) {
var c = this.popup.fetchRowNode(a);
c && (c.className = b ? "enyo-picker-item-selected" : "");
}
},
popupSelect: function(a, b, c) {
this.updateSelected(b, c);
var d = this.items[b], e = enyo.isString(d) ? d : d.value;
if (e !== undefined) {
var f = this.value;
this.setValue(e), this.value != f && (this.doChange(this.value), this.dispatch(this.container, "pickerChange"));
}
},
popupClick: function(a, b) {
var c = b.dispatchTarget;
c && !c.isDescendantOf(this.popup) && c.isDescendantOf(this.container) && this.dispatch(this.container, "pickerPopupClick", [ c ]);
}
});

// palm/controls/picker/IntegerPicker.js

enyo.kind({
name: "enyo.IntegerPicker",
kind: enyo.HFlexBox,
published: {
label: "value",
value: 0,
min: 0,
max: 9
},
events: {
onChange: ""
},
components: [ {
name: "label",
className: "enyo-picker-label enyo-label"
}, {
kind: "Picker"
} ],
create: function() {
this.inherited(arguments), this.labelChanged(), this.rangeChanged();
},
labelChanged: function() {
this.$.label.setContent(this.label);
},
minChanged: function() {
this.rangeChanged();
},
maxChanged: function() {
this.rangeChanged();
},
rangeChanged: function() {
var a = [];
for (var b = this.min; b <= this.max; b++) a.push(String(b));
this.$.picker.setItems(a), this.valueChanged();
},
valueChanged: function() {
this.value = this.value >= this.min && this.value <= this.max ? this.value : this.min, this.$.picker.setValue(String(this.value));
},
pickerChange: function() {
this.value = parseInt(this.$.picker.getValue()), this.doChange(this.value);
}
});

// palm/controls/picker/PickerGroup.js

enyo.kind({
name: "enyo.PickerGroup",
kind: enyo.HFlexBox,
published: {
label: "",
labelClass: ""
},
events: {
onChange: ""
},
defaultKind: "enyo.Picker",
chrome: [ {
name: "label",
kind: "Control",
className: "enyo-picker-label enyo-label"
}, {
name: "client",
kind: "Control",
layoutKind: "HFlexLayout"
} ],
constructor: function() {
this.inherited(arguments), this.pickers = [];
},
create: function() {
this.inherited(arguments), this.labelClassChanged(), this.applyToPickers("setScrim", [ !1 ]), this.labelChanged(), this.createChrome([ {
kind: "Popup",
allowHtml: !0,
className: "enyo-pickergroup-pickerpopup"
} ]);
},
addControl: function(a) {
this.inherited(arguments), a instanceof enyo.Picker && (a.containerOpenPopup = "pickerPopupOpen", a.containerClosePopup = "pickerPopupClose", this.pickers.push(a));
},
removeControl: function(a) {
this.inherited(arguments);
},
pickerPopupOpen: function(a) {
this.applyToPickers("setFocus", [ !0 ]), this.openPopup();
},
pickerPopupClose: function(a, b) {
this.applyToPickers("setFocus", [ !1 ]), this.isEventInPicker(b) || this.closePopup();
},
isEventInPicker: function(a) {
var b = a && a.dispatchTarget;
if (b) for (var c = 0, d; d = this.pickers[c]; c++) if (b.isDescendantOf(d)) return !0;
},
openPopup: function() {
var a = this.$.popup;
a.isOpen || (a.openAtControl(this.$.client), a.setContent(this.$.client.generateHtml()), this._scrimZ = this.$.popup.getScrimZIndex(), enyo.scrimTransparent.showAtZIndex(this._scrimZ));
},
closePopup: function() {
this.$.popup.setContent(""), this.$.popup.close(), enyo.scrimTransparent.hideAtZIndex(this._scrimZ);
},
applyToPickers: function(a, b) {
for (var c = 0, d; d = this.pickers[c]; c++) d[a].apply(d, b);
},
labelChanged: function() {
this.$.label.setContent(this.label);
},
labelClassChanged: function(a) {
a && this.$.label.removeClass(a), this.labelClass && this.$.label.addClass(this.labelClass);
},
pickerChange: function() {
this.doChange();
},
findTargetPicker: function(a) {
for (var b = 0, c; c = this.pickers[b]; b++) if (a.isDescendantOf(c)) return c;
},
pickerPopupClick: function(a, b) {
var c = this.findTargetPicker(b);
c && c != a && c.openPopup();
},
resizeHandler: function() {
this.inherited(arguments);
for (var a = 0, b; b = this.pickers[a]; a++) b.resized();
}
});

// palm/controls/picker/TimePicker.js

enyo.kind({
name: "enyo.TimePicker",
kind: enyo.PickerGroup,
published: {
label: enyo._$L("time"),
value: null,
minuteInterval: 1,
is24HrMode: null
},
components: [],
initComponents: function() {
this.inherited(arguments);
var a = {
h: "hour",
m: "minute",
a: "ampm"
};
this._tf = new enyo.g11n.Fmts;
var b = this._tf.getTimeFieldOrder(), c = b.split(""), d, e, f;
for (e = 0, f = c.length; e < f; e++) d = c[e], this.createComponent({
name: a[d]
});
this.$.ampm.setItems([ {
caption: this._tf.getAmCaption(),
value: 0
}, {
caption: this._tf.getPmCaption(),
value: 12
} ]), this.$.ampm.setValue(0), typeof this.is24HrMode != "boolean" && (this.is24HrMode = !this._tf.isAmPm());
},
create: function() {
this.inherited(arguments), this.value = this.value || new Date, this.minuteIntervalChanged(), this.is24HrModeChanged();
},
minuteIntervalChanged: function() {
var a = [];
for (var b = 0; b < 60; b += this.minuteInterval) a.push(b < 10 ? "0" + b : String(b));
this.$.minute.setItems(a);
},
is24HrModeChanged: function() {
this.$.ampm.setShowing(!this.is24HrMode), this.setupHour(), this.valueChanged();
},
setupHour: function() {
var a = [];
for (var b = this.is24HrMode ? 0 : 1; b <= (this.is24HrMode ? 23 : 12); b++) a.push(String(b));
this.$.hour.setItems(a);
},
valueChanged: function() {
var a = this.value, b = a.getHours(), c = Math.floor(a.getMinutes() / this.minuteInterval) * this.minuteInterval, d = (b >= 12) * 12;
this.$.hour.setValue(this.is24HrMode ? b : b - d || 12), this.$.minute.setValue(c < 10 ? "0" + c : String(c)), this.$.ampm.setValue(d);
},
pickerChange: function() {
var a = parseInt(this.$.hour.getValue()), b = parseInt(this.$.minute.getValue(), 10), c = this.$.ampm.getValue();
a = this.is24HrMode ? a : a + (a == 12 ? -!c * 12 : c);
var d = this.value.getFullYear(), e = this.value.getMonth(), f = this.value.getDate(), g = this.value.getSeconds(), h = this.value.getMilliseconds();
this.setValue(new Date(d, e, f, a, b, g, h)), this.doChange(this.value);
}
});

// palm/controls/picker/DatePicker.js

enyo.kind({
name: "enyo.DatePicker",
kind: enyo.PickerGroup,
published: {
label: enyo._$L("date"),
value: null,
hideDay: !1,
hideMonth: !1,
hideYear: !1,
minYear: 1900,
maxYear: 2099
},
components: [],
initComponents: function() {
this.inherited(arguments), this._tf = new enyo.g11n.Fmts;
var a = {};
this.hideDay || (a.d = "day"), this.hideMonth || (a.m = "month"), this.hideYear || (a.y = "year");
var b = {
d: "day",
m: "month",
y: "year"
}, c = this._tf.getDateFieldOrder(), d = c.split(""), e, f, g;
for (f = 0, g = d.length; f < g; f++) {
e = d[f];
var h = this.createComponent({
name: b[e]
});
a[e] || h.setShowing(!1);
}
},
create: function() {
this.inherited(arguments), this.value = this.value || new Date, this.setupMonth(), this.yearRangeChanged(), this.valueChanged();
},
setupMonth: function() {
var a = 0, b = this._tf.getMonthFields().map(function(b) {
return {
caption: b,
value: a++
};
});
this.$.month.setItems(b);
},
monthLength: function(a, b) {
return 32 - (new Date(a, b, 32)).getDate();
},
setupDay: function(a, b, c) {
var d = this.monthLength(a, b), e = [];
for (var f = 1; f <= d; f++) e.push(String(f));
this.$.day.setItems(e), this.$.day.value = "", this.$.day.setValue(c > d ? d : c);
},
minYearChanged: function() {
this.yearRangeChanged();
},
maxYearChanged: function() {
this.yearRangeChanged();
},
yearRangeChanged: function() {
var a = [];
for (var b = this.minYear; b <= this.maxYear; b++) a.push(String(b));
this.$.year.setItems(a);
},
hideDayChanged: function() {
this.$.day.setShowing(!this.hideDay);
},
hideMonthChanged: function() {
this.$.month.setShowing(!this.hideMonth);
},
hideYearChanged: function() {
this.$.year.setShowing(!this.hideYear);
},
valueChanged: function() {
var a = this.value, b = a.getMonth(), c = a.getDate(), d = a.getFullYear();
this.setupDay(d, b, c), this.$.month.setValue(b), this.$.year.setValue(d);
},
pickerChange: function(a) {
var b, c, d;
d = parseInt(this.$.year.getValue()), b = parseInt(this.$.month.getValue()), c = Math.min(parseInt(this.$.day.getValue()), this.monthLength(d, b));
var e = this.value.getHours(), f = this.value.getMinutes(), g = this.value.getSeconds(), h = this.value.getMilliseconds();
this.setValue(new Date(d, b, c, e, f, g, h)), this.doChange(this.value);
}
});

// palm/controls/progress/ProgressBar.js

/**
A control that shows the current progress of a process in a horizontal bar. By default, it animates progress changes.

	{kind: "ProgressBar"}
	{kind: "ProgressBar", animationPosition: false}

See <a href="#enyo.Progress">Progress</a> for usage examples.
*/
enyo.kind({
	name: "enyo.ProgressBar",
	kind: enyo.Progress,
	className: "enyo-progress-bar",
	domAttributes:{role:"progressbar"},
	published: {
		/** Controls whether progress changes are animated. */
		animatePosition: true
	},
	events: {
		onBeginAnimation: "",
		onEndAnimation: ""
	},
	//* @protected
	chrome: [
		{name: "animator", kind: enyo.Animator, onBegin: "beginAnimation", onAnimate: "stepAnimation", onEnd: "endAnimation", onStop: "stopAnimation"},
		{name: "bar", className: "enyo-progress-bar-inner"},
		{name: "client"}
	],
	create: function() {
		this.inherited(arguments);
		this.contentChanged();
	},
	contentChanged: function() {
		this.$.client.setContent(this.content);
	},
	layoutKindChanged: function() {
		this.$.client.align = this.align;
		this.$.client.pack = this.pack;
		this.$.client.setLayoutKind(this.layoutKind);
	},
	//* @public
	/**
	Set position immediately to the given position, bypassing animation.
	*/
	setPositionImmediate: function(inPosition) {
		var ap = this.animatePosition;
		this.animatePosition = false;
		try{this.setPosition(inPosition);}finally{this.animatePosition=ap;}
	},
	//* @protected
	setPosition: function(inPosition) {
		// Preserve the currently displayed position across rapid updates.
		var current=this._displayPercent;
		this.$.animator.stop();
		this._displayPercent=current;
		var l=this.position;
		this.position=inPosition;
		this.positionChanged(l);
		if(l===this.position&&!this.$.animator.isAnimating()){
			this._displayPercent=this.calcPercent(this.position);this.renderPosition(this._displayPercent);
		}
	},
	applyPosition: function() {
		var p = this.calcPercent(this.position);
		var reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		if(typeof this._displayPercent==="number"&&this.animatePosition&&!reduced&&this.canAnimate()&&this._displayPercent!==p){
			this.$.animator.play(this._displayPercent,p);
		}else{
			this._displayPercent=p;this.renderPosition(p);
		}
	},
	positionChanged:function(inOld){
		this.inherited(arguments);
		this.setAttribute("aria-valuemin",String(this.minimum));
		this.setAttribute("aria-valuemax",String(Math.max(Number(this.minimum),Number(this.maximum))));
		this.setAttribute("aria-valuenow",String(this.position));
	},
	renderPosition: function(inPercent) {
		this.$.bar.applyStyle("visibility", inPercent <= 0 ? "hidden" : "visible");
		this.$.bar.applyStyle("width",  inPercent + "%");
	},
	renderPositionDirect: function(inDomStyle, inPercent) {
		inDomStyle.visibility = inPercent <= 0 ? "hidden" : "visible";
		inDomStyle.width = inPercent + "%";
	},
	canAnimate: function() {
		return this.$.bar.hasNode();
	},
	beginAnimation: function(inSender, inStart, inEnd) {
		this.$.bar.domStyles.visibility = inEnd <= 0 ? "hidden" : "visible";
		this.$.bar.domStyles.width = inEnd + "%";
		if (this.$.bar.hasNode()) {
			inSender.setNode(this.$.bar.node);
			inSender.style = this.$.bar.node.style;
			this.doBeginAnimation();
		}
	},
	stepAnimation: function(inSender, inValue) {
		this._displayPercent=inValue;
		if(inSender.style)this.renderPositionDirect(inSender.style,inValue);
	},
	endAnimation: function(inSender, inValue) {
		this.completeAnimation(inSender, inValue);
	},
	stopAnimation: function(inSender, inValue, inStart, inEnd) {
		inSender.setNode(null);
		this.completeAnimation(inSender, inEnd);
	},
	completeAnimation: function(inSender, inValue) {
		this._displayPercent=inValue;
		if(inSender.style)this.renderPositionDirect(inSender.style,inValue);
		if(!this.destroyed)this.doEndAnimation();
	},
	forceBeginAnimation: function(inStart, inEnd) {
		this.beginAnimation(this.$.animator, inStart, inEnd);
	},
	forceStepAnimation: function(inValue) {
		this.stepAnimation(this.$.animator, inValue);
	},
	forceCompleteAnimation: function(inValue) {
		this.completeAnimation(this.$.animator, inValue);
	}
});

// palm/controls/progress/ProgressBarItem.js

enyo.kind({
name: "enyo.ProgressBarItem",
kind: enyo.ProgressBar,
className: "enyo-progress-bar-item",
create: function() {
this.inherited(arguments), this.$.bar.setClassName("enyo-progress-bar-item-inner"), this.$.client.addClass("enyo-progress-bar-item-client");
}
});

// palm/controls/progress/ProgressButton.js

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

// palm/controls/progress/Slider.js

/**
A control that presents a range of selection options in the form of a horizontal
slider with a control knob that can be tapped and dragged to the desired
location.

	{kind: "Slider", onChanging: "sliderChanging", onChange: "sliderChange"}

The onChanging event is fired when dragging the control knob. The onChange
event is fired when the position is set, either by finishing a drag or by
tapping the bar.
*/
enyo.kind({
	name: "enyo.Slider",
	kind: enyo.ProgressBar,
	className: "enyo-slider",
	domAttributes:{role:"slider",tabindex:"0","aria-orientation":"horizontal"},
	published: {
		/** Controls whether position may be set by tapping
		an arbitrary position on the bar.  If false, position may only be set by dragging the knob. */
		tapPosition: true,
		disabled:false
	},
	events: {
		onChange: "",
		onChanging: ""
	},
	chrome: [
		{name: "animator", kind: enyo.Animator, onBegin: "beginAnimation", onAnimate: "stepAnimation", onEnd: "endAnimation", onStop: "stopAnimation"},
		// FIXME: this node exists so our entire height can encompass the margin used for centering this div
		{className: "enyo-slider-progress", components: [
			{name: "bar", className: "enyo-slider-inner", components: [
				// NOTE: using a toggle so that mouseout doesn't abort down state
				// manually setting down/up when dragging and on mouseup.
				{name: "button", kind: "CustomButton", caption: " ", toggle: true, allowDrag: true, className: "enyo-slider-button"}
			]}
		]},
		{name: "client"}
	],
	//* @protected
	create:function(){this.inherited(arguments);this.disabledChanged();},
	disabledChanged:function(){
		this.setAttribute("aria-disabled",String(!!this.disabled));
		this.setAttribute("tabindex",this.disabled?"-1":"0");
		this.$.button.setDisabled(this.disabled);
		if(this.disabled){this.handlingDrag=false;this.dragChange=false;this.toggleButtonUp();}
	},
	keydownHandler:function(inSender,e){
		if(this.disabled||e.altKey||e.ctrlKey||e.metaKey)return;
		var step=Number(this.snap)>0?Number(this.snap):this.calcRange()/100||1,p=this.position;
		switch(e.key){
			case "ArrowLeft":case "ArrowDown":p-=step;break;
			case "ArrowRight":case "ArrowUp":p+=step;break;
			case "Home":p=this.minimum;break;
			case "End":p=this.maximum;break;
			case "PageDown":p-=step*10;break;
			case "PageUp":p+=step*10;break;
			default:return;
		}
		e.preventDefault();var old=this.position;this.setPositionImmediate(p);
		if(this.position!==old)this.doChange(this.position);
		return true;
	},
	positionChanged: function(inOldPosition) {
		// disallow position changes not a result of dragging while control is dragging
		if (this.handlingDrag && !this.dragChange) {
			this.position = inOldPosition;
		} else {
			this.inherited(arguments);
		}
	},
	renderPosition: function(inPercent) {
		this.$.button.applyStyle("left",  inPercent + "%");
	},
	renderPositionDirect: function(inDomStyle, inPercent) {
		inDomStyle.left = inPercent + "%";
	},
	canAnimate: function() {
		return this.$.button.hasNode();
	},
	beginAnimation: function(inSender, inStart, inEnd) {
		this.$.button.domStyles.left = inEnd + "%";
		if (this.$.button.hasNode()) {
			inSender.setNode(this.$.button.node);
			inSender.style = this.$.button.node.style;
		}
		this.doBeginAnimation();
	},
	calcWidth: function() {
		var n = this.$.bar.hasNode();
		return n?n.offsetWidth:0;
	},
	calcEventPosition: function(inX) {
		var o = this.$.bar.getOffset();
		var x = inX - o.left;
		var width=this.calcWidth();return width?this.calcPositionByPercent(100*x/width):this.position;
	},
	// drag processing
	dragstartHandler: function(inSender, inEvent) {
		if(this.disabled)return;
		this.handlingDrag = true;
		this._width = this.calcWidth();
		this.$.button.setDown(true);
		return true;
	},
	dragHandler: function(inSender, inEvent) {
		if (this.handlingDrag) {
			var p = this.calcEventPosition(inEvent.pageX);
			this.dragChange = true;
			this.setPositionImmediate(p);
			this.dragChange = false;
			this.doChanging(this.position);
		}
	},
	dragfinishHandler: function(inSender, inEvent) {
		if (this.handlingDrag) {
			this.toggleButtonUp();
			this.doChange(this.position);
			this.handlingDrag = false;
			inEvent.preventClick();
		}
	},
	//
	completeAnimation: function(inSender, inValue) {
		this.inherited(arguments);
		if (this._clicked) {
			this._clicked = false;
			inSender.setNode(null);
			this.doChange(this.position);
		}
	},
	clickHandler: function(inSender, e) {
		if (!this.disabled && this.tapPosition && (e.dispatchTarget != this.$.button)) {
			this.$.animator.stop();
			var p = this.calcEventPosition(e.pageX);
			this._clicked = true;
			this.setPosition(p);
			if(this._clicked&&!this.$.animator.isAnimating()){
				this._clicked=false;
				this.doChange(this.position);
			}
		}
	},
	mouseupHandler: function() {
		this.toggleButtonUp();
	},
	toggleButtonUp: function() {
		this.$.button.setDown(false);
	}
});

// palm/controls/progress/ProgressSlider.js

/**
A control that combines a <a href="#enyo.Slider">Slider</a> with a
<a href="#enyo.ProgressBar">ProgressBar</a>.

	{kind: "ProgressSlider"}

The lockBar, barPosition, barMinimum, and barMaximum properties can be used
to constrain user input. The barPosition, barMinimum, and barMaximum properties
are only active when lockBar is true.

For example, to make a progress slider that allows dragging between 50 and 70,
do this:

	{kind: "ProgressSlider", lockBar: true, barMinimum: 50, barMaximum: 70}

To make a progress slider that snaps to multiples of 10, do this:

	{kind: "ProgressSlider", lockBar: true, snap: 10}
*/
enyo.kind({
	name: "enyo.ProgressSlider",
	kind: enyo.Slider,
	published: {
		lockBar: false,
		barPosition: 0,
		altBarPosition: 0,
		barMinimum: 0,
		barMaximum: 100
	},
	chrome: [
		{name: "animator", kind: enyo.Animator, onBegin: "beginAnimation", onAnimate: "stepAnimation", onEnd: "endAnimation", onStop: "stopAnimation"},
		{className: "enyo-progressslider-progress", components: [
			{name: "bar", kind: enyo.ProgressBar, className: "enyo-progress-slider", components: [
				{name: "altBar", className: "enyo-progress-slider-alt-bar"},
				{name: "button", kind: "CustomButton", caption: " ", toggling: true, allowDrag: true, className: "enyo-slider-button"}
			]}
		]},
		{name: "client"}
	],
	//* @protected
	create: function() {
		this.inherited(arguments);
		this.barMinimumChanged();
		this.barMaximumChanged();
		this.barPositionChanged();this.altBarPositionChanged();
	},
	barPositionChanged: function() {
		this.$.bar.setPosition(this.lockBar ? this.position : this.barPosition);
	},
	altBarPositionChanged: function() {
		var pct = this.$.bar.calcPercent(this.altBarPosition);
		this.$.altBar.applyStyle("visibility", pct <= 0 ? "hidden" : "visible");
		this.$.altBar.applyStyle("width",  pct + "%");
	},
	barMinimumChanged: function() {
		this.$.bar.setMinimum(this.lockBar ? this.minimum : this.barMinimum);
	},
	barMaximumChanged: function() {
		this.$.bar.setMaximum(this.lockBar ? this.maximum : this.barMaximum);
	},
	renderPosition: function(inPercent) {
		this.inherited(arguments);
		if (this.lockBar) {
			this.$.bar.renderPosition(inPercent);
		}
	},
	positionChanged: function(inOldPosition) {
		this.inherited(arguments);
		if (this.lockBar && inOldPosition !== undefined && !this.$.animator.isAnimating()) {
			this.$.bar.setPositionImmediate(this.position);
		}
	},
	lockBarChanged: function() {
		this.barMinimumChanged();this.barMaximumChanged();
		this.$.bar.setPositionImmediate(this.lockBar?this.position:this.barPosition);
		this.altBarPositionChanged();
	},
	canAnimate: function() {
		return this.inherited(arguments) && this.$.bar.canAnimate();
	},
	beginAnimation: function(inSender, inStart, inEnd) {
		this.inherited(arguments);
		if (this.lockBar) {
			this.$.bar.forceBeginAnimation(inStart, inEnd);
		}
	},
	stepAnimation: function(inSender, inValue) {
		this.inherited(arguments);
		if (this.lockBar) {
			this.$.bar.forceStepAnimation(inValue);
		}
	},
	completeAnimation: function(inSender, inValue) {
		this.inherited(arguments);
		if (this.lockBar) {
			this.$.bar.forceCompleteAnimation(inValue);
		}
	}
});

// palm/controls/ConfirmPrompt.js

enyo.kind({
name: "enyo.ConfirmPrompt",
kind: enyo.HFlexBox,
published: {
confirmCaption: enyo._$L("Confirm"),
cancelCaption: enyo._$L("Cancel")
},
className: "enyo-confirmprompt",
events: {
onConfirm: "confirmAction",
onCancel: "cancelAction"
},
defaultKind: "Button",
align: "center",
pack: "center",
chrome: [ {
name: "cancel",
onclick: "doCancel"
}, {
kind: "Control",
width: "14px"
}, {
name: "confirm",
className: "enyo-button-negative",
onclick: "doConfirm"
} ],
create: function() {
this.inherited(arguments), this.confirmCaptionChanged(), this.cancelCaptionChanged();
},
confirmCaptionChanged: function() {
this.$.confirm.setCaption(this.confirmCaption);
},
cancelCaptionChanged: function() {
this.$.cancel.setCaption(this.cancelCaption);
}
}), enyo.kind({
name: "enyo.ScrimmedConfirmPrompt",
kind: enyo.Control,
published: {
confirmCaption: enyo._$L("Confirm"),
cancelCaption: enyo._$L("Cancel")
},
events: {
onConfirm: "",
onCancel: ""
},
className: "enyo-confirmprompt",
chrome: [ {
name: "scrim",
className: "enyo-fit enyo-confirmprompt-scrim",
domStyles: {
"z-index": 1
}
}, {
name: "confirm",
kind: "ConfirmPrompt",
className: "enyo-fit",
domStyles: {
"z-index": 2
},
onConfirm: "doConfirm",
onCancel: "doCancel"
} ],
create: function() {
this.inherited(arguments), this.confirmCaptionChanged(), this.cancelCaptionChanged();
},
confirmCaptionChanged: function() {
this.$.confirm.setConfirmCaption(this.confirmCaption);
},
cancelCaptionChanged: function() {
this.$.confirm.setCancelCaption(this.cancelCaption);
}
});

// palm/controls/Spacer.js

enyo.kind({
name: "enyo.Spacer",
kind: enyo.Control,
className: "enyo-spacer",
flex: 1
});

// palm/controls/Hybrid.js

enyo.kind({
name: "enyo.Hybrid",
kind: enyo.Control,
published: {
executable: "",
params: [],
alphaBlend: !1,
killTransparency: !1,
cachePlugin: !1,
allowKeyboardFocus: !1,
passTouchEvents: !1,
bgcolor: null,
height: 0,
width: 0
},
events: {
onPluginReady: "",
onPluginConnected: "",
onPluginDisconnected: ""
},
nodeTag: "object",
content: "",
requiresDomMousedown: !0,
pluginReady: !1,
deferredCalls: [],
deferredCallbacks: [],
create: function() {
this.inherited(arguments);
if (this.executable === "") throw "must set 'executable' on enyo.hybrid object";
this.widthChanged(), this.heightChanged(), (this.width === 0 || this.height === 0) && this.applyStyle("float", "left");
if (window.PalmSystem) {
this.setAttribute("type", "application/x-palm-remote"), this.setAttribute("exe", this.executable), this.setAttribute("alphablend", this.alphaBlend ? "true" : "false"), this.setAttribute("killTransparency", this.killTransparency ? "true" : "false"), this.setAttribute("x-palm-cache-plugin", this.cachePlugin ? "true" : "false"), this.bgcolor && this.setAttribute("bgcolor", this.bgcolor), this.allowKeyboardFocus && this.setAttribute("tabIndex", 0);
for (var a = 0; a < this.params.length; a++) this.setAttribute("param" + (a + 1), this.params[a]);
}
},
widthChanged: function() {
this.setAttribute("width", this.width);
},
heightChanged: function() {
this.setAttribute("height", this.height);
},
nullTouchHandler: function() {},
rendered: function() {
this.inherited(arguments), this.pluginReady = !1, this.hasNode() && (this.passTouchEvents && (this.node.addEventListener("touchstart", this.nullTouchHandler), this.node.addEventListener("touchend", this.nullTouchHandler), this.node.addEventListener("touchmove", this.nullTouchHandler)), this.node.__PDL_PluginStatusChange__ = enyo.bind(this, this.pluginStatusChangedCallback), this.deferredCallbacks.forEach(function(a) {
this.node[a.name] = a.callback;
}, this));
},
destroy: function() {
this.passTouchEvents && this.node && (this.node.removeEventListener("touchstart", this.nullTouchHandler), this.node.removeEventListener("touchend", this.nullTouchHandler), this.node.removeEventListener("touchmove", this.nullTouchHandler)), this.inherited(arguments);
},
pluginStatusChangedCallback: function(a) {
switch (a) {
case "ready":
this.pluginReadyCallback();
break;
case "connected":
this.pluginReady = !1, this.doPluginConnected();
break;
case "disconnected":
this.pluginReady = !1, this.doPluginDisconnected();
}
},
pluginReadyCallback: function() {
enyo.nextTick(this, function() {
if (this.pluginReady) return;
this.pluginReady = !0, this.doPluginReady(), this.deferredCalls.forEach(function(a) {
a.callback(enyo.call(this.node, a.methodName, a.args));
}, this), this.deferredCalls = [];
});
},
callPluginMethod: function(a) {
var b = Array.prototype.slice.call(arguments, 1);
if (this.pluginReady) return this.node[a].apply(this.node, b);
throw "plugin not ready";
},
callPluginMethodDeferred: function(a, b) {
var c = Array.prototype.slice.call(arguments, 2);
a === null && (a = enyo.nop), this.pluginReady ? a(this.node[b].apply(this.node, c)) : this.deferredCalls.push({
callback: a,
methodName: b,
args: c
});
},
addCallback: function(a, b, c) {
var d;
c ? d = function() {
var a = Array.prototype.slice.call(arguments);
a.unshift(b), a.unshift(this), enyo.nextTick.apply(enyo, a);
} : d = b, this.hasNode() && (this.node[a] = d), this.deferredCallbacks.push({
name: a,
callback: d
});
},
focus: function() {
this.hasNode() && (this.hasNode().focus(), window.PalmSystem && window.PalmSystem.editorFocused(!0, 0, 0));
}
});

// palm/containers/Group.js

enyo.kind({
name: "enyo.Group",
kind: enyo.Control,
className: "enyo-group enyo-roundy",
published: {
caption: "",
contentFit: !1
},
chrome: [ {
name: "label",
kind: "Control",
className: "enyo-group-label"
}, {
name: "client",
kind: "Control",
flex: 1,
className: "enyo-group-inner"
} ],
create: function() {
this.inherited(arguments), this.contentFitChanged(), this.captionChanged();
},
captionChanged: function() {
this.$.label.setContent(this.caption), this.$.label.setShowing(this.caption), this.addRemoveClass("labeled", this.caption);
},
contentFitChanged: function() {
this.contentFit ? this.createLayoutFromKind("VFlexLayout") : this.destroyObject("layout"), this.$.label.addRemoveClass("enyo-group-fit", this.contentFit);
},
layoutKindChanged: function() {
this.$.client.align = this.align, this.$.client.pack = this.pack, this.$.client.setLayoutKind(this.layoutKind);
}
});

// palm/containers/RowGroup.js

enyo.kind({
name: "enyo.RowGroup",
kind: enyo.Group,
chrome: [ {
name: "label",
kind: "Control",
className: "enyo-group-label"
}, {
name: "client",
kind: "OrderedContainer",
className: "enyo-group-inner"
} ],
defaultKind: "enyo.Item",
constructor: function() {
this.rows = [], this.inherited(arguments);
},
addChild: function(a) {
if (!!a.isChrome || a instanceof enyo.Item) this.inherited(arguments); else {
var b = this.createComponent({
kind: "RowItem",
tapHighlight: a.tapHighlight,
isRowWrapper: !0
});
b.addChild(a);
}
},
addControl: function(a) {
this.controlIsRow(a) && this.rows.push(a), this.inherited(arguments);
},
removeControl: function(a) {
this.controlIsRow(a) && enyo.remove(a, this.rows), this.inherited(arguments);
},
controlIsRow: function(a) {
return a instanceof enyo.Item;
},
getControls: function() {
var a = this.inherited(arguments), b = [];
for (var c = 0, d; d = a[c]; c++) d.isRowWrapper || b.push(d);
return b;
},
indexOfControl: function(a) {
return enyo.indexOf(a, this.getControls());
},
rowAtIndex: function(a) {
return this.rows[a];
},
flow: function() {
this.inherited(arguments), this.hasNode() && this.$.client.flow();
},
showRow: function(a) {
var b = this.rowAtIndex(a);
b && (b.setShowing(!0), this.$.client.flow());
},
hideRow: function(a) {
var b = this.rowAtIndex(a);
b && (b.setShowing(!1), this.$.client.flow());
}
}), enyo.kind({
name: "enyo.RowItem",
kind: enyo.Item,
setOrderStyle: function(a) {
this._orderClassName && this.addRemoveOrderClassName(this._orderClassName, !1), this.addRemoveOrderClassName(a, !0), this._orderClassName = a;
},
removeChild: function(a) {
this.inherited(arguments), this.isRowWrapper && this.destroy();
},
addRemoveOrderClassName: function(a, b) {
this.addRemoveClass(a, b);
var c = this.children[0];
c && (c.setOrderStyle ? c.setOrderStyle(a) : c.addRemoveClass(a, b));
}
});

// palm/containers/DividerDrawer.js

enyo.kind({
name: "enyo.DividerDrawer",
kind: enyo.Drawer,
published: {
icon: "",
caption: ""
},
chrome: [ {
name: "caption",
kind: "enyo.Divider",
onclick: "toggleOpen",
components: [ {
name: "openButton",
kind: "enyo.SwitchedButton",
className: "enyo-collapsible-arrow"
} ]
}, {
name: "client",
kind: "enyo.BasicDrawer",
onOpenChanged: "doOpenChanged",
onOpenAnimationComplete: "doOpenAnimationComplete"
} ],
create: function() {
this.inherited(arguments), this.iconChanged();
},
captionChanged: function() {
this.$.caption.setCaption(this.caption), this.$.caption.applyStyle("display", this.caption ? "" : "none");
},
openChanged: function() {
this.inherited(arguments), this.$.openButton.setSwitched(!this.open);
},
iconChanged: function() {
this.$.caption.setIcon(this.icon);
}
}), enyo.kind({
name: "enyo.SwitchedButton",
kind: enyo.CustomButton,
published: {
switched: !1
},
caption: " ",
create: function() {
this.inherited(arguments), this.switchedChanged();
},
toggleSwitched: function() {
this.setSwitched(!this.switched);
},
switchedChanged: function(a) {
this.stateChanged("switched");
}
});

// palm/containers/Toaster.js

enyo.kind({
name: "enyo.Toaster",
kind: enyo.Popup,
className: "enyo-toaster",
published: {
flyInFrom: "bottom"
},
chrome: [ {
name: "animator",
kind: enyo.Animator,
onAnimate: "animate",
onEnd: "finishAnimate"
} ],
create: function() {
this.inherited(arguments), this.flyInFromChanged();
},
flyInFromChanged: function(a) {
this.applyStyle(this.flyInFrom, 0);
},
getAnimator: function() {
return this.$.animator;
},
renderOpen: function() {
this.inherited(arguments), this.showHideMode != "manual" && this.startAnimate(100, 0);
},
renderClose: function() {
this.showHideMode == "auto" && this.startAnimate(0, 100);
},
startAnimate: function(a, b) {
this.hasNode() && (this.$.animator.setNode(this.node), this.$.animator.style = this.node.style), this.$.animator.play(a, b);
},
animate: function(a, b) {
var c = this.domStyles, d = a.style, e = this.flyInFrom == "top" || this.flyInFrom == "bottom" ? "translateY(" : "translateX(";
e += this.flyInFrom == "top" || this.flyInFrom == "left" ? -b : b, e += "%)", c.webkitTransform = e, d && (d.webkitTransform = e);
},
finishAnimate: function(a, b) {
this.isOpen ? (enyo.asyncMethod(this, "afterOpen"), this.$.animator.setNode(null)) : this.hide();
},
isDraggableEvent: function(a) {
var b = a.dispatchTarget;
return b && b.slidingHandler;
},
isHorizontal: function() {
return this.flyInFrom == "right" || this.flyInFrom == "left";
},
dragstartHandler: function(a, b) {
this.isDraggableEvent(b) && (this.dragging = !0, this.dragD0 = 0);
},
dragHandler: function(a, b) {
if (this.dragging) {
var c = this.isHorizontal() ? b.dx : b.dy;
this.dragD = this.dragD0 - c, this.dragD0 = c;
if (this.dragD0 * (this.flyInFrom == "right" || this.flyInFrom == "bottom" ? 1 : -1) > 0) {
var d = "translate3d(" + (this.isHorizontal() ? this.dragD0 + "px,0,0)" : "0," + this.dragD0 + "px,0)");
this.domStyles["-webkit-transform"] = this.node.style.webkitTransform = d;
}
}
},
dragfinishHandler: function(a, b) {
if (this.dragging) {
var c = this.hasNode()["client" + (this.isHorizontal() ? "Width" : "Height")], d = Math.abs(this.dragD0 / c) * 100;
this.setShowHideMode("manual"), this.dragD * (this.flyInFrom == "right" || this.flyInFrom == "bottom" ? 1 : -1) > 0 ? (this.startAnimate(d, 0), this.open()) : (this.startAnimate(d, 100), this.close()), this.setShowHideMode("auto"), this.dragging = !1;
}
}
});

// palm/containers/Dialog.js

enyo.kind({
name: "enyo.Dialog",
kind: enyo.Toaster,
components: [ {
name: "client",
className: "enyo-dialog-inner"
} ],
create: function() {
this.inherited(arguments), this.addClass("enyo-dialog");
}
});

// palm/containers/DialogPrompt.js

enyo.kind({
name: "enyo.DialogPrompt",
kind: enyo.Dialog,
scrim: !0,
published: {
title: "",
message: "",
acceptButtonCaption: enyo._$L("OK"),
cancelButtonCaption: enyo._$L("Cancel")
},
events: {
onAccept: "",
onCancel: ""
},
components: [ {
name: "client",
className: "enyo-dialog-inner",
components: [ {
name: "title",
className: "enyo-dialog-prompt-title"
}, {
className: "enyo-dialog-prompt-content",
components: [ {
name: "message",
className: "enyo-dialog-prompt-message"
}, {
name: "acceptButton",
kind: "Button",
onclick: "acceptClick"
}, {
name: "cancelButton",
kind: "Button",
onclick: "cancelClick"
} ]
} ]
} ],
create: function() {
this.inherited(arguments), this.validateComponents(), this.titleChanged(), this.messageChanged(), this.acceptButtonCaptionChanged(), this.cancelButtonCaptionChanged();
},
open: function(a, b, c, d) {
a && this.setTitle(a), b && this.setMessage(b), c && this.setAcceptButtonCaption(c), d !== undefined && this.setCancelButtonCaption(d), this.inherited(arguments);
},
titleChanged: function() {
this.$.title.setContent(this.title), this.$.title.setShowing(this.title);
},
messageChanged: function() {
this.$.message.setContent(this.message);
},
acceptButtonCaptionChanged: function() {
this.$.acceptButton.setCaption(this.acceptButtonCaption);
},
cancelButtonCaptionChanged: function() {
this.$.cancelButton.setCaption(this.cancelButtonCaption), this.$.cancelButton.setShowing(this.cancelButtonCaption);
},
acceptClick: function() {
this.doAccept(), this.close();
},
cancelClick: function() {
this.doCancel(), this.close();
}
});

// palm/containers/SlidingView.js

/**
A view that slides back and forth and is designed to be a part of a
<a href="#enyo.SlidingPane">SlidingPane</a>.

SlidingView objects have a "dragAnywhere" property, whose default value is true. This allows
the user to drag the view from any point inside the panel that is not already a
draggable region (e.g., a Scroller). If dragAnywhere is set to false, then the view
can still be dragged via any control inside it whose "slidingHandler" property is set to true.

The "peekWidth" property specifies the amount the paneview should be offset from the left
when it is selected. This allows controls on the underlying view object to the left
of the selected one to be partially revealed.

SlidingView has some other published properties that are less frequently used. The "minWidth" 
property specifies a minimum width for view content, and "edgeDragging" lets the user 
drag the view from its left edge. (The default value of edgeDragging is false.)

The last view in a SlidingPane is special, it is resized to fit the available space. 
The onResize event is fired when this occurs.
*/
enyo.kind({
	name: "enyo.SlidingView",
	kind: enyo.Control,
	className: "enyo-sliding-view",
	layoutKind: "VFlexLayout",
	events: {
		onResize: ""
	},
	published: {
		/** Can drag panel from anywhere (note: does not work if there's another drag surface (e.g. scroller)). */
		dragAnywhere: true,
		/** Can drag/toggle by dragging on left edge of sliding panel. */
		edgeDragging: false,
		/** Whether content width should or should not be adjusted based on size changes. */
		fixedWidth: false,
		/** Minimum content width. */
		minWidth: 0,
		/** Amount we should be shifted right to reveal panel underneath us when selected. */
		peekWidth: 0,
		/** Whether or not the view may be dragged right to dismiss it */
		dismissible: false
	},
	//* @protected
	chrome: [
		{name: "shadow", className: "enyo-sliding-view-shadow"},
		{name: "client", className: "enyo-bg", kind: enyo.Control, flex: 1},
		// NOTE: used only as a hidden surface to move sliding from the left edge
		{name: "edgeDragger", slidingHandler: true, kind: enyo.Control, className: "enyo-sliding-view-nub"}
	],
	slidePosition: 0,
	create: function() {
		this.inherited(arguments);
		this.layout = new enyo.VFlexLayout();
		this.edgeDraggingChanged();
		this.minWidthChanged();
	},
	layoutKindChanged: function() {
		this.$.client.setLayoutKind(this.layoutKind);
	},
	edgeDraggingChanged: function() {
		this.$.edgeDragger.setShowing(this.edgeDragging);
	},
	// siblings
	findSiblings: function() {
		return this.pane.views;
	},
	getPreviousSibling: function() {
		return this.findSiblings()[this.index-1];
	},
	getNextSibling: function() {
		return this.findSiblings()[this.index+1];
	},
	getFirstSibling: function() {
		var s = this.findSiblings();
		return s[0];
	},
	getLastSibling: function() {
		var s = this.findSiblings();
		return s[s.length-1];
	},
	getLastShowingSibling: function() {
		var sibs = this.findSiblings();
		for (var i=0, s; s=sibs[i]; i++) {
			if (!s.showing) {
				return sibs[Math.max(0, i-1)];
			}
		}
		return sibs[i-1];
	},
	// selection
	select: function() {
		this.pane.selectView(this);
	},
	selectPrevious: function() {
		enyo.call(this.getPreviousSibling(), "select");
	},
	selectNext: function() {
		enyo.call(this.getNextSibling(), "select");
	},
	toggleSelected: function() {
		if (this == this.pane.view) {
			this.selectPrevious();
		} else {
			this.select();
		}
	},
	showingChanged: function(inOldValue) {
		if (!this.hasNode()) {
			this.inherited(arguments);
		} else if (!this.pane.dragging && (inOldValue != this.showing)) {
			this.dispatch(this.owner, this.showing ? this.onShow : this.onHide);
			this.pane.stopAnimation();
			if (this.showing) {
				this.inherited(arguments);
				this.pane.validateViewSizes();
				this.applySlideToNode(this.calcSlideHidden());
			}
			this.overSliding = true;
			this.pane.playAnimation(this);
		}
	},
	// sliding calculations
	calcSlide: function() {
		var i = this.index;
		var si=this.pane.view?this.pane.view.index:0;
		var state = this.shouldSlideHidden() ? "Hidden" : (i == si ? "Selected" : (i < si ? "Before" : "After"));
		return this["calcSlide" + state]();
	},
	// FIXME: re-consider offset caching, pita: required to reset on resize.
	getLeftOffset: function() {
		if (this.hasNode()) {
			this._offset = undefined;
			return this._offset !== undefined ? this._offset : (this._offset = this.node.offsetLeft);
		}
		return 0;
	},
	calcSlideMin: function() {
		var x = this.getLeftOffset();
		return this.peekWidth - x;
	},
	calcSlideMax: function() {
		var c = this.getPreviousSibling();
		var x = (c && c.slidePosition) || 0;
		//this.log(this.id, x);
		return x;
	},
	// before selected
	calcSlideBefore: function() {
		var m = this.calcSlideMin();
		if (this.pane.isAnimating() || this.pane.dragging) {
			var c = this.getNextSibling();
			if (this.hasNode() && c) {
				return Math.max(m, c.slidePosition);
			}
		}
		return m;
	},
	calcSlideSelected: function() {
		return this.calcSlideMin();
	},
	// after selected
	calcSlideAfter: function() {
		if (this.pane.isAnimating() || this.pane.dragging) {
			return this.calcSlideMax();
		} else {
			var s = this.pane.view;
			return s ? s.calcSlideMin() : 0;
		}
	},
	calcSlideHidden: function() {
		var x = this.hasNode() && this.parent.hasNode() ? this.parent.node.offsetWidth - this.getLeftOffset() : 0;
		//this.log(this.slidePosition, x);
		return x;
	},
	shouldSlideHidden: function() {
		var p = this;
		do {
			if (!p.showing) {
				return true;
			}
		} while (p = p.getPreviousSibling());
	},
	// movement
	// move this sliding and validate next.
	move: function(inSlide) {
		this.applySlideToNode(inSlide);
		// validate next sibling...
		var c = this.getNextSibling();
		if (c) {
			c.validateSlide();
		}
	},
	applySlideToNode: function(inSlide) {
		if (inSlide != this.slidePosition && this.index) {
			this.lastSlidePosition = this.slidePosition;
			this.slidePosition = inSlide;
			if (this.hasNode()) {
				//this.log(this.id, inSlide);
				var t = inSlide !== null ? "translate3d(" + inSlide + "px,0,0)" : "";
				this.domStyles["transform"]=this.node.style.transform=t;
				this.domStyles["-webkit-transform"]=this.node.style.webkitTransform=t;
			}
		}
	},
	// move to our calculated position
	validateSlide: function() {
		this.move(this.calcSlide());
	},
	// move all before this index to calculated position
	validateSlideBefore: function() {
		var s = this.getFirstSibling();
		while (s) {
			if (s.index != this.index) {
				s.applySlideToNode(s.calcSlide());
				s = s.getNextSibling();
			} else {
				break;
			}
		}
	},
	// animation
	canAnimate: function() {
		return (this.index != 0 && this.slidePosition != this.calcSlide());
	},
	// move this, then slide each previous and force before mode.
	animateMove: function(inSlide, inOverSliding) {
		this.move(inSlide);
		if (!inOverSliding) {
			var p = this.getPreviousSibling();
			while (p) {
				p.applySlideToNode(p.calcSlideBefore());
				p = p.getPreviousSibling();
			}
		}
	},
	// dragging
	dragstartHandler: function(inSender, e) {
		e.sliding = this;
	},
	isDraggableEvent: function(inEvent) {
		var target=inEvent.target;
		if(target&&target.closest&&target.closest("input,textarea,select,button,a[href],[contenteditable=true]"))return false;
		return this.findSlidingHandler(inEvent.dispatchTarget)||this.dragAnywhere;
	},
	findSlidingHandler: function(inControl) {
		var c = inControl;
		while (c && c.isDescendantOf(this)) {
			if (c.slidingHandler === false) {
				return;
			}
			if (c.slidingHandler) {
				return c;
			}
			c = c.parent;
		}
	},
	canDrag: function(inDelta) {
		this.dragMin = this.calcSlideMin();
		this.dragMax = this.calcSlideMax();
		//
		var i = this.index;
		var si=this.pane.view?this.pane.view.index:0;
		// first index not draggable
		if (i && this.showing && i >= si) {
			var x = this.slidePosition + inDelta;
			var c = this.dragMax != this.dragMin && (x >= this.dragMin && x <= this.dragMax);
			return c;
		}
	},
	isAtDragMax: function() {
		return this.slidePosition == this.dragMax;
	},
	isAtDragMin: function() {
		return this.slidePosition == this.dragMin;
	},
	isAtDragBoundary: function() {
		return this.isAtDragMax() || this.isAtDragMin();
	},
	beginDrag: function(e, inDx) {
		this.validateSlideBefore();
		this.lastDragDx = e.dx;
		this.dragStart = this.slidePosition - inDx;
	},
	isMovingToSelect: function() {
		return this.slidePosition < this.lastSlidePosition;
	},
	drag: function(e) {
		// bail if we are waiting for an animation or not moving
		var x0 = e.dx + this.dragStart;
		if (this.pendingDragMove || (x0 == this.slidePosition)) {
			return;
		}
		this.shouldDragSelect = x0 < this.slidePosition;
		// if out of bounds, return boundary info
		if ((x0 < this.dragMin) || (x0 > this.dragMax && !this.overSliding) || (x0 < this.dragMax && this.overSliding)) {
			return {select: this.getDragSelect()};
		} else {
			// based on HI request, add extra "friction" to drag when overSliding.
			if (this.overSliding && !this.dismissible) {
				// diminimish the user's drag to 1/4 strength
				var ldx = this.lastDragDx || 0;
				x0 = (e.dx - ldx) / 4 + this.slidePosition;
			}
			this.lastDragDx =  e.dx;
			var x = Math.max(this.dragMin, Math.min(x0, this.overSliding ? 1e9 : this.dragMax));
			this.pendingDragMove = this._drag(x);
		}
	},
	_drag: function(inX) {
		this.move(inX);
		this.pendingDragMove = null;
	},
	dragFinish: function() {
		return {select: this.getDragSelect()};
	},
	getDragSelect: function() {
		if (this.shouldDragSelect && !this.overSliding) {
			return this;
		} else {
			// select previous sibling if it is out of position or first
			var p = this.getPreviousSibling();
			return p && ((p.slidePosition < p.calcSlideMax()) || (p.index == 0)) ? p : null;
		}
	},
	// sizing
	// don't auto-adjust width if fixedWidth is true
	fixedWidthChanged: function() {
		if (this.fixedWidth) {
			this.applySize();
		}
	},
	minWidthChanged: function() {
		this.$.client.applyStyle("min-width", this.minWidth || null);
	},
	applySize: function(inSuggestFit, inStopResizePropagation) {
		var w;
		if (inSuggestFit && !this.fixedWidth) {
			w = this.calcFitWidth();
		} else if (this.$.client.domStyles.width) {
			w = null;
		}
		if (w !== undefined) {
			w = (w ? w + "px" : null);
			// apply fast-like
			if (this.$.client.hasNode()) {
				this.$.client.domStyles.width = this.$.client.node.style.width = w;
				if (!inStopResizePropagation) {
					this.doResize(w);
					this.broadcastToControls("resize");
				}
			}
		}
	},
	calcFitWidth: function() {
		var w = null;
		if (this.hasNode() && this.$.client.hasNode()) {
			var pw = this.parent.getBounds().width;
			var l = this.getLeftOffset();
			var s = Math.min(this.slidePosition || 0, 0);
			w = Math.max(0, Math.min(pw, pw - l - s));
		}
		return w;
	},
	clickHandler: function(inSender, inEvent) {
		var r;
		if (this.findSlidingHandler(inEvent.dispatchTarget)) {
			this.toggleSelected();
			r = true;
		}
		return this.doClick(inEvent) || r;
	},
	setShadowShowing: function(inShow) {
		this.$.shadow.setShowing(inShow);
	}
});

// palm/containers/SlidingPane.js

/**
A control designed to present a horizontal layout of
<a href="#enyo.SlidingView">SlidingView</a> controls,
which are panel controls that can slide one on top of another. The user can 
drag the views left and right and they'll stay connected. If a view is moved 
to the far left, it will cover any views to the left of it.

SlidingViews can have explicit width or be flexed. In either case, they are displayed
in SlidingPane's client region, which is an HFlexBox. The view on the far 
right is special--it will always behave as flexed unless its fixedWidth property is set to true.

SlidingPane exposes the same selection methods as <a href="#enyo.Pane">Pane</a>. 
The selected view is the one displayed at the far left of the group. 

SlidingGroup also has two layout modes--the normal layout, in which views
are placed left-to-right, and a narrow layout, in which views are stacked,
taking up the entire width of the SlidingPane. A SlidingPane can automatically
toggle between these layouts if its resize method is hooked up to respond to window 
resizing. The "wideWidth" property has a default value of 500 and is the pivot point
between the two layouts.

Here's an example:

	{kind: "SlidingPane", flex: 1, components: [
		{name: "left", width: "320px"},
		{name: "middle", width: "320px", peekWidth: 68},
		{name: "right", flex: 1, onResize: "slidingResize"}
	]}

*/
enyo.kind({
	name: "enyo.SlidingPane",
	kind: enyo.Pane,
	published: {
		multiView: true,
		multiViewMinWidth: 500,
		canAnimate: true,
		dismissDistance: 100
	},
	className: "enyo-sliding-pane",
	events: {
		onSlideComplete: ""
	},
	layoutKind: "",
	defaultKind: "SlidingView",
	//* @protected
	chrome: [
		{kind: "Animator", duration: 700, onAnimate: "animationStep", onStop: "slideComplete"},
		{name: "client", flex: 1, kind: enyo.Control, className: "enyo-view enyo-sliding-pane-client", layoutKind: "HFlexLayout"}
	],
	constructor: function() {
		this.inherited(arguments);
		this.slidingCache = new Map();
	},
	create: function() {
		this.inherited(arguments);
		this.multiViewChanged();
		this.selectViewImmediate(this.view);
	},
	rendered: function() {
		this.inherited(arguments);
		this.resize();
	},
	// avoid pane flow mechanism which hides unselected views
	flow: function() {
		enyo.Control.prototype.flow.call(this);
	},
	controlIsView: function(inControl) {
		return this.inherited(arguments) && (inControl instanceof enyo.SlidingView);
	},
	// maintain an explicit list of Sliding controls to manipulate
	addView: function(inControl) {
		this.inherited(arguments);
		inControl.pane = this;
		this.indexViews();
	},
	removeView: function(inControl) {
		this.inherited(arguments);
		this.slidingCache.delete(inControl);
		this.indexViews();
	},
	// optimization, store index on views as this info is needed during animation
	indexViews: function() {
		for (var i=0, s; s=this.views[i]; i++) {
			s.index = i;
		}
	},
	getAnimator: function() {
		return this.$.animator;
	},
	selectViewImmediate: function(inSelected) {
		var ca = this.canAnimate;
		this.canAnimate = false;
		this.selectView(inSelected, true);
		this.canAnimate = ca;
	},
	_selectView: function(inView) {
		this.lastView = this.view;
		this.view = inView;
		if (!this.dragging) {
			this.animateSelected();
		}
	},
	reallySelectView: function(inView) {
		// if view is re-selected, make sure to try moving it
		if (inView == this.view) {
			if (!this.dragging) {
				this.animateSelected();
			}
		} else {
			this.inherited(arguments);
		}
	},
	// animation
	animateSelected: function() {
		var s = this.findAnimateable(this.view);
		if (s) {
			if (this.canAnimate) {
				this.playAnimation(s);
			} else {
				this.validateViews();
			}
		} else {
			this.slideComplete();
		}
	},
	animateOverSlide: function(inOverSlide) {
		if (this.canAnimate && inOverSlide) {
			inOverSlide.validateSlideBefore();
			this.playAnimation(inOverSlide);
		} else {
			this.validateViews();
		}
	},
	slideComplete: function() {
		this.validateViewSizes();
		this.resetOverSliding();
		this.doSlideComplete(this.view);
	},
	findAnimateable: function(inSliding) {
		if (!inSliding) return null;
		if (inSliding.canAnimate()) {
			return inSliding;
		} else {
			var n = this.view.getLastShowingSibling();
			return n && n.canAnimate() ? n : null;
		}
	},
	playAnimation: function(inSliding) {
		var s = inSliding;
		this.$.animator.sliding = s;
		this.$.animator.play(s.slidePosition, s.calcSlide());
	},
	stopAnimation: function() {
		this.$.animator.stop();
	},
	animationStep: function(inSender, inValue) {
		var v = Math.round(inValue);
		inSender.sliding.animateMove(v, inSender.sliding.overSliding);
	},
	isAnimating: function() {
		return this.$.animator.isAnimating();
	},
	// dragging
	dragstartHandler: function(inSender, inEvent) {
		if (inEvent.sliding) {
			var s = this.dragStartSliding = inEvent.sliding;
			var d = s && s.isDraggableEvent(inEvent) && this.findDraggable(inEvent.dx);
			//this.log(d ? d.id : "nothing to drag");
			this.dx0 = 0;
			if (d) {
				this.stopAnimation();
				this.dragSliding(d, inEvent, 0);
				return true;
			}
		}
	},
	findDraggable: function(inDx) {
		this.resetOverSliding();
		var c = this.dragStartSliding.index;
		for (var i=0, s$=this.views, s; (i <= c) && (s=s$[i]); i++) {
			if (s.canDrag(inDx)) {
				return s;
			}
		}
		// default to slide initially dragged slider, in overSliding mode.
		this.dragStartSliding.overSliding = (this.dragStartSliding.slidePosition + inDx >= 0);
		return this.dragStartSliding;
	},
	dragSliding: function(inSliding, inEvent, inX) {
		this.dragging = inSliding;
		this.dragging.beginDrag(inEvent, inX);
	},
	dragHandler: function(inSender, inEvent) {
		var s = this.dragging;
		if (s) {
			var b = s.drag(inEvent);
			// if at a drag boundary
			if (b) {
				if (b.select) {
					this.selectView(b.select, true);
				}
				var dx = inEvent.dx - this.dx0;
				// ensure some change
				var dx = dx || (s.isMovingToSelect() ? -1 : 1);
				var nd = this.findDraggable(dx);
				/*
				this.log("boundary, select", inEvent.dx, b.select ? b.select.id : "none", "next:", nd ? nd.id : "none", 
					"is overSliding", nd.overSliding);
				*/
				if (nd) {
					this.dragSliding(nd, inEvent, inEvent.dx);
				}
			}
		}
		this.dx0 = inEvent.dx;
	},
	dragfinishHandler: function(inSender, inEvent) {
		if (this.dragging) {
			var b = this.dragging.dragFinish(inEvent);
			var d = this.dragStartSliding;
			inEvent.preventClick();
			this.dragging = null;
			if (b) {
				// if slide is past threshold, hide!
				if (d.slidePosition > this.dismissDistance && d.dismissible) {
					d.setShowing(false);
				// if we have a view to select, do it
				} else if (b.select) {
					this.selectView(b.select, true);
				// otherwise assume we animate from overscroll
				} else {
					this.animateOverSlide(d);
				}
			}
		}
	},
	// resizing and "layout modes"
	// event handler for resize; if we're the root component, we'll automatically resize
	resizeHandler: function() {
		if (this.getBounds().height) {
			this.resize(true);
			this.inherited(arguments);
		}
	},
	// if we're not the root component, this method can be hooked to a resizeHandler
	resize: function(inStopPropagation) {
		// if no layout change, make sure to validate to ensure proper sizing
		// otherwise apply layout change
		var bounds=this.getBounds(), width=bounds&&bounds.width||window.innerWidth;
		var multiView=this.multiViewMinWidth>0&&width>this.multiViewMinWidth;
		this.setMultiView(multiView);
		this.validateViews(inStopPropagation);
	},
	//* @protected
	multiViewChanged: function(inLastMultiView) {
		if (this.multiView != inLastMultiView) {
			this[this.multiView ? "applyMultiViewLayout" : "applySingleViewLayout"]();
			this.validateViews();
		}
	},
	// FIXME: we should have layoutKinds for these layouts.
	applyMultiViewLayout: function() {
		for (var i=0, v; v=this.views[i]; i++) this.uncacheSliding(v);
		this.reflowSlidingViews();
		this.notifySlidingResize();
	},
	applySingleViewLayout: function() {
		for (var i=0, v; v=this.views[i]; i++) {
			this.cacheSliding(v);
			// Change all view state before notifying nested controls. Calling
			// setFixedWidth here would broadcast with the old wide geometry.
			v.fixedWidth = true;
			v.peekWidth = 0;
			v.flex = 0;
			v.domStyles.width = "100.0%"; // not the legacy implicit-flex sentinel
		}
		this.reflowSlidingViews();
		for (var i=0, v; v=this.views[i]; i++) v.applySize(false, true);
		this.notifySlidingResize();
	},
	reflowSlidingViews: function() {
		this.$.client.flow();
		// flow() only updates style maps for its children.
		for (var i=0, v; v=this.views[i]; i++) if (v.hasNode()) v.domStylesChanged();
	},
	notifySlidingResize: function() {
		// Complete positioning/measurement as a single transaction before
		// descendants (especially VirtualList) measure themselves.
		this.validateViewPositions();
		this.validateViewSizes(true);
		for (var i=0, v; v=this.views[i]; i++) {
			if (v.hasNode()) {
				v.doResize(v.$.client.domStyles.width || null);
				v.broadcastToControls("resize");
			}
		}
	},
	cacheSliding: function(inSliding) {
		if (this.slidingCache.has(inSliding)) return;
		this.slidingCache.set(inSliding, {
			flex: inSliding.flex,
			width: inSliding._enyoAutoFlexExtent && inSliding._enyoAutoFlexExtent.width && inSliding.domStyles.width === "0px" ? null : inSliding.domStyles.width,
			peekWidth: inSliding.peekWidth,
			fixedWidth: inSliding.fixedWidth
		});
	},
	uncacheSliding: function(inSliding) {
		var s = this.slidingCache.get(inSliding);
		if (s) {
			this.slidingCache.delete(inSliding);
			inSliding.flex = s.flex;
			inSliding.peekWidth = s.peekWidth;
			inSliding.fixedWidth = s.fixedWidth;
			inSliding.domStyles.width = s.width;
		}
	},
	validateViews: function(inStopResizePropagation) {
		this.validateViewPositions();
		this.resetOverSliding();
		if (inStopResizePropagation) {
			this.validateViewSizes(inStopResizePropagation);
		} else {
			enyo.job(this.id + ":resize", enyo.bind(this, "validateViewSizes", inStopResizePropagation), 10);
		}
	},
	validateViewPositions: function() {
		var s = this.view && this.view.getFirstSibling() || this.view;
		if (s) {
			s.validateSlide();
		}
	},
	validateViewSizes: function(inStopResizePropagation) {
		var s = this.view && this.view.getLastShowingSibling();
		for (var i=0, v; v=this.views[i]; i++) {
			v.applySize(v == s, inStopResizePropagation);
		}
	},
	resetOverSliding: function() {
		for (var i=0, v; v=this.views[i]; i++) {
			v.overSliding = false;
		}
	}
});

// palm/services/PalmService.js

enyo.kind({
name: "enyo.PalmService",
kind: enyo.Service,
published: {
method: "",
subscribe: null,
resubscribe: !1,
params: null
},
requestKind: "PalmService.Request",
create: function() {
this.params = {}, this.inherited(arguments);
},
importProps: function(a) {
this.inherited(arguments), this.method = this.method || this.name;
},
makeRequestProps: function(a) {
var b = this.inherited(arguments), c = {
service: this.service,
method: this.method,
resubscribe: this.resubscribe
};
return b = enyo.mixin(c, b), this.subscribe && (b.params.subscribe = !0, b.subscribe = !0), b;
}
}), enyo.kind({
name: "enyo.PalmService.Request",
kind: enyo.Request,
resubscribeDelay: 1e4,
initComponents: function() {
this.createBridge(), this.inherited(arguments);
},
createBridge: function() {
this.bridge = new PalmServiceBridge, this.bridge.onservicecallback = this.clientCallback = enyo.bind(this, "receive");
},
call: function() {
var a = this.params || {};
this.json = enyo.isString(a) ? a : enyo.json.stringify(a);
var b = this.service.charAt(this.service.length - 1) === "/" ? "" : "/";
this.bridge.call(this.service + b + this.method, this.json);
},
destroy: function() {
enyo.job.stop(this.resubscribeJob), this.bridge.cancel(), this.inherited(arguments);
},
setResponse: function(a) {
try {
this.response = enyo.isString(a) ? enyo.json.parse(a) : a;
} catch (b) {
this.warn("Failed to convert response from JSON:", b, "for response: [" + a + "]"), this.response = null;
}
},
isFailure: function(a) {
return !this.response || this.response.errorCode || this.response.returnValue === !1;
},
failure: function() {
this.inherited(arguments), this.resubscribe && this.subscribe && (this.resubscribeJob = this.id + "resubscribe", enyo.job(this.resubscribeJob, enyo.bind(this, "reCall"), this.resubscribeDelay));
},
reCall: function() {
this.call();
},
finish: function() {
this.subscribe || this.destroy();
}
});

// palm/services/PalmServices.js

enyo.palmServices = {
system: "palm://com.palm.systemservice/",
telephony: "palm://com.palm.telephony/",
database: "palm://com.palm.db/",
application: "palm://com.palm.applicationManager/",
accounts: "palm://com.palm.service.accounts/",
downloads: "palm://com.palm.downloadmanager/",
signal: "palm://com.palm.bus/signal/",
connection: "palm://com.palm.connectionmanager/",
display: "palm://com.palm.display/",
location: "palm://com.palm.location/",
payment: "palm://com.palm.service.payment",
crypto: "palm://com.palm.keymanager",
keys: "palm://com.palm.keys/",
mediaPermissions: "palm://com.palm.mediapermissions/",
power: "palm://com.palm.power/",
printer: "palm://com.palm.printmgr/",
properties: "palm://com.palm.preferences/systemProperties/",
sound: "palm://com.palm.audio/systemsounds/",
zeroconf: "palm://com.palm.zeroconf/",
bluetooth: "palm://com.palm.bluetooth/",
bluetoothSPP: "palm://com.palm.service.bluetooth.spp/",
alarm: "palm://com.palm.power/timeout/",
activity: "palm://com.palm.activitymanager/"
};

// palm/services/SystemService.js

enyo.kind({
name: "enyo.SystemService",
kind: enyo.PalmService,
service: enyo.palmServices.system
});

// palm/services/DbService.js

enyo.kind({
name: "enyo.DbService",
kind: enyo.PalmService,
requestKind: "DbService.Request",
published: {
dbKind: "",
reCallWatches: !1,
resubscribe: !0
},
events: {
onWatch: ""
},
methodHandlers: {
putKind: "putKind",
delKind: "delKind",
find: "findOrSearch",
search: "findOrSearch",
delByQuery: "delByQuery"
},
service: enyo.palmServices.database,
importProps: function(a) {
this.inherited(arguments), this.dbKind = this.dbKind || this.masterService.dbKind;
},
call: function(a, b) {
return b = b || {}, b.dbKind = b.dbKind || this.dbKind || this.masterService.dbKind, this.inherited(arguments, [ a, b ]);
},
makeRequestProps: function(a) {
var b = this.inherited(arguments);
delete b.params.subscribe;
var c = {
onWatch: this.onWatch
};
return enyo.mixin(c, b);
},
putKind: function(a) {
var b = {
id: a.dbKind
};
return a.params = enyo.mixin(b, a.params), this.request(a);
},
delKind: function(a) {
return a.params = {
id: a.dbKind
}, this.request(a);
},
findOrSearch: function(a) {
var b = {};
if (a.subscribe === !0 || a.subscribe === !1) b.watch = a.subscribe; else if (this.subscribe === !0 || this.subscribe === !1) b.watch = this.subscribe;
b = enyo.mixin(b, a.params);
var c = {
from: a.dbKind
};
return b.query = enyo.mixin(c, b.query), a.params = b, this.request(a);
},
delByQuery: function(a) {
a.method = "del";
var b = a.params = a.params || {};
return b.query = enyo.mixin({
from: a.dbKind
}, b.query || {}), this.request(a);
},
responseWatch: function(a) {
this.reCallWatches && enyo.call(a, "reCall"), this.dispatch(this.owner, a.onWatch, [ a.response, a ]);
}
}), enyo.kind({
name: "enyo.DbService.Request",
kind: enyo.PalmService.Request,
events: {
onRequestWatch: "responseWatch"
},
isWatch: function(a) {
return a && a.fired;
},
processResponse: function() {
this.isWatch(this.response) ? this.doRequestWatch(this.response) : this.inherited(arguments);
}
});

// palm/services/TempDbService.js

enyo.kind({
name: "enyo.TempDbService",
kind: enyo.DbService,
service: "palm://com.palm.tempdb/"
});

// palm/services/MockPalmService.js

enyo.kind({
name: "enyo.PalmService.MockRequest",
kind: enyo.WebService.Request,
handleAs: "json",
call: function() {
"mockDataProvider" in this.owner ? this.url = this.owner.mockDataProvider(this) : this.url = "mock/" + this.owner.id + ".json", enyo.xhr.request({
url: this.url,
method: "GET",
callback: enyo.hitch(this, "receive")
});
},
isFailure: function() {
return this.response || (this.response = {
returnValue: !1,
errorText: "Expected mock response at: " + this.url
}, this.log(this.response.errorText)), !this.response.returnValue;
}
}), window.PalmSystem || (enyo.PalmService.prototype.requestKind = "PalmService.MockRequest", enyo.DbService.prototype.requestKind = "PalmService.MockRequest");

// palm/services/bridge/WebosConnect.js

enyo.kind({
name: "enyo.WebosConnect",
kind: enyo.Component,
statics: {
deviceId: null,
windowLoaded: function() {
enyo.WebosConnect.windowLoaded = !0, enyo.WebosConnect.required && enyo.WebosConnect.requireApplet();
},
requireApplet: function() {
if (enyo.WebosConnect.applet) return !0;
enyo.WebosConnect.windowLoaded ? enyo.WebosConnect.renderApplet() : enyo.WebosConnect.required = !0;
},
appletReady: function() {
return enyo.WebosConnect.requireApplet() && enyo.WebosConnect.applet.executeNovacomCommand;
},
renderApplet: function() {
var a = enyo.path.rewrite("$palm-services-bridge/webOSconnect_1_3.jar"), b = document.createElement("applet");
return b.setAttribute("id", "webosconnect"), b.setAttribute("code", "com.palm.webos.connect.DeviceConnection"), b.setAttribute("archive", a), b.setAttribute("mayscript", "true"), b.style.visibility = "hidden", document.body.appendChild(b), enyo.WebosConnect.applet = b;
}
},
create: function() {
this.flushId = Math.random(), this.queue = [], this.inherited(arguments);
},
execute: function(a, b, c) {
this.isReady() ? this.executeNovacomCommand(a, b, c) : this.defer([ a, b, c ]);
},
defer: function(a) {
this.queue.push(a);
},
isReady: function() {
if (enyo.WebosConnect.appletReady()) return !0;
enyo.job(this.flushId, enyo.bind(this, "flush"), 1e3);
},
flush: function() {
if (this.isReady()) {
this.log("successful");
while (this.queue.length) {
var a = this.queue.shift();
this.executeNovacomCommand.apply(this, a);
}
}
},
executeNovacomCommand: function(a, b, c) {
try {
return enyo.WebosConnect.applet.executeNovacomCommand(enyo.WebosConnect.deviceId, a, b, c);
} catch (d) {
console.warn("WebosConnect.execute: service bridge threw an exception: ", d);
var e = b;
return e && window[e] && window[e]('{"returnValue": false, "errorText": "' + d + '"}\n'), null;
}
},
putFile: function(a, b) {
enyo.WebosConnect.applet.putFile(enyo.WebosConnect.deviceId, a, b);
},
getFile: function(a, b) {
this.log(enyo.WebosConnect.applet.getFile, enyo.WebosConnect.deviceId, a, b), enyo.WebosConnect.applet.getFile(enyo.WebosConnect.deviceId, a, b);
}
}), window.PalmSystem || window.addEventListener("load", enyo.WebosConnect.windowLoaded, !1);

// palm/services/bridge/WebOsPalmServiceBridge.js

enyo.kind({
name: "enyo.WebOsPalmServiceBridge",
kind: enyo.Component,
components: [ {
kind: "WebosConnect"
} ],
events: {
onData: ""
},
statics: {
deviceId: null,
spoofId: "com.palm.configurator"
},
create: function() {
this.inherited(arguments), this.createCallbacks();
},
destroy: function() {
this.connection && (this.log("disconnected a connection: ", this.connection), this.connection.disconnect()), this.destroyCallbacks(), delete this.connection;
},
cancel: function() {
this.destroy();
},
createCallbacks: function() {
this.gotDataFnName = this.id + "_gotData", window[this.gotDataFnName] = enyo.bind(this, "gotData"), this.disconnectFnName = this.id + "_gotDisconnect", window[this.disconnectFnName] = enyo.bind(this, "gotDisconnect");
},
destroyCallbacks: function() {
delete window[this.gotDataFnName], delete window[this.disconnectFnName];
},
call: function(a, b) {
this.log(a);
var c = b.replace(/ /g, "\\ "), d = "/usr/bin/luna-send";
return d += " -a " + enyo.WebOsPalmServiceBridge.spoofId, d += " -i", d += " " + a, d += " " + c, d += "\n", this.execute(d);
},
execute: function(a) {
return this.data = "", this.connection = this.$.webosConnect.execute(a, this.gotDataFnName, this.disconnectFnName), this.connection;
},
gotData: function(a) {
var b = String(a);
this.data += b;
if (b.charCodeAt(b.length - 1) == 10) {
var c = this.data;
this.data = "", enyo.asyncMethod(this, "doData", c);
}
},
gotDisconnect: function() {}
}), enyo.kind({
name: "enyo.PalmService.WebosRequest",
kind: enyo.DbService.Request,
createBridge: function() {
this.bridge = new enyo.WebOsPalmServiceBridge({
owner: this,
onData: "webosData"
});
},
webosData: function(a, b) {
this.receive(b);
}
}), !window.PalmSystem && !enyo.args.nobridge && (enyo.PalmService.prototype.requestKind = "PalmService.WebosRequest", enyo.DbService.prototype.requestKind = "PalmService.WebosRequest");

// palm/list/VirtualScroller.js

enyo.kind({
name: "enyo.VirtualScroller",
kind: enyo.DragScroller,
events: {
onScroll: ""
},
published: {
accelerated: !0
},
className: "enyo-virtual-scroller",
tools: [ {
name: "scroll",
kind: "ScrollStrategy",
topBoundary: 1e9,
bottomBoundary: -1e9
} ],
chrome: [ {
className: "enyo-fit",
components: [ {
name: "content",
height: "2048px"
} ]
} ],
top: 0,
bottom: -1,
pageTop: 0,
pageOffset: 0,
contentHeight: 0,
constructor: function() {
this.heights = [], this.inherited(arguments);
},
create: function() {
this.inherited(arguments), this.acceleratedChanged();
},
rendered: function() {
this.inherited(arguments), this.measure(), this.$.scroll.animate(), this.updatePages();
},
acceleratedChanged: function() {
var a = this.pageTop;
this.pageTop = 0, this.effectScroll && this.effectScroll(), this.pageTop = a, this.effectScroll = this.accelerated ? this.effectScrollAccelerated : this.effectScrollNonAccelerated, this.$.content.applyStyle("margin", this.accelerated ? null : "900px 0"), this.$.content.addRemoveClass("enyo-accel-children", this.accelerated), this.effectScroll();
},
measure: function() {
this.viewNode = this.hasNode(), this.viewNode && (this.viewHeight = this.viewNode.clientHeight);
},
start: function() {
this.$.scroll.start();
},
adjustTop: function(a) {},
adjustBottom: function(a) {},
unshiftPage: function() {
var a = this.top - 1;
if (this.adjustTop(a) === !1) return !1;
this.top = a;
},
shiftPage: function() {
this.adjustTop(++this.top);
},
pushPage: function() {
var a = this.bottom + 1;
if (this.adjustBottom(a) === !1) return !1;
this.bottom = a;
},
popPage: function() {
this.adjustBottom(--this.bottom);
},
pushPages: function() {
while (this.contentHeight + this.pageTop < this.viewHeight) {
if (this.pushPage() === !1) {
this.$.scroll.bottomBoundary = Math.min(-this.contentHeight + this.pageOffset + this.viewHeight, -1);
break;
}
this.contentHeight += this.heights[this.bottom] || 0;
}
},
popPages: function() {
var a = this.heights[this.bottom];
while (a !== undefined && this.bottom && this.contentHeight + this.pageTop - a > this.viewHeight) this.popPage(), this.contentHeight -= a, a = this.heights[this.bottom];
},
shiftPages: function() {
var a = this.heights[this.top];
while (a !== undefined && a < -this.pageTop) this.pageOffset -= a, this.pageTop += a, this.contentHeight -= a, this.shiftPage(), a = this.heights[this.top];
},
unshiftPages: function() {
while (this.pageTop > 0) {
if (this.unshiftPage() === !1) {
this.$.scroll.topBoundary = this.pageOffset, this.$.scroll.bottomBoundary = -9e9;
break;
}
var a = this.heights[this.top];
if (a === undefined) {
this.top++;
return;
}
this.contentHeight += a, this.pageOffset += a, this.pageTop -= a;
}
},
updatePages: function() {
if (!this.viewNode) return;
this.viewHeight = this.viewNode.clientHeight;
if (this.viewHeight <= 0) return;
var a = this.$.scroll;
a.topBoundary = 9e9, a.bottomBoundary = -9e9, this.pushPages(), this.popPages(), this.unshiftPages(), this.shiftPages(), this.effectScroll();
},
scroll: function() {
var a = Math.round(this.$.scroll.y) - this.pageOffset;
if (a == this.pageTop) return;
this.pageTop = a, this.updatePages(), this.doScroll();
},
effectScrollNonAccelerated: function() {
this.hasNode() && (this.node.scrollTop = 900 - this.pageTop);
},
effectScrollAccelerated: function() {
var a = this.$.content.hasNode();
a && (a.style.webkitTransform = "translate3d(0," + this.pageTop + "px,0)");
}
});

// palm/list/Buffer.js

enyo.kind({
name: "enyo.Buffer",
kind: enyo.Component,
events: {
onAcquirePage: "",
onDiscardPage: ""
},
top: 0,
bottom: -1,
margin: 0,
overbuffer: 0,
firstPage: null,
lastPage: null,
acquirePage: function(a) {
return this.doAcquirePage(a);
},
discardPage: function(a) {
return this.doDiscardPage(a);
},
flush: function() {
while (this.bottom >= this.top) this.pop();
},
adjustTop: function(a) {
this.specTop = a;
var b = a - this.overbuffer;
if (b >= this.top && b <= this.top + this.margin && b <= this.bottom) return;
var c = b - this.margin;
while (this.top < c) this.shift();
while (this.top > b) if (this.unshift() === !1) return this.firstPage = this.top, this.top <= a && this.bottom >= a;
},
adjustBottom: function(a) {
this.specBottom = a;
var b = a + this.overbuffer;
if (b >= this.bottom - this.margin && b <= this.bottom) return;
var c = b + this.margin;
while (this.bottom > c) this.pop();
while (this.bottom < b) if (this.push() === !1) return this.lastPage = this.bottom, this.bottom >= a;
},
shift: function() {
this.discardPage(this.top++);
},
unshift: function() {
if (this.acquirePage(this.top - 1) === !1) return !1;
this.top--;
},
push: function() {
if (this.acquirePage(this.bottom + 1) === !1) return !1;
this.bottom++;
},
pop: function() {
this.discardPage(this.bottom--);
},
refresh: function() {
for (var a = this.top; a <= this.bottom; a++) this.acquirePage(a);
}
}), enyo.kind({
name: "enyo.BufferView",
kind: enyo.Control,
style: "font-size: 0.7em; border: 1px solid black;",
chrome: [ {
name: "bufferName",
content: "Buffer",
style: "border-bottom: 1px dotted black; padding: 2px;"
}, {
name: "first",
content: "0",
style: "color: green; padding: 2px;"
} ],
update: function(a) {
this.$.bufferName.setContent(a.name), this.$.first.setContent(a.top + " (" + (a.specTop || "n/a") + ") - " + a.bottom + " (" + (a.specBottom || "n/a") + ")");
}
});

// palm/list/DisplayBuffer.js

enyo.kind({
name: "enyo.DisplayBuffer",
kind: enyo.Buffer,
height: 0,
acquirePage: function(a) {
var b = this.pages[a];
b && (b.style.display = "", this.heights[a] || (this.heights[a] = b.offsetHeight), this.height += this.heights[a]);
},
discardPage: function(a) {
var b = this.pages[a];
b && (b.style.display = "none"), this.height -= this.heights[a] || 0;
}
});

// palm/list/DomBuffer.js

enyo.kind({
name: "enyo.DomBuffer",
kind: enyo.Buffer,
rowsPerPage: 3,
lastPage: 0,
constructor: function() {
this.inherited(arguments), this.pool = [];
},
generateRows: function(a) {
var b = [];
for (var c = 0, d = this.rowsPerPage * a, e; c < this.rowsPerPage; c++, d++) e = this.generateRow(d), e && b.push(e);
return b.length ? b.join("") : !1;
},
preparePage: function(a) {
var b = this.pages[a] = this.pages[a] || (this.pool.length ? this.pool.pop() : document.createElement("div"));
return b.style.display = "none", b.className = "page", b.id = "page-" + a, b;
},
installPage: function(a, b) {
if (!a.parentNode) {
var c = this.pagesNode;
b < this.bottom ? c.insertBefore(a, c.firstChild) : c.appendChild(a);
}
},
acquirePage: function(a) {
var b = this.generateRows(a);
if (b === !1) return !1;
var c = this.preparePage(a);
c.innerHTML = b, this.installPage(c, a);
},
discardPage: function(a) {
var b = this.pages[a];
b ? (b.parentNode.removeChild(b), this.pool.push(b), this.pages[a] = null) : this.warn("bad page:", a);
}
});

// palm/list/BufferedScroller.js

enyo.kind({
name: "enyo.BufferedScroller",
kind: enyo.VirtualScroller,
rowsPerPage: 1,
events: {
onGenerateRow: "generateRow",
onAdjustTop: "",
onAdjustBottom: ""
},
constructor: function() {
this.pages = [], this.inherited(arguments);
},
create: function() {
this.inherited(arguments), this.createDomBuffer(), this.createDisplayBuffer();
},
createDomBuffer: function() {
this.domBuffer = this.createComponent({
kind: enyo.DomBuffer,
rowsPerPage: this.rowsPerPage,
pages: this.pages,
margin: 20,
generateRow: enyo.hitch(this, "doGenerateRow")
});
},
createDisplayBuffer: function() {
this.displayBuffer = new enyo.DisplayBuffer({
heights: this.heights,
pages: this.pages
});
},
rendered: function() {
this.domBuffer.pagesNode = this.$.content.hasNode(), this.inherited(arguments);
},
pageToTopRow: function(a) {
return a * this.rowsPerPage;
},
pageToBottomRow: function(a) {
return a * this.rowsPerPage + (this.rowsPerPage - 1);
},
adjustTop: function(a) {
this.doAdjustTop(this.pageToTopRow(a));
if (this.domBuffer.adjustTop(a) === !1) return !1;
this.displayBuffer.adjustTop(a);
},
adjustBottom: function(a) {
this.doAdjustBottom(this.pageToBottomRow(a));
if (this.domBuffer.adjustBottom(a) === !1) return !1;
this.displayBuffer.adjustBottom(a);
},
findBottom: function() {
while (this.pushPage() !== !1) ;
this.contentHeight = this.displayBuffer.height;
var a = Math.min(-this.contentHeight + this.pageOffset + this.viewHeight, -1);
this.$.scroll.bottomBoundary = this.$.scroll.y = this.$.scroll.y0 = a, this.scroll();
},
refreshPages: function() {
this.domBuffer.flush(), this.bottom = this.top - 1, this.displayBuffer.bottom = this.domBuffer.bottom = this.bottom, this.displayBuffer.top = this.domBuffer.top = this.top, this.contentHeight = 0, this.displayBuffer.height = 0, this.heights = this.displayBuffer.heights = [], this.updatePages();
},
punt: function() {
this.$.scroll.stop(), this.bottom = -1, this.top = 0, this.domBuffer.flush(), this.displayBuffer.bottom = this.domBuffer.bottom = this.bottom, this.displayBuffer.top = this.domBuffer.top = this.top, this.contentHeight = 0, this.displayBuffer.height = 0, this.heights = this.displayBuffer.heights = [], this.pageOffset = 0, this.pageTop = 0, this.$.scroll.y = this.$.scroll.y0 = 0, this.updatePages();
}
});

// palm/list/ScrollingList.js

enyo.kind({
name: "enyo.ScrollingList",
kind: enyo.VFlexBox,
events: {
onSetupRow: ""
},
rowsPerScrollerPage: 1,
controlParentName: "list",
initComponents: function() {
this.createComponents([ {
flex: 1,
name: "scroller",
kind: enyo.BufferedScroller,
rowsPerPage: this.rowsPerScrollerPage,
onGenerateRow: "generateRow",
onAdjustTop: "adjustTop",
onAdjustBottom: "adjustBottom",
components: [ {
name: "list",
kind: enyo.RowServer,
onSetupRow: "setupRow"
} ]
} ]), this.inherited(arguments);
},
generateRow: function(a, b) {
return this.$.list.generateRow(b);
},
setupRow: function(a, b) {
return this.doSetupRow(b);
},
rendered: function() {
this.inherited(arguments), this.$.list.enableNodeAccess();
},
prepareRow: function(a) {
return this.$.list.prepareRow(a);
},
updateRow: function(a) {
this.prepareRow(a), this.setupRow(this, a);
},
fetchRowIndex: function() {
return this.$.list.fetchRowIndex();
},
update: function() {
this.$.scroller.updatePages();
},
refresh: function() {
this.$.list.saveCurrentState(), this.$.scroller.refreshPages(), this.$.list.enableNodeAccess();
},
reset: function() {
this.$.list.clearState(), this.$.scroller.$.scroll.stop(), this.refresh();
},
punt: function() {
this.$.list.clearState(), this.$.scroller.punt();
}
});

// palm/list/Selection.js

enyo.kind({
name: "enyo.Selection",
kind: enyo.Component,
published: {
multi: !1
},
events: {
onSelect: "",
onDeselect: "",
onChange: ""
},
create: function() {
this.clear(), this.inherited(arguments);
},
multiChanged: function() {
this.multi || this.clear(), this.doChange();
},
highlander: function(a) {
this.multi || this.deselect(this.lastSelected);
},
clear: function() {
this.selected = [];
},
isSelected: function(a) {
return this.selected[a];
},
setByKey: function(a, b, c) {
if (b) this.selected[a] = c || !0, this.lastSelected = a, this.doSelect(a, this.selected[a]); else {
var d = this.isSelected(a);
delete this.selected[a], this.doDeselect(a, d);
}
this.doChange();
},
deselect: function(a) {
this.isSelected(a) && this.setByKey(a, !1);
},
select: function(a, b) {
this.multi ? this.setByKey(a, !this.isSelected(a), b) : this.isSelected(a) || (this.highlander(), this.setByKey(a, !0, b));
},
toggle: function(a, b) {
!this.multi && this.lastSelected != a && this.deselect(this.lastSelected), this.setByKey(a, !this.isSelected(a), b);
}
});

// palm/list/VirtualList.js

/**
A control that displays a scrolling list of rows. It is suitable for displaying very large
lists. VirtualList is optimized such that only a small portion of the list is rendered
at a given time. A <a href="#enyo.Flyweight">flyweight</a> strategy is employed to render one set of list row
controls as needed for as many rows as are contained in the list.

Note: Because a VirtualList contains a <a href="#enyo.Scroller">Scroller</a>, it must have a fixed size. If a
list with variable height is required, use an <a href="#enyo.VirtualRepeater">enyo.VirtualRepeater</a>.

##Basic Use

A VirtualList's components block contains the controls to be used for a single row.
This set of controls will be rendered for each row.

The onSetupRow event allows for customization of row rendering. Here's a simple example:

	components: [
		{kind: "VirtualList", onSetupRow: "setupRow", components: [
			{kind: "Item", layoutKind: "HFlexLayout", components: [
				{name: "caption", flex: 1},
				{kind: "Button", onclick: "buttonClick"}
			]}
		]}
	],
	setupRow: function(inSender, inIndex) {
		if (inIndex < 100) {
			this.$.caption.setContent("I am item: " + inIndex);
			this.$.button.setCaption("Button" + inIndex);
			return true;
		}
	}

In the above example, the control named "item" will be rendered for each row. When a row is rendered, 
the onSetupRow event is fired with the row index.
The setupRow method sets properties on controls in the row to customize the rendering of the row.
Notice that it returns true if the index is less than 100. An onSetupRow handler must 
return true to indicate that the given row should be rendered. If it does not, the list 
will stop rendering.

Continuing with the above example, we have given the button an onclick handler. As previously noted, the button
is rendered for each of the 100 list rows. The onclick handler will fire for a click on any of the row
buttons. It is common to need to know the exact row on which a user clicked. Events fired from within list rows
contain this information in the _rowIndex_ property of the DOM event object.
For example:

	buttonClick: function(inSender, inEvent) {
		this.log("The user clicked on item number: " + inEvent.rowIndex);
	}

##Modifying List Rows

Sometimes a list row will need to be modified. For example, if a user clicks on a row, the application
might want to indicate that the row has been selected by making a color change. In this case,
a row item could have an onclick handler that stores the index of the selected row. The onSetupRow
handler would use this information to decorate the selected row. To instruct the list to render, call the
refresh method. Here's an example:

	itemClick: function(inSender, inEvent) {
		this.selectedRow = inEvent.rowIndex;
	},
	setupRow: function(inSender, inIndex) {
		// check if the row is selected
		var isRowSelected = (inIndex == this.selectedRow);
		// color the row if it is
		this.$.item.applyStyle("background", isRowSelected ? "blue" : null);
		// ...
	}

##Data Handling

It's common for an application to have a set of data that should be displayed as a list. Here's an example
that uses an array of data to display list rows:

	data: [
		{color: "Green", action: "Go"}, 
		{color: "Yellow", action: "Go Faster"}
		{color: "Red", action: "Stop"}
	],
	setupRow: function(inSender, inIndex) {
		var row = this.data[inIndex];
		if (row) {
			this.$.caption.setContent("When you see a " + row.color + " light:");
			this.$.button.setCaption(row.action);
			return true;
		}
	}
	
Sometimes it isn't practical to gather all the data that needs to be rendered in a list, all at one time.
VirtualList provides the onAcquirePage event to allow an application to perform work, such as retrieving data,
when a section of the list needs to be rendered. The number of items VirtualList expects to be in each page
is determined by the pageSize property.

For example, this service call could be made to acquire some data for a page of list items:

	{kind: "VirtualList", onAcquirePage: "acquireListPage", onSetupRow: "setupRow", components: [

	// ...

	acquireListPage: function(inSender, inPage) {
		var index = inPage * inSender.pageSize;
		// if we don't have data for this page...
		if (!this.data[index]) {
			// get it from a service
			this.$.service.call({index: index}, {index: index, onSuccess: "dataResponse"})
		}
	}

In this case, the data is not available until the service responds. We've passed the index
of the data row to retrieve to the service request object, so we can use it to populate our data array when
the service responds.

Again, when the list should be re-rendered, call the refresh method.

	dataResponse: function(inSender, inResponse, inRequest) {
		// put the retrieved data into the application's store of data (method omitted)
		this.storeData(inRequest.index, inResponse.results);
		//
		// prompt the list to render.
		this.$.list.refresh();
	}
*/
enyo.kind({
	name: "enyo.VirtualList",
	kind: enyo.ScrollingList,
	published: {
		lookAhead: 2,
		pageSize: 10
	},
	events: {
		onAcquirePage: "",
		onDiscardPage: ""
	},
	//* @protected
	initComponents: function() {
		this.inherited(arguments);
		this.createComponents([
			{kind: "Selection", onClear: "selectionCleared", onDeselect: "updateRowSelection", onSelect: "updateRowSelection"},
			{kind: "Buffer", overbuffer: this.lookAhead, margin: 3, onAcquirePage: "doAcquirePage", onDiscardPage: "doDiscardPage"}
		]);
	},
	//* @public
	/** 
	 Set the selection state for the given row index. 
	*/
	select: function(inRowIndex, inData) {
		return this.$.selection.select(inRowIndex, inData);
	},
	/** 
	 Get the selection state for the given row index.
	*/
	isSelected: function(inRowIndex) {
		return this.$.selection.isSelected(inRowIndex);
	},
	/** 
	 Enable/disable multi-select mode
	*/
	setMultiSelect: function(inMulti) {
		this.$.selection.setMulti(inMulti);
		this.refresh();
	},
	/** 
	Returns the selection component (<a href="#enyo.Selection">enyo.Selection</a>) that manages the selection
	state for this list.
	*/
	getSelection: function() {
		return this.$.selection;
	},
	//* @protected
	updateRowSelection: function(inSender, inRowIndex) {
		this.updateRow(inRowIndex);
	},
	resizeHandler: function() {
		if (this.hasNode()) {
			var bounds=this.getBounds();
			if(!bounds.width||!bounds.height)return;
			//this.log();
			this.$.scroller.measure();
			// FIXME: if we refresh, then we always re-render the dom, which seems 
			// unncessary and over-aggressive.
			// if we merely update, then we don't blap away a rendering if list is hidden.
			// in addition, it's more compatible with controls that have a render-specific state like editors
			//this.update();
			this.refresh();
			this.$.scroller.start();
		} else {
			this.log("no node");
		}
	},
	//* @protected
	rowToPage: function(inRowIndex) {
		var size=Math.max(1,Math.floor(Number(this.pageSize))||1);
		return Math.max(0,Math.floor(Number(inRowIndex)/size)||0);
	},
	adjustTop: function(inSender, inTop) {
		var page = this.rowToPage(inTop);
		this.$.buffer.adjustTop(page);
	},
	adjustBottom: function(inSender, inBottom) {
		var page = this.rowToPage(inBottom);
		this.$.buffer.adjustBottom(page);
	},
	reset: function() {
		this.$.buffer.bottom = this.$.buffer.top - 1;
		this.inherited(arguments);
	},
	punt: function() {
		var b = this.$.buffer;
		// dump data buffer
		b.flush();
		b.top = b.specTop = 0;
		b.bottom = b.specBottom = -1;
		this.inherited(arguments);
	}
});

// palm/list/dbUtil.js

parseQuery = function(a) {
var b = {}, c = /(where .*)?(orderBy .*)?/i, d = a.match(c);
if (d && d[1]) {
var e = d[1].slice(6).split(" and "), f = /(.*)([=<>%])(.*)/;
b.where = [];
for (var g = 0, h; h = e[g]; g++) {
var i = h.match(f);
i && b.where.push({
prop: i[1],
op: i[2],
val: enyo.json.parse(enyo.string.trim(i[3]))
});
}
}
return d && d[2] && (b.orderBy = d[2].slice(8)), b;
};

// palm/list/DbPages.js

enyo.kind({
name: "enyo.DbPages",
kind: "Component",
events: {
onQuery: "",
onReceive: ""
},
statics: {
isEOF: function(a) {
return !a.handle && !a.next;
}
},
size: 36,
desc: !1,
min: 9999,
max: 0,
create: function() {
this.pages = [], this.handles = [], this.inherited(arguments);
},
reset: function(a) {
var b = a;
while (b <= this.max && this.handles[b] === undefined && b) b++;
var c = this.handles[b];
this.handles = [], b <= this.max ? this.handles[b] = c : b = 0;
},
query: function(a) {
var b = {
limit: this.size,
desc: this.desc
};
return a !== undefined && a !== null && (b.page = a), this.doQuery(b);
},
queryBack: function(a) {
var b = {
page: a,
limit: this.size,
desc: !this.desc
};
return this.doQuery(b);
},
queryResponse: function(a, b) {
var c = b.params.query || {}, d = c.desc != this.desc;
a.results && d && (a.results.reverse(), a.handle = a.next, delete a.next), this.receivePage(a, b);
},
receivePage: function(a, b) {
var c = b.index;
if (!a.results.length) {
this.pages[c] = {
request: b
};
return;
}
this.pages[c] = {
data: a.results,
request: b
}, this.min = Math.min(this.min, c), this.max = Math.max(this.max, c), this.setHandle(c, a.handle), this.setHandle(c + 1, a.next), this.doReceive(c);
},
setHandle: function(a, b) {
if (b === undefined) return;
this.handles[a] = b;
var c = this.pages[a];
c && c.pending && (c.inflight = !0, this.acquireNext(a, b)), c = this.pages[a - 1], c && c.pending && (c.inflight = !0, this.acquirePrevious(a - 1, b));
},
acquireNext: function(a, b) {
var c = this.query(b);
this._acquire(c, a);
},
acquirePrevious: function(a, b) {
var c = this.queryBack(b);
this._acquire(c, a);
},
_acquire: function(a, b) {
a && (a.index = b), this.pages[b].request = a;
},
require: function(a) {
var b = this.pages[a];
if (b) return b.pending ? null : b;
b = this.pages[a] = {
pending: !0
};
if (this.handles[a] !== undefined) this.acquireNext(a, this.handles[a]); else if (this.handles[a + 1] !== undefined) this.acquirePrevious(a, this.handles[a + 1]); else if (a === 0) {
for (var c = -1; c >= this.min; c--) if (this.pages[c] && this.pages[c].inflight) return;
this.acquireNext(0, null);
}
},
dispose: function(a) {
var b = this.pages[a];
b && (b.request && b.request.destroy(), this.min == a && this.min++, this.max == a && this.max--, delete this.pages[a]);
},
fetch: function(a) {
var b = Math.floor(a / this.size), c = this.pages[b];
if (!c) return undefined;
if (!c.data) return undefined;
var d = a - b * this.size;
return a < 0 && (d -= this.size - c.data.length), c.data[d] || null;
}
});

// palm/list/DbList.js

enyo.kind({
name: "enyo.DbList",
kind: enyo.VirtualList,
published: {
pageSize: 20,
desc: !1
},
events: {
onQuery: "",
onSetupRow: ""
},
create: function() {
this.inherited(arguments), this.pageSizeChanged(), this.descChanged();
},
initComponents: function() {
this.inherited(arguments), this.createComponent({
kind: "DbPages",
onQuery: "doQuery",
onReceive: "receiveDbPage"
});
},
descChanged: function() {
this.$.dbPages.desc = this.desc;
},
pageSizeChanged: function() {
this.$.dbPages.size = this.pageSize;
},
doAcquirePage: function(a, b) {
this.$.dbPages.require(b);
},
doDiscardPage: function(a, b) {
this.$.dbPages.dispose(b);
},
needs: null,
queryResponse: function(a, b) {
this.$.dbPages.queryResponse(a, b);
var c = b.index, d = this.$.buffer;
if ((c < d.specTop || c > d.specBottom) && this.needs === null) return;
if (this.needs === null || c >= this.needs || enyo.DbPages.isEOF(a)) this.needs !== null && this.$.list.clearState(), this.refresh(), this.needs !== null && (this.$.scroller.$.scroll.start(), this.needs = null);
},
fetch: function(a) {
return this.$.dbPages.fetch(a);
},
setupRow: function(a, b) {
var c = this.fetch(b);
if (c) return this.doSetupRow(c, b), !0;
},
reset: function() {
var a = this.$.buffer, b = a.specTop === undefined ? a.top : a.specTop;
this.$.dbPages.reset(b), a.flush(), a.top = b, a.bottom = b - 1, this.needs = b + 1, a.adjustBottom(b + 1);
},
punt: function() {
this.$.dbPages.reset(0), this.$.dbPages.handles = [], this.inherited(arguments);
}
});

// palm/list/DbRepeaterList.js

enyo.kind({
name: "enyo.DbRepeaterList",
kind: enyo.VFlexBox,
published: {
pageSize: 50,
stripSize: 20
},
events: {
onQuery: "",
onSetupRow: ""
},
chrome: [ {
kind: "Scroller",
flex: 1,
accelerated: !1,
components: [ {
name: "client",
kind: enyo.VirtualRepeater,
accelerated: !0,
onGetItem: "getItem"
} ]
} ],
create: function() {
this.data = [], this.inherited(arguments), this.stripSizeChanged(), this.reset();
},
stripSizeChanged: function(a) {
this.$.client.setStripSize(this.stripSize);
},
fetch: function(a) {
return this.data[a];
},
getItem: function(a, b) {
var c = this.fetch(b);
return c ? (this.doSetupRow(c, b), !0) : c;
},
rendered: function() {
this.inherited(arguments), this.bottomUp && this.scrollToBottom();
},
scrollToBottom: function() {
this.$.scroller.scrollToBottom();
},
build: function() {
this.request && (this.request.destroy(), this.request = null);
var a = {
limit: this.pageSize,
desc: this.desc
};
return this.doQuery(a);
},
queryResponse: function(a, b) {
this.request = b, this.data = a.results, this.bottomUp && this.data.reverse(), this.render();
},
updateRow: function(a) {
this.$.client.renderRow(a);
},
refresh: function() {
this.render();
},
reset: function() {
this.build();
},
punt: function() {
this.$.scroller.setScrollTop(0), this.build();
}
});

// palm/list/MockDb.js

enyo.kind({
name: "enyo.MockDb",
kind: enyo.Service,
components: [ {
kind: "WebService",
sync: !0,
onSuccess: "gotData",
onFailure: "failData"
} ],
events: {
onSuccess: "",
onWatch: ""
},
methodHandlers: {
find: "query",
del: "del",
put: "put",
merge: "merge"
},
minLatency: 10,
maxLatency: 200,
create: function() {
this.data = [], this.cursors = {}, this.inherited(arguments), window.PalmSystem || this.getData();
},
generateId: function(a) {
return ("00000" + enyo.irand(1e5)).slice(-5);
},
getData: function() {
this.file = (this.dbKind || this.id).replace(":", "-"), this.data = enyo.MockDb.dataSets[this.file], this.data || this.$.webService.call(null, {
url: "mock/" + this.file + ".json"
});
},
failData: function(a, b, c) {
this.log("expected mock data at:", c.url);
},
gotData: function(a, b, c) {
this.log("got mock data from:", c.url), this.data = enyo.MockDb.dataSets[this.file] = b.results;
for (var d = 0, e; e = this.data[d]; d++) e._id = this.generateId();
},
sort: function() {
var a = this.data[0];
if (a) {
for (var b in a) if (b) break;
this.data.sort(function(a, c) {
var d = a[b], e = c[b];
return d < e ? -1 : d > e ? 1 : 0;
});
}
},
latency: function() {
return enyo.irand(this.maxLatency - this.minLatency) + this.minLatency;
},
latent: function(a) {
setTimeout(enyo.bind(this, a), this.latency());
},
query: function(a) {
var b = a.params.query || {};
b.page === undefined && (this.cursors = {});
var c = this.cursors[b.page] || (b.desc ? this.data.length - 1 : 0), d = b.limit ? c + b.limit : -1, e = d;
b.desc && (d = c, c = Math.max(0, c - b.limit), e = c);
var f = b.limit ? this.data.slice(c, d) : this.data.slice(c);
b.desc && f.reverse();
var g = {
results: f
};
if (f.length == b.limit) {
var h;
do h = enyo.irand(1e4) + 1e4; while (this.cursors[h] !== undefined);
this.cursors[h] = e, g.next = h;
}
var i = !1, j = {
params: {
query: b
},
destroy: function() {
i = !0;
},
isWatch: enyo.nop
};
return setTimeout(enyo.bind(this, function() {
i || this.doSuccess(g, j);
}), this.latency()), j;
},
watch: function(a) {
this.doWatch();
},
findById: function(a) {
for (var b = 0, c; c = this.data[b]; b++) if (c._id == a) return b;
return -1;
},
put: function(a) {
this.latent(function() {
for (var b = 0, c = a.params.objects, d; d = c[b]; b++) this.data.push(d);
this.sort(), this.watch();
});
},
_merge: function(a) {
var b = this.findById(a._id);
b >= 0 && enyo.mixin(this.data[b], a);
},
merge: function(a) {
this.latent(function() {
for (var b = 0, c = a.params.objects, d; d = c[b]; b++) this._merge(d);
this.sort(), this.watch();
});
},
_remove: function(a) {
var b = this.findById(a);
b >= 0 && (this.log(a), this.data.splice(b, 1));
},
remove: function(a) {
this._remove(a._id);
},
del: function(a) {
this.latent(function() {
for (var b = 0, c = a.params.ids, d; d = c[b]; b++) this._remove(d);
this.watch();
});
}
}), enyo.kind({
name: "enyo.DbInstaller",
kind: enyo.Component,
events: {
onFailure: "",
onSuccess: ""
},
components: [ {
kind: "WebService",
sync: !0,
onSuccess: "gotData",
onFailure: "failure"
}, {
kind: "DbService",
onFailure: "failure",
components: [ {
name: "delKind",
onResponse: "putKind",
failure: ""
}, {
name: "putKind",
onSuccess: "putRecords"
}, {
name: "put",
onSuccess: "putSuccess"
} ]
} ],
install: function(a, b, c) {
this.dbKind = a, this.dbOwner = b, this.$.dbService.setDbKind(a), this.getData();
},
getData: function() {
var a = (this.dbKind || this.id).replace(":", "-");
this.$.webService.call(null, {
url: "mock/" + a + ".json"
});
},
gotData: function(a, b) {
this.prepareRecords(b.results), this.delKind();
},
prepareRecords: function(a) {
this.records = [];
for (var b = 0, c, d; c = a[b]; b++) d = enyo.clone(c), d._kind = this.dbKind, delete d._id, this.records.push(d);
},
delKind: function() {
this.$.delKind.call();
},
putKind: function() {
var a = this.records[0];
for (var b in a) if (b) break;
var c = {
name: b + "Idx",
props: [ {
name: b
} ]
}, d = this.$.putKind.call({
owner: this.dbOwner,
indexes: [ c ]
});
},
putRecords: function() {
var a = this.records.length;
for (var b = 0; b < a; ) {
var c = [];
for (var d = 0; d < 10 && b < a; d++, b++) c.push(this.records[b]);
this.$.put.call({
objects: c
});
}
},
putSuccess: function(a, b) {
this.doSuccess();
},
failure: function(a, b) {
this.doFailure(enyo.json.stringify(b));
}
}), enyo.MockDb.dataSets = [];

// palm/tellurium/loader.js

var Tellurium = {};

Tellurium.identifier = "palm://com.palm.telluriumservice/", Tellurium.nubVersion = "2.2.2", Tellurium.config = {
enableUserEvents: !1
}, Tellurium.nubPath = "/usr/palm/frameworks/tellurium/", Tellurium.setup = function(a) {
window.Tellurium = Tellurium, Tellurium.enyo = a, Tellurium.extend = Tellurium.enyo.mixin, Tellurium.isActive = !0, Tellurium.topSceneName = "", Tellurium.metaDown = !1, Tellurium.inVerifyDialog = !1, Tellurium.delayedEvents = [], Tellurium.serviceAvailable = !0;
var b = Tellurium.enyo.xhr.request({
url: Tellurium.enyo.path.rewrite("$palm-tellurium/tellurium_config.json"),
sync: !0
}).responseText || "{}";
Tellurium.config = Tellurium.extend(Tellurium.config, enyo.json.parse(b)), Tellurium.stageType = "card", Tellurium.subscribeToCommands(), window.addEventListener("unload", Tellurium.cleanup, !1), window.addEventListener("resize", Tellurium.handleResize, !1), Tellurium.config.enableUserEvents && Tellurium.events.setup();
}, Tellurium.cleanup = function() {
console.log("enyo_tellurium [cleanup]"), window.removeEventListener("unload", Tellurium.cleanup, !1), window.removeEventListener("resize", Tellurium.handleResize, !1), Tellurium.subscribeRequest && Tellurium.subscribeRequest.destroy(), Tellurium.notifyRequest && Tellurium.notifyRequest.destroy(), Tellurium.replyReq && Tellurium.replyReq.destroy();
};

// palm/tellurium/service.js

Tellurium.noAppName = "noname.enyoapps", Tellurium.subscribeToCommands = function() {
Tellurium.stageType = "card", console.log("Tellurium : Subscribe Service...");
var a = {
subscribe: !0,
appInfo: Tellurium.fetchAppInfo(),
baseURI: window.document.baseURI,
width: window.innerWidth,
height: window.innerHeight,
name: window.name || "",
type: Tellurium.stageType,
scene: "phone",
version: Tellurium.nubVersion
};
Tellurium.subscribeRequest = new Tellurium.enyo.PalmService({
service: Tellurium.identifier,
method: "subscribeToCommands",
subscribe: !0,
responseSuccess: Tellurium.handleCommands,
responseFailure: Tellurium.reqFailed
}), Tellurium.subscribeRequest.call(a);
}, Tellurium.fetchAppInfo = function() {
var a = Tellurium.enyo.fetchAppInfo();
a || (a = {});
if (!a.id || a.id == "") {
a.id = Tellurium.enyo.fetchAppId();
if (!a.id || a.id == "") a.id = Tellurium.noAppName;
}
return a;
}, Tellurium.notifyEvent = function(a) {
if (!Tellurium.serviceAvailable) return;
Tellurium.stageId && (!Tellurium.inVerifyDialog || a.event === "verify") ? (a.stageId = Tellurium.stageId, a.appId = Tellurium.appId, Tellurium.notifyRequest = Tellurium.notifyRequest || new Tellurium.enyo.PalmService({
service: Tellurium.identifier,
method: "notifyEvent"
}), Tellurium.notifyRequest.call(a)) : Tellurium.delayedEvents.push(a);
}, Tellurium.reqFailed = function() {
console.log("Tellurium service not available."), Tellurium.serviceAvailable = !1;
}, Tellurium.cloneArray = function(a) {
if (!a) return [];
if (a.toArray) return a.toArray();
var b = a.length || 0, c = Array(b);
while (b--) c[b] = a[b];
return c;
}, Tellurium.handleCommands = function(a) {
var b = a.response, c = b;
if (b.command) {
try {
c.result = Tellurium[b.command].apply(this, b.args), c.returnValue = !0;
} catch (d) {
c.returnValue = !1, c.error = d.message || "Unkown error", c.errorStack = d.stack;
}
Tellurium.replyToCommand(c);
} else if (b.stageId) {
Tellurium.stageId = b.stageId, Tellurium.appId = Tellurium.enyo.fetchAppId();
if (!Tellurium.appId || Tellurium.appId == "") Tellurium.appId = Tellurium.noAppName;
if (Tellurium.delayedEvents.length > 0) {
for (var e = 0; e < Tellurium.delayedEvents.length; e++) Tellurium.notifyEvent(Tellurium.delayedEvents[e]);
Tellurium.delayedEvents = [];
}
} else c.returnValue = !1, c.error = "Invalid command payload", Tellurium.replyToCommand(c);
}, Tellurium.replyToCommand = function(a) {
Tellurium.replyReq && Tellurium.replyReq.destroy(), Tellurium.replyReq = new Tellurium.enyo.PalmService({
service: Tellurium.identifier,
method: "replyToCommand",
responseFailure: function() {
console.error("[Tellurium] replyToCommand Failure");
}
}), Tellurium.replyReq.call(a);
}, Tellurium.dumpProperties = function(a, b) {
var c = [];
for (var d in a) {
if (typeof a[d] == "function" && !b) continue;
c.push(d + " = " + a[d] + "\n");
}
return c.join("");
};

// palm/tellurium/events.js

Tellurium.mouseTap = function(a) {
var b = Tellurium.getElement(a);
if (!b) throw {
message: Tellurium.invalidLocatorMessage("mouseTap", a)
};
var c = {
detail: 1,
ctrlKey: !1,
altKey: !1,
shiftKey: !1,
metaKey: !1,
button: 0
};
Tellurium.mouseEvent(b, "mousedown", c), Tellurium.mouseEvent(b, "mouseup", c), Tellurium.mouseEvent(b, "click", c);
}, Tellurium.mouseEvent = function(a, b, c) {
var d = Tellurium.getElement(a);
if (!d) throw {
message: Tellurium.invalidLocatorMessage("mouseEvent", a)
};
var e = Tellurium.getMetrics(d), f = document.createEvent("MouseEvents");
f.initMouseEvent(b, !0, !0, window, c.detail, e.left, e.top, e.left, e.top, c.ctrlKey, c.altKey, c.shiftKey, c.metaKey, c.button, null), d.dispatchEvent(f);
}, Tellurium.fireEvent = function(a, b, c) {
var d = Tellurium.getElement(a);
if (!d) throw {
message: Tellurium.invalidLocatorMessage("fireEvent", a)
};
var e = document.createEvent("HTMLEvents");
e.initEvent(b, !0, !0), d.dispatchEvent(e);
}, Tellurium.keyEvent = function(a, b, c, d, e, f, g, h) {
var i = Tellurium.getElement(a);
if (!i) throw {
message: Tellurium.invalidLocatorMessage("keyEvent", a)
};
var j = document.createEvent("HTMLEvents");
j.initEvent(b, !0, !0, window), j.keyCode = c, j.charCode = j.keyCode, j.which = j.keyCode, j.shiftKey = e || !1, j.metaKey = f || !1, j.altKey = g || !1, j.ctrlKey = h || !1, j.altGraphKey = !1, j.keyIdentifier = d, j.keyLocation = 0, j.detail = 0, j.view = window, i.dispatchEvent(j);
}, Tellurium.textEvent = function(a, b) {
var c = Tellurium.getElement(a);
if (!c) throw {
message: Tellurium.invalidLocatorMessage("textEvent", a)
};
var d = document.createEvent("TextEvent");
d.initTextEvent("textInput", !0, !0, null, b), c.dispatchEvent(d);
}, Tellurium.simulatedTap = function(a) {
if (typeof a == "string" && a === "window") return Tellurium.simulatedTapXY(Math.round(window.innerWidth / 2), Math.round(window.innerHeight / 2));
var b = Tellurium.getElement(a);
if (!b) throw {
message: Tellurium.invalidLocatorMessage("simulatedTap", a)
};
var c = Tellurium.getMetrics(b);
return Tellurium.simulatedTapXY(Math.round(c.left + c.width / 2), Math.round(c.top + c.height / 2));
}, Tellurium.simulatedTapXY = function(a, b) {
return window.PalmSystem.simulateMouseClick(a, b, !0), window.PalmSystem.simulateMouseClick(a, b, !1), !0;
}, Tellurium.mojoTap = function(a) {
throw {
message: "mojoTap in Tellurium.Nub is an invalid method for enyo apps."
};
};

// palm/tellurium/enyo-events.js

Tellurium.events = {
setup: function() {
this.dom.setup(), this.enyo.setup();
}
}, Tellurium.events.dom = {
types: {
keyup: "key",
keydown: "key",
keypress: "key",
mouseup: "mouse",
mousedown: "mouse",
mousehold: "mouse",
mouserelease: "mouse",
click: "mouse",
flick: "flick",
dragStart: "drag"
},
setup: function() {
enyo.dispatcher.features.push(function(a) {
var b = Tellurium.events.dom.types[a.type];
b && Tellurium.events.dom.handle(b, a);
});
},
handle: function(a, b) {
var c = "make" + enyo.cap(a) + "Payload", d = this[c];
if (d) {
var e = d.call(this, b);
e.id = b.dispatchTarget && b.dispatchTarget.id, Tellurium.notifyEvent(e);
}
},
mixinPayloadDetails: function(a, b, c) {
for (var d in c) a[d] = b[d];
return a;
},
keyDetails: {
type: !0,
keyCode: !0,
keyIdentifier: !0,
ctrlKey: !0,
altKey: !0,
shiftKey: !0,
metaKey: !0
},
makeKeyPayload: function(a) {
var b = {};
return a.target & a.target.getStyle && (b.lineFeed = a.target.getStyle("-webkit-user-modify") == "read-write"), this.mixinPayloadDetails(b, a, this.keyDetails);
},
mouseDetails: {
type: !0,
detail: !0,
screenX: !0,
screenY: !0,
pageX: !0,
pageY: !0,
clientX: !0,
clientY: !0,
ctrlKey: !0,
altKey: !0,
shiftKey: !0,
metaKey: !0,
button: !0
},
makeMousePayload: function(a) {
return this.mixinPayloadDetails({}, a, this.mouseDetails);
},
makeFlickPayload: function(a) {
var b = {
velocity: a.velocity
};
return this.mixinPayloadDetails(b, a, this.mouseDetails);
},
makeDragPayload: function(a) {
var b = enyo.clone(a);
return delete b.target, b;
}
}, Tellurium.events.enyo = {
types: {
onSelectView: enyo.Pane
},
setup: function() {
for (var a in this.types) this.setupHandler(this.types[a].prototype, a);
},
setupHandler: function(a, b) {
var c = b.slice(2), d = "make" + c + "Payload", e = this[d], f = "do" + enyo.cap(c), g = a[f];
e && this.wrapEvent(a, f, g, b, e);
},
wrapEvent: function(a, b, c, d, e) {
a[b] = function() {
var a = e.apply(this, arguments);
return a.type = d, Tellurium.notifyEvent(a), c.apply(this, arguments);
};
},
makeSelectViewPayload: function(a, b) {
return {
pane: this.id,
view: a.id,
lastView: b && b.id
};
}
};

// palm/tellurium/locator.js

Tellurium.getTopElement = function() {
return document;
}, Tellurium.getElement = function(a) {
if (typeof a != "string") return a;
var b = "css", c = a, d = Tellurium.getTopElement();
if (a === "document") return document;
if (a === "window") return window;
var e = a.match(/^([A-Za-z]+)=(.+)/);
return e && (b = e[1].toLowerCase(), c = e[2]), b = b.substr(0, 1).toUpperCase() + b.substr(1), Tellurium["getElementBy" + b].call(this, c, d);
}, Tellurium.getElementById = function(a, b) {
var c = b.querySelector("#" + a);
return c;
}, Tellurium.getElementByName = function(a, b) {
var c = b.querySelector('[name="' + a + '"');
return c;
}, Tellurium.getElementByDom = function(locator) {
return eval(locator);
}, Tellurium.getElementByXpath = function(a, b) {
var c = document.evaluate(a, b, null, XPathResult.ANY_TYPE, null);
return c.iterateNext();
}, Tellurium.getElementByCss = function(a, b) {
var c = b.querySelector(a);
return c;
}, Tellurium.getElementByClass = function(a, b) {
var c = b.querySelector('[class~="' + a + ']"');
return c;
}, Tellurium._isXPathUnique = function(a, b) {
var c = 0, d = document.evaluate(a, b, null, XPathResult.ANY_TYPE, null);
while (d.iterateNext()) c++;
return c === 1 ? !0 : !1;
}, Tellurium.getElementIndex = function(a) {
var b = Tellurium.getElement(a);
if (!b) throw {
message: Tellurium.invalidLocatorMessage("getElementIndex", a)
};
var c = b.parentNode.childNodes, d = 0, e = 0;
for (var f = 0; f < c.length; f++) {
var g = c[f];
g.nodeName === b.nodeName && d++, g === b && (e = d);
}
return d > 1 ? e : 0;
}, Tellurium.getElementXPath = function(a, b) {
var c = "", d = !1, e = Tellurium.getTopElement(), f = [ "id", "style", "x-mojo-tap-highlight", "width", "height" ];
b = b === undefined ? !0 : b;
for (;;) {
var g = 0, h = [];
if (a.nodeName === "#document") return c;
if (a.nodeName !== "#text") {
if (a.id && !a.id.match("palm_anon")) {
h.push("@id='" + a.id + "'");
var i = "//" + a.nodeName.toLowerCase() + "[@id='" + a.id + "']" + c;
if (Tellurium._isXPathUnique(i, e)) return i;
}
for (var j = 0; j < a.attributes.length; j++) {
var k = a.attributes[j].name, l = a.attributes[j].value;
f.indexOf(k) === -1 && k.indexOf("x-palm-") !== 0 && l.indexOf("palm_anon_") !== 0 && h.push("contains(@" + k + ",'" + l + "')");
}
if (b && a.childNodes.length === 1 && a.childNodes[0].nodeName === "#text") {
var m = a.childNodes[0].textContent.trim();
m.length > 0 && h.push("contains(child::text(),'" + m + "')");
}
g = Tellurium.getElementIndex(a), d && g !== 0 && h.push(h.length > 0 ? "position()=" + g : "" + g);
var n = a.nodeName.toLowerCase();
if (h.length > 0) {
n += "[";
for (var o = 0; o < h.length - 1; o++) n += h[o] + " and ";
n += h[h.length - 1] + "]";
}
!Tellurium._isXPathUnique("//" + n + c, e), h.length === 0 && g !== 0 && (n += "[" + g + "]"), c = "/" + n + c;
}
a = a.parentNode;
if (!a || a === e) break;
}
return console.error("XPATH IS NOT UNIQUE: /" + c), "/" + c;
}, Tellurium.highlightElement = function(a, b) {
if (Tellurium.highlight) {
var c = Tellurium.getElement(Tellurium.highlight.locator);
c && (c.style.background = Tellurium.highlight.oldBackground, c.style.border = Tellurium.highlight.oldBorder), Tellurium.highlight = undefined;
}
if (typeof a == "string" && a.length === 0) return;
if (a) {
var c = Tellurium.getElement(a), b = b || "yellow";
Tellurium.highlight = {
locator: a,
oldBackground: c.style.background,
oldBorder: c.style.border
}, c.style.backgroundColor = b, c.style.border = "2px solid red", c.style.backgroundImage = "none";
}
}, Tellurium.getLocatorInfo = function(a) {
return typeof a == "string" ? "(locator: " + a + ")" : a.id ? "(locator id: " + a.id + ")" : "(locator type: " + typeof a + ")";
};

// palm/tellurium/dom.js

Tellurium.getDomProperty = function(a, b) {
var c, d = document.evaluate(a, document, null, XPathResult.ANY_TYPE, null);
while (c = d.iterateNext()) return c[b];
return -1;
}, Tellurium.clickDom = function(a) {
var b = document.evaluate(a, document, null, XPathResult.ANY_TYPE, null), c = b.iterateNext();
if (c == null) return console.log("Invalid xpath"), !1;
var d = {
detail: 1,
ctrlKey: !1,
altKey: !1,
shiftKey: !1,
metaKey: !1,
button: 0
}, e = document.createEvent("MouseEvents"), f = c.id, g = Tellurium.getMetrics("#" + f);
return e.initMouseEvent("click", !0, !0, window, d.detail, g.left, g.top, g.left, g.top, d.ctrlKey, d.altKey, d.shiftKey, d.metaKey, d.button, null), c.dispatchEvent(e), !0;
}, Tellurium.createOffset = function(a, b) {
var c = [ a, b ];
return c.left = a, c.top = b, c;
}, Tellurium.queryElementValue = function(selector, propertyname) {
var propertyvalue = eval("document.querySelector(selector)." + propertyname);
return propertyvalue;
}, Tellurium.queryElement = function(a) {
var b = document.querySelector(a);
return b.innerHTML;
}, Tellurium.setValue = function(a, b) {
var c = document.querySelector(a);
return c.innerHTML = b, !0;
}, Tellurium.setElementValue = function(selector, propertyname, value) {
return eval("document.querySelector(selector)." + propertyname + "='" + value + "'"), !0;
}, Tellurium.getDimensions = function(a) {
if (a.style.display != "none") return {
width: a.offsetWidth,
height: a.offsetHeight
};
var b = a.style, c = {
visibility: b.visibility,
position: b.position,
display: b.display
};
b.visibility = "hidden", b.position = "absolute", b.display = "block";
var d = {
width: a.clientWidth,
height: a.clientHeight
};
return Tellurium.enyo.mixin(b, c), d;
}, Tellurium.viewportOffset = function(locatorOrElement) {
var targetEl = Tellurium.getElement(locatorOrElement);
if (!targetEl) throw {
message: Tellurium.invalidLocatorMessage("viewportOffset", locatorOrElement)
};
var currentEl = targetEl, top = 0, left = 0, fixedParent, ownerDocument = targetEl.ownerDocument;
while (currentEl) {
top += currentEl.offsetTop, left += currentEl.offsetLeft, currentEl !== targetEl && (top += currentEl.clientTop, left += currentEl.clientLeft);
if (currentEl.style.position && currentEl.style.position === "fixed") {
fixedParent = currentEl;
break;
}
currentEl = currentEl.offsetParent;
}
var scrollTop, scrollLeft;
currentEl = targetEl;
while (currentEl && currentEl !== ownerDocument) {
try {
scrollTop = eval("Tellurium.enyo.windows.getActiveWindow().enyo.$." + currentEl.id + ".getScrollTop()"), scrollLeft = eval("Tellurium.enyo.windows.getActiveWindow().enyo.$." + currentEl.id + ".getScrollLeft()"), top -= scrollTop, left -= scrollLeft;
} catch (bypassException) {}
if (currentEl === fixedParent) break;
currentEl = currentEl.parentNode;
}
return Tellurium.createOffset(left, top);
}, Tellurium.runScript = function(script) {
var result = eval(script);
return result === undefined ? "[No Result]" : result === null ? "[Null Result]" : result;
}, Tellurium.focus = function(a) {
var b = Tellurium.getElement(a);
if (!b) throw {
message: Tellurium.invalidLocatorMessage("focus", a)
};
b.focus();
}, Tellurium.blur = function(a) {
var b = Tellurium.getElement(a);
if (!b) throw {
message: Tellurium.invalidLocatorMessage("blur", a)
};
b.blur();
}, Tellurium.getProperty = function(a, b) {
var c = Tellurium.getElement(a);
if (!c) throw {
message: Tellurium.invalidLocatorMessage("getProperty", a)
};
return c[b];
}, Tellurium.setProperty = function(a, b, c) {
var d = Tellurium.getElement(a);
if (!d) throw {
message: Tellurium.invalidLocatorMessage("setProperty", a)
};
d[b] = c;
}, Tellurium.getStyleProperty = function(a, b) {
var c = Tellurium.getElement(a);
if (!c) throw {
message: Tellurium.invalidLocatorMessage("getStyleProperty", a)
};
var d = window.getComputedStyle(c, null);
return d[b];
}, Tellurium.setStyleProperty = function(a, b, c) {
var d = Tellurium.getElement(a);
if (!d) throw {
message: Tellurium.invalidLocatorMessage("setStyleProperty", a)
};
d.style[b] = c;
}, Tellurium.isElementPresent = function(a) {
var b = Tellurium.getElement(a);
return b ? !0 : !1;
}, Tellurium.isElementVisible = function(a) {
var b = Tellurium.getElement(a);
if (!b) return !1;
if (b.style.display === "none") return !1;
var c = Tellurium.getElementXPath(b, !1) + "/ancestor::*", d = document.evaluate(c, document, null, XPathResult.ANY_TYPE, null);
while (b = d.iterateNext()) if (b.style.display === "none") return !1;
return !0;
}, Tellurium.revealElement = function(a) {
var b = Tellurium.getElement(a);
if (!b) return !1;
var c = Tellurium.findScrollerAncestor(b);
if (!c) return !1;
try {
Tellurium.scrollToElement(c, b);
} catch (d) {
return !1;
}
return !0;
}, Tellurium.findScrollerAncestor = function(a) {
var b = Tellurium.getElement(a);
if (!b) return null;
if (b.style.display === "none") return null;
if (b.offsetTop == undefined || b.offsetTop == null) return null;
var c = !1, d = null, e = Tellurium.getElementXPath(b, !1) + "/ancestor::*", f = document.evaluate(e, document, null, XPathResult.ANY_TYPE, null);
while (d = f.iterateNext()) {
if (d.style.display === "none") return null;
try {
Tellurium.getEnyoScroller(d, "findScrollerAncestor");
} catch (g) {
continue;
}
c = !0;
break;
}
return c ? d : null;
}, Tellurium.getWidth = function(a) {
var b = Tellurium.getElement(a);
if (!b) throw {
message: Tellurium.invalidLocatorMessage("getWidth", a)
};
return Tellurium.getDimensions(b).width;
}, Tellurium.getHeight = function(a) {
var b = Tellurium.getElement(a);
if (!b) throw {
message: Tellurium.invalidLocatorMessage("getHeight", a)
};
return Tellurium.getDimensions(b).height;
}, Tellurium.getViewportOffsetTop = function(a) {
var b = Tellurium.getElement(a);
if (!b) throw {
message: Tellurium.invalidLocatorMessage("getViewportOffsetTop", a)
};
return Tellurium.viewportOffset(b).top;
}, Tellurium.getViewportOffsetLeft = function(a) {
var b = Tellurium.getElement(a);
if (!b) throw {
message: Tellurium.invalidLocatorMessage("getViewportOffsetLeft", a)
};
return Tellurium.viewportOffset(b).left;
}, Tellurium.getMetrics = function(a) {
var b = Tellurium.getElement(a);
if (!b) throw {
message: Tellurium.invalidLocatorMessage("getMetrics", a)
};
var c = Tellurium.viewportOffset(b), d = Tellurium.getDimensions(b), e = {
width: d.width,
height: d.height,
left: c.left,
top: c.top
};
return e;
}, Tellurium.isWordInString = function(a, b) {
var c = a.split(" ");
for (var d = 0; d < c.length; d++) if (c[d] === b) return !0;
return !1;
}, Tellurium.invalidLocatorMessage = function(a, b) {
return a + "() in TelluriumNub - invalid locator or element " + Tellurium.getLocatorInfo(b);
};

// palm/tellurium/cards.js

Tellurium.getViewNameByPaneId = function(paneId) {
if (!Tellurium.enyo.windows.getActiveWindow()) throw {
message: "getViewNameByPaneId() in TelluriumNub - app stage is not the active window."
};
var viewName = eval("Tellurium.enyo.windows.getActiveWindow().enyo.$." + paneId + ".getViewName()");
return viewName;
}, Tellurium.handleResize = function() {
var a = {};
a.type = "windowResize", a.width = window.innerWidth, a.height = window.innerHeight, Tellurium.notifyEvent(a);
}, Tellurium.defaultStageActivated = Mojo.stageActivated, Mojo.stageActivated = function() {
Tellurium.defaultStageActivated();
var a = {};
a.type = "windowActivate", a.stageId = Tellurium.stageId, Tellurium.notifyEvent(a), Tellurium.isActive = !0;
}, Tellurium.defaultStageDeactivated = Mojo.stageDeactivated, Mojo.stageDeactivated = function(a) {
Tellurium.defaultStageDeactivated();
var b = {};
b.type = "windowDeactivate", b.stageId = Tellurium.stageId, Tellurium.notifyEvent(b), Tellurium.isActive = !1, Tellurium.inVerifyDialog = !1, Tellurium.metaDown = !1;
}, Tellurium.closeStage = function() {
console.log("ENYO EVENT : closeStage  "), window.close();
}, Tellurium.activateStage = function() {
Tellurium.enyo.windows.activateWindow(window);
}, Tellurium.deactivateStage = function() {
Tellurium.enyo.windows.deactivateWindow(window);
}, Tellurium.isStageActive = function() {
return typeof Tellurium.enyo.windows.getActiveWindow() == "object" ? !0 : !1;
}, Tellurium.getStageYOffset = function() {
var a = 0;
switch (Tellurium.stageType) {
case "card":
case "childcard":
a = screen.height !== window.innerHeight ? 28 : 0;
break;
case "dashboard":
a = Tellurium.isActive ? screen.height - window.innerHeight : screen.height - 28;
break;
case "banneralert":
case "activebanner":
a = screen.height - 28;
break;
case "popupalert":
a = screen.height - window.innerHeight;
}
return a;
}, Tellurium.back = function() {
Tellurium.keyEvent(document, "keydown", 27, 27, !1, !1, !1, !1);
}, Tellurium.getHtmlSource = function() {
return Tellurium.getTopElement().getElementsByTagName("html")[0].innerHTML;
};

// palm/tellurium/widgets.js

Tellurium.toggleMenu = function(menu) {
return eval("Tellurium.enyo.windows.getActiveWindow().enyo.$." + menu + ".toggleOpen()");
}, Tellurium.menuShow = function(menu) {
return eval("Tellurium.enyo.windows.getActiveWindow().enyo.$." + menu + ".show()");
}, Tellurium.menuHide = function(menu) {
return eval("Tellurium.enyo.windows.getActiveWindow().enyo.$." + menu + ".hide()");
}, Tellurium.isMenuVisible = function(a) {
throw {
message: "isMenuVisible in TelluriumNub is an invalid method for enyo apps."
};
}, Tellurium.toggleMenuVisible = function(a) {
throw {
message: "toggleMenuVisible in TelluriumNub is an invalid method for enyo apps."
};
}, Tellurium.getMenuCommands = function(a) {
throw {
message: "getMenuCommands in TelluriumNub is an invalid method for enyo apps."
};
}, Tellurium.sendMenuCommand = function(a) {
throw {
message: "sendMenuCommand in TelluriumNub is an invalid method for enyo apps."
};
}, Tellurium.getIndexFromList = function(a, b) {
throw {
message: "getIndexFromList in TelluriumNub is an invalid method for enyo apps."
};
}, Tellurium.getListItems = function(a, b, c) {
throw {
message: "getListItems in TelluriumNub is an invalid method for enyo apps."
};
}, Tellurium.getListLength = function(a) {
throw {
message: "getListLength in TelluriumNub is an invalid method for enyo apps."
};
}, Tellurium.getNodeCount = function(a) {
var b, c = 0, d = document.evaluate(a, document, null, XPathResult.ANY_TYPE, null);
while (b = d.iterateNext()) c++;
return c;
}, Tellurium.revealListItem = function(a) {
throw {
message: "revealListItem in TelluriumNub is an invalid method for enyo apps."
};
}, Tellurium.getListItemJsonObject = function(a) {
throw {
message: "getListItemJsonObject in TelluriumNub is an invalid method for enyo apps."
};
}, Tellurium.getListItemMetrics = function(a, b) {
throw {
message: "getListItemMetrics in TelluriumNub is an invalid method for enyo apps."
};
}, Tellurium.textFieldGetValue = function(a) {
throw {
message: "textFieldGetValue in TelluriumNub is an invalid method for enyo apps."
};
}, Tellurium.textFieldSetValue = function(a, b) {
throw {
message: "textFieldSetValue in TelluriumNub is an invalid method for enyo apps."
};
}, Tellurium.textFieldGetCursorPosition = function(a) {
throw {
message: "textFieldGetCursorPosition in TelluriumNub is an invalid method for enyo apps."
};
}, Tellurium.textFieldSetCursorPosition = function(a, b, c) {
throw {
message: "textFieldSetCursorPosition in TelluriumNub is an invalid method for enyo apps."
};
}, Tellurium.isScrolling = function(a) {
var b = Tellurium.getEnyoScroller(a, "isScrolling");
if (b.isScrolling) return b.isScrolling() ? !0 : !1;
if (b.$.scroll.isScrolling) return b.$.scroll.isScrolling() ? !0 : !1;
throw {
message: "isScrolling() in TelluriumNub - locatorOrElement does not appear to be an enyo scroller " + Tellurium.getLocatorInfo(a)
};
}, Tellurium.getScrollerPositionMetrics = function(a) {
var b = Tellurium.getEnyoScroller(a, "getScrollerPositionMetrics");
if (b.getScrollLeft && b.getScrollTop) {
var c = {
left: b.getScrollLeft(),
top: b.getScrollTop()
};
return c;
}
if (b.$.scroll.getScrollLeft && b.$.scroll.getScrollTop) {
var c = {
left: b.$.scroll.getScrollLeft(),
top: b.$.scroll.getScrollTop()
};
return c;
}
throw {
message: "getScrollerPositionMetrics() in TelluriumNub - no getScrollLeft/getScrollTop methods for this scroller type " + Tellurium.getLocatorInfo(a)
};
}, Tellurium.scrollerOffset = function(a, b) {
var c = Tellurium.getElement(b);
if (!c) throw {
message: Tellurium.invalidLocatorMessage("scrollerOffset", b)
};
var d = Tellurium.getEnyoScroller(a, "scrollerOffset").node, e = c, f = 0, g = 0;
while (e && e !== d) f += e.offsetTop, g += e.offsetLeft, e !== c && (f += e.clientTop, g += e.clientLeft), e = e.offsetParent;
return Tellurium.createOffset(g, f);
}, Tellurium.scrollToBottom = function(a) {
var b = Tellurium.getEnyoScroller(a, "scrollToBottom");
if (b.scrollToBottom) b.scrollToBottom(); else if (b.$.scroll.scrollToBottom) b.$.scroll.scrollToBottom(); else throw {
message: "scrollToBottom() in TelluriumNub - no scrollToBottom method for this scroller type " + Tellurium.getLocatorInfo(a)
};
}, Tellurium.scrollToTop = function(a) {
var b = Tellurium.getEnyoScroller(a, "scrollToTop");
if (b.scrollTo) b.scrollTo(0, 0); else if (b.$.scroll.scrollTo) b.$.scroll.scrollTo(0, 0); else throw {
message: "scrollToTop() in TelluriumNub - no scrollTo method for this scroller type " + Tellurium.getLocatorInfo(a)
};
}, Tellurium.scrollToElement = function(a, b) {
var c = Tellurium.getElement(b);
if (!c) throw {
message: Tellurium.invalidLocatorMessage("scrollToElement", b)
};
var d = Tellurium.getEnyoScroller(a, "scrollToElement");
if (d.scrollTo) d.scrollTo(Tellurium.scrollerOffset(d.node, c).top, 0); else if (d.$.scroll.scrollTo) d.$.scroll.scrollTo(Tellurium.scrollerOffset(d.node, c).top, 0); else throw {
message: "scrollToElement() in TelluriumNub - no scrollTo method for this scroller type " + Tellurium.getLocatorInfo(b)
};
}, Tellurium.scrollToViewable = function(a, b, c) {
var d = Tellurium.getEnyoScroller(a, "scrollToViewable");
if (d.scrollTo) d.scrollTo(c, b); else if (d.$.scroll.scrollTo) d.$.scroll.scrollTo(c, b); else throw {
message: "scrollToViewable() in TelluriumNub - no scrollTo method for this scroller type " + Tellurium.getLocatorInfo(a)
};
}, Tellurium.getEnyoScroller = function(locatorOrElement, callerName) {
var msgPrefix = callerName + "() in TelluriumNub - ", scrollerElement = Tellurium.getElement(locatorOrElement);
if (!scrollerElement) throw {
message: Tellurium.invalidLocatorMessage(callerName, locatorOrElement)
};
if (!scrollerElement.id) throw {
message: msgPrefix + "locatorOrElement found, but it has no 'id' property " + Tellurium.getLocatorInfo(locatorOrElement)
};
if (!Tellurium.enyo.windows.getActiveWindow()) throw {
message: msgPrefix + "this app stage is not the active window."
};
var enyoScroller = eval("Tellurium.enyo.windows.getActiveWindow().enyo.$." + scrollerElement.id);
if (enyoScroller && (enyoScroller.isScrolling || enyoScroller.$.scroll.isScrolling)) return enyoScroller;
throw {
message: msgPrefix + "locatorOrElement does not appear to be an enyo scroller " + Tellurium.getLocatorInfo(locatorOrElement)
};
};

// palm/tellurium/startup.js

enyo.requiresWindow(function() {
if (window.PalmSystem) {
var a = window.enyo.xhr.request({
url: Tellurium.nubPath + "tellurium_config.json",
sync: !0
}), b = a && a.responseText;
if (!b || !b.length) return;
window.addEventListener("load", function() {
Tellurium.setup(window.enyo), console.log("Tellurium loading...");
}, !1);
}
});
