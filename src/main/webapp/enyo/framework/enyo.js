/* Enyo v1.0 | Copyright 2011-2012 Hewlett-Packard Development Company, L.P. | enyojs.com | enyojs.com/license */
// we may have been assigned an enyo instance by a window opener
enyo = window.enyo || {};

(function(){
	var thisScript = "enyo.js";
	// FIXME: Iframes don't have PalmSystem atm, so we need to work around it.
	try {
		if (!window.PalmSystem && window.parent && window.parent.PalmSystem) {
			window.PalmSystem = window.parent.PalmSystem;
		}
	} catch (e) { /* Cross-origin embedding is permitted. */ }
	// URL arguments remain available to apps, but cannot select executable boot resources.
	var parseUrlArgs = function(inUrlArgs, trusted) {
		var args = inUrlArgs.split("&"), boot = {app:1,enyoPath:1,debug:1,manual:1,build:1};
		for (var i=0; i<args.length; i++) {
			if (!args[i]) continue;
			var at=args[i].indexOf("="), key=at<0?args[i]:args[i].slice(0,at), value=at<0?true:args[i].slice(at+1);
			if (key==="__proto__" || key==="constructor" || key==="prototype" || (!trusted && Object.prototype.hasOwnProperty.call(boot,key))) continue;
			enyo.args[key]=value;
		}
	};
	var locateScript = function(inName) {
		var scripts = document.getElementsByTagName("script"), current=document.currentScript;
		for (var i=-1; i<scripts.length; i++) {
			var s=i<0?current:scripts[i]; if(!s)continue;
			var src=(s.getAttribute("src")||"").split(/[?#]/)[0];
			if(src.slice(-inName.length)===inName){
				var launchArgs=s.getAttribute("launch");
				if(launchArgs)parseUrlArgs(launchArgs,true);
				return src.slice(0,-inName.length-1);
			}
		}
	};
	enyo.escapeBootAttribute=function(value){
		return String(value).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
	};
	var script=function(src,body){
		document.write('<script '+(src?'src="'+enyo.escapeBootAttribute(src)+'"':"")+' type="text/javascript">'+(body||"")+"</script>");
	};
	enyo.args={};
	parseUrlArgs(location.search.slice(1),false);
	var inferred=locateScript(thisScript);
	enyo.enyoPath=enyo.args.enyoPath||inferred||".";
	["debug","manual","build"].forEach(function(k){if(enyo.args[k]==="false"||enyo.args[k]==="0")enyo.args[k]=false;});

	// use debug mode only if explicitly indicated
	if (enyo.args.debug || enyo.args.manual) {
		// in debug mode, enyo maps to /source, where resources must reside
		enyo.enyoPath += "/source";
		// bootstrap loader
		script(enyo.enyoPath + "/dependency-loader.js");
		// auto-load dependency tree, unless explicitly prevented
		if (!enyo.args.manual) {
			script(null, 'enyo.depends("$enyo/enyo");');
		}
	} else {
		// in non-debug mode, enyo maps to /build, where resources must reside
		enyo.enyoPath += "/build";
		// use build mode if explicitly indicated, or if there is no builtin
		// TODO: we may have multiple versions of enyoBuiltin
		if (enyo.args.build || !window.enyoBuiltin) {
			enyo.isBuild = true;
			script(enyo.enyoPath + "/enyo-build.js");
		} 
		// otherwise, use builtin
		else {
			// initialize the builtin for this window context
			window.enyoBuiltin.setup(window);
		}
	}

	// boot the application
	script(enyo.args.app || "depends.js");
})();
