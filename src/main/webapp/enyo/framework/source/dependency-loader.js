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
