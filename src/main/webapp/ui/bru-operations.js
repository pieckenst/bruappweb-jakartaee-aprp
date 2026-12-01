/* Server-aware operation lifecycle and progressive enhancement of existing forms. */
(function(){
    var ui=window.BruUI,operation=null,host=null,state={active:false,phase:"idle",message:"",progress:null},searches=new Map();
    function ensure(){var footer=document.querySelector(".bru-footer");if(!footer)return null;if(operation&&host&&host.isConnected)return operation;if(operation)operation.destroy();host=document.createElement("div");host.className="bru-operation-slot";footer.insertBefore(host,footer.querySelector(".bru-live-status"));operation=new enyo.LunaOperation();operation.renderInto(host);operation.removeClass("enyo-fit");return operation;}
    function paint(){var c=ensure();if(c)c.update(state);}
    var busy=ui.busy;
    ui.busy=function(active,message){var result=busy.apply(this,arguments);state=active?{active:true,phase:"sending",message:message||"Отправка запроса…",progress:null}:{active:false,phase:"idle",message:"",progress:null};paint();return result;};
    ui.phase=function(phase,message,progress){if(!state.active)return false;state={active:true,phase:phase,message:message,progress:typeof progress==="number"?progress:null};paint();return true;};
    function decorate(){var ids=["lab6-model-search","lab7-search","searchForm:searchName"],seen=new Set();ids.forEach(function(id){var input=document.getElementById(id);if(!input)return;seen.add(input);var c=searches.get(input);if(!c){c=enyo.LunaSearch.attach(input);searches.set(input,c);}c.sync();});
        searches.forEach(function(c,input){if(!seen.has(input)){c.destroy();searches.delete(input);}});
    }
    var old=ui.decorate;ui.decorate=function(){var result=old.apply(this,arguments);decorate();return result;};
    ui.openSearch=function(input){var c=input&&enyo.LunaSearch.get(input);if(c)c.open();return input;};
})();
