/* Additional live SDK catalogue. These are actual controls, not image mockups. */
(function(){
 var M=enyo.LunaMotion,T=enyo.LunaTheme;
 enyo.kind({name:"LunaCatalogExtended",kind:"Control",className:"luna-demo-grid luna-catalog-grid",
  components:[
   {kind:"enyo.LunaSurface",className:"luna-demo-card",domAttributes:{"data-catalog":"controls"},components:[{nodeTag:"h2",content:"Оригинальные поля, кнопки и выбор"},
    {kind:"Button",caption:"Обычная кнопка",onclick:"buttonClicked"},{kind:"Button",caption:"Недоступная кнопка",disabled:true},
    {kind:"ActivityButton",name:"activity",caption:"Индикатор внутри кнопки",onclick:"toggleActivity"},
    {kind:"Input",name:"textInput",hint:"Обычный текст",value:"Тестовое значение"},{kind:"PasswordInput",name:"password",hint:"Пароль",value:"demo"},
    {kind:"SearchInput",name:"searchInput",hint:"Искать в каталоге",onChange:"searchChanged"},
    {kind:"ListSelector",name:"select",label:"Режим",items:[{caption:"Первый",value:0},{caption:"Второй",value:1},{caption:"Недоступный",value:2,disabled:true}],value:0,onChange:"selectionChanged"},
    {kind:"RadioGroup",name:"segments",components:[{caption:"Первый",value:0},{caption:"Второй",value:1},{caption:"Третий",value:2},{caption:"Четвёртый",value:3},{caption:"Пятый",value:4},{caption:"Шестой",value:5}]},
    {kind:"Toolbar",name:"tools",components:[{caption:"Открыть",onclick:"buttonClicked"},{caption:"Сохранить",onclick:"buttonClicked"},{caption:"Недоступно",disabled:true}]}]},
   {kind:"enyo.LunaSurface",className:"luna-demo-card",domAttributes:{"data-catalog":"panels"},components:[{nodeTag:"h2",content:"SlidingPane / SlidingView / FlexLayout"},
    {kind:"SlidingPane",name:"sliding",style:"height:180px;position:relative;overflow:hidden",multiViewMinWidth:500,components:[
     {width:"160px",components:[{kind:"enyo.LunaPanelHeader",title:"Разделы",icon:"folder"},{kind:"Scroller",flex:1,components:[{kind:"Item",content:"Первая запись"},{kind:"Item",content:"Вторая запись"},{kind:"Item",content:"Третья запись"}]}]},
     {flex:1,peekWidth:22,dragAnywhere:false,edgeDragging:true,components:[{kind:"GrabButton"},{kind:"enyo.LunaPanelHeader",title:"Сведения"},{kind:"Input",name:"panelInput",hint:"Состояние сохраняется"}]}]},
    {className:"luna-demo-row",components:[{kind:"enyo.MotionButton",content:"Левая панель",onclick:"leftPane"},{kind:"enyo.MotionButton",content:"Правая панель",onclick:"rightPane"}]},
    {kind:"HFlexBox",name:"flexDemo",style:"min-height:44px",components:[{content:"Фиксированная",style:"width:90px;background:#8882;padding:4px"},{content:"1 часть",flex:1,style:"background:#7195b333;padding:4px"},{content:"2 части",flex:2,style:"background:#7195b355;padding:4px"}]},
    {kind:"enyo.MotionButton",content:"Сменить Flexbox",onclick:"switchFlex"}]},
   {kind:"enyo.LunaSurface",className:"luna-demo-card",domAttributes:{"data-catalog":"surfaces"},components:[{nodeTag:"h2",content:"Диалоги, PopupList и декоратор"},
    {kind:"enyo.MotionButton",content:"Оригинальный ModalDialog",onclick:"modalOpen"},
    {kind:"ModalDialog",name:"modal",caption:"Сегментированный диалог",components:[{content:"Оригинальное модальное окно Enyo с независимым затемнением."},{className:"luna-dialog-actions",components:[{kind:"enyo.MotionButton",content:"Отмена",onclick:"modalClose"},{kind:"enyo.MotionButton",content:"Подтвердить",onclick:"modalConfirm"}]}]},
    {kind:"enyo.MotionButton",name:"listAnchor",content:"Открыть PopupList",onclick:"listOpen"},{kind:"PopupList",name:"popupList",items:["Январь","Февраль","Март"],onSelect:"popupSelected"},
    {kind:"enyo.LunaContextualPopupDecorator",name:"decorator",caption:"Контекстное окно",commands:[{id:"one",label:"Первое действие"},{id:"two",label:"Второе действие"},{id:"unavailable",label:"Недоступное",disabled:true}],onCommand:"decoratorChosen"},
    {kind:"enyo.MotionButton",content:"Выдвинуть Pullout",onclick:"pulloutOpen"},{kind:"enyo.LunaPullout",name:"pullout",title:"Выдвижная поверхность",flyInFrom:"bottom",modal:true,scrim:true,components:[{kind:"Input",hint:"Поле сохраняется"},{kind:"enyo.MotionButton",content:"Закрыть панель Pullout",onclick:"pulloutClose"}]}]},
   {kind:"enyo.LunaSurface",className:"luna-demo-card",domAttributes:{"data-catalog":"lists"},components:[{nodeTag:"h2",content:"Оригинальный VirtualList и секционный список"},
    {kind:"VirtualList",name:"nativeList",style:"height:190px;position:relative",onSetupRow:"nativeRow",components:[{kind:"Item",name:"nativeItem",onclick:"nativeRowClicked"}]},
    {kind:"enyo.MotionButton",content:"Выделить диапазон 2–6",onclick:"range"},
    {kind:"enyo.LunaSectionList",name:"sectionList",label:"Каталог компонентов",multi:true,records:[{key:"a",label:"Button",section:"A",detail:"Оригинальный контроль"},{key:"b",label:"CheckBox",section:"A",detail:"Выбор с несколькими состояниями"},{key:"c",label:"VirtualList",section:"V",detail:"Виртуализация, flyweight"},{key:"d",label:"WheelPicker",section:"W",detail:"Инерционный селектор"},{key:"e",label:"Workspace",section:"W",detail:"Адаптивные панели"}],onSelectionChange:"sectionSelection"},
    {className:"luna-demo-row",components:[{kind:"enyo.MotionButton",content:"Выделить все компоненты",onclick:"selectAll"},{kind:"enyo.MotionButton",content:"Снять выделение компонентов",onclick:"clearAll"}]}]},
   {kind:"enyo.LunaSurface",className:"luna-demo-card",domAttributes:{"data-catalog":"indicators"},components:[{nodeTag:"h2",content:"Оригинальный ProgressBar и механический Slider"},
    {kind:"ProgressBar",name:"bar",position:35},{kind:"Slider",name:"slider",position:35,onChange:"sliderChange"},
    {kind:"enyo.LunaOperation",name:"operation",active:true,message:"Определённый прогресс стенда",progress:35},
    {kind:"enyo.MotionButton",content:"Неопределённый прогресс",onclick:"indeterminate"},{kind:"enyo.MotionButton",content:"Остановить индикатор",onclick:"idleOperation"}]},
   {kind:"enyo.LunaSurface",className:"luna-demo-card",domAttributes:{"data-catalog":"controls"},components:[{nodeTag:"h2",content:"Группы и разновидности оригинальных контролов"},
    {kind:"Group",caption:"Настройки",components:[{kind:"RoundedInput",hint:"Скруглённое поле"},{kind:"RoundedSearchInput",hint:"Поиск по группе"},{kind:"ToolInput",hint:"Поле панели"},{kind:"ToggleButton",onLabel:"Да",offLabel:"Нет"}]},
    {kind:"Divider",caption:"Раздел группы"},
    {kind:"TabGroup",name:"tabs",value:0,onChange:"tabChanged",components:[{caption:"Все",value:0},{caption:"Новые",value:1},{caption:"Архив",value:2}]},
    {kind:"RadioToolButtonGroup",name:"radioTools",onChange:"tabChanged",components:[{caption:"Список",value:0},{caption:"Карточки",value:1}]},
    {kind:"Toolbar",components:[{kind:"ToolButtonGroup",components:[{caption:"Назад",onclick:"bannerPrev"},{caption:"Вперёд",onclick:"bannerNext"}]}]},
    {kind:"PrevNextBanner",name:"banner",content:"Страница 1 из 5",previousDisabled:true,onPrevious:"bannerPrev",onNext:"bannerNext"}]},
   {kind:"enyo.LunaSurface",className:"luna-demo-card",domAttributes:{"data-catalog":"indicators"},components:[{nodeTag:"h2",content:"ProgressSlider и IntegerPicker"},{kind:"ProgressSlider",name:"buffered",position:35,barPosition:50,altBarPosition:80,onChange:"bufferedChanged"},{kind:"IntegerPicker",name:"integer",label:"Значение",min:0,max:10,value:3,onChange:"integerChanged"},{kind:"enyo.MotionButton",content:"Связать положение и прогресс",onclick:"lockProgress"},{kind:"Spinner",showing:true},{kind:"SpinnerLarge",showing:true}]},
   {kind:"enyo.LunaSurface",className:"luna-demo-card",domAttributes:{"data-catalog":"selectors"},components:[{nodeTag:"h2",content:"Календарный DatePicker"}, {kind:"DatePicker",name:"calendarPicker",label:"Календарная дата",lunaDatePresentation:"calendar",value:new Date(2028,1,29,14,30),onChange:"calendarChanged"},{kind:"enyo.LunaCalendar",name:"inlineCalendar",value:new Date(2028,1,29),onChange:"calendarChanged"}]},
   {kind:"enyo.LunaSurface",className:"luna-demo-card",domAttributes:{"data-catalog":"motion"},components:[{nodeTag:"h2",content:"Drawer, Carousel, ComponentSwap"},
    {kind:"Drawer",name:"drawer",caption:"Раскрываемая секция",open:true,components:[{kind:"Input",hint:"Введите текст перед сворачиванием"},{content:"Содержимое сохраняется при раскрытии."}]},
    {kind:"BasicCarousel",name:"carousel",style:"height:120px;position:relative;overflow:hidden",views:[{content:"Первая карточка",className:"luna-catalog-carousel-card"},{content:"Вторая карточка",className:"luna-catalog-carousel-card"},{content:"Третья карточка",className:"luna-catalog-carousel-card"}]},
    {className:"luna-demo-row",components:[{kind:"enyo.MotionButton",content:"Предыдущая карточка",onclick:"previousCard"},{kind:"enyo.MotionButton",content:"Следующая карточка",onclick:"nextCard"}]},
    {kind:"enyo.LunaComponentSwap",name:"swap",components:[{components:[{nodeTag:"strong",content:"Состояние A",domAttributes:{"data-luna-part":""}},{content:"Первая часть",domAttributes:{"data-luna-part":""}}]},{components:[{nodeTag:"strong",content:"Состояние B",domAttributes:{"data-luna-part":""}},{content:"Вторая часть",domAttributes:{"data-luna-part":""}}]}]},
    {kind:"enyo.MotionButton",content:"Сменить составные части",onclick:"swapParts"}]},
   {kind:"enyo.LunaSurface",className:"luna-demo-card",domAttributes:{"data-catalog":"adaptive"},components:[{nodeTag:"h2",content:"Поиск, заголовок и пустое состояние"},
    {kind:"enyo.LunaPanelHeader",title:"Каталог",detail:"Пять доступных компонентов",count:5,icon:"folder"},
    {kind:"enyo.LunaSearchView",name:"catalogSearch",items:[{label:"Button",category:"Контролы",detail:"Оригинальная кнопка"},{label:"ModalDialog",category:"Поверхности",detail:"Модальное окно"},{label:"SlidingPane",category:"Панели",detail:"Адаптивное представление"},{label:"VirtualList",category:"Списки",detail:"Flyweight"},{label:"WheelPicker",category:"Селекторы",detail:"Инерционный выбор"}],onChoose:"catalogChoose"},
    {kind:"enyo.LunaEmptyState",title:"Нет результатов",detail:"Измените поисковый запрос, чтобы снова увидеть компоненты.",actionLabel:"Сбросить поиск",onAction:"resetCatalogSearch"}]},
   {kind:"enyo.LunaSurface",className:"luna-demo-card",domAttributes:{"data-catalog":"theme"},components:[{nodeTag:"h2",content:"Материалы и состояния"}, {kind:"enyo.LunaSurface",surface:"graphite",components:[{content:"Независимая графитовая поверхность"},{kind:"enyo.MotionButton",content:"Команда поверхности",onclick:"buttonClicked"}]}, {kind:"CheckBox",checked:true},{kind:"CheckBox",checked:false},{kind:"CheckBox",checked:true,disabled:true},{kind:"ToggleButton",state:true},{kind:"RadioGroup",components:[{caption:"Выбранное"},{caption:"Обычное"}]},{kind:"Input",hint:"Поле с фокусом"},{kind:"Button",caption:"Переключить тему",onclick:"materialTheme"}]},
   {kind:"enyo.LunaSurface",className:"luna-demo-card",domAttributes:{"data-catalog":"stress"},components:[{nodeTag:"h2",content:"Жизненный цикл и прерывания"},
    {className:"luna-demo-row",components:[{kind:"enyo.MotionButton",content:"Быстрые переходы",onclick:"stressSwap"},{kind:"enyo.MotionButton",content:"Уничтожить в движении",onclick:"stressDestroy"},{kind:"enyo.MotionButton",content:"Смена темы в движении",onclick:"stressTheme"}]},
    {name:"stressHost",className:"luna-stress-host"},{name:"stressStatus",domAttributes:{role:"status"},content:"Сценарий не запущен"}]},
   {name:"catalogStatus",className:"luna-demo-status",domAttributes:{role:"status"},content:"Каталог готов"}
  ],
  buttonClicked:function(sender){this.$.catalogStatus.setContent("Нажато: "+(sender.caption||sender.content||"команда"));},
  tabChanged:function(sender,value){this.$.catalogStatus.setContent("Вариант: "+value);},
  bannerPrev:function(){this._bannerIndex=Math.max(1,(this._bannerIndex||1)-1);this.updateBanner();},bannerNext:function(){this._bannerIndex=Math.min(5,(this._bannerIndex||1)+1);this.updateBanner();},updateBanner:function(){this.$.banner.setContent("Страница "+this._bannerIndex+" из 5");this.$.banner.setPreviousDisabled(this._bannerIndex===1);this.$.banner.setNextDisabled(this._bannerIndex===5);},
  bufferedChanged:function(sender,value){this.$.catalogStatus.setContent("Положение: "+sender.position);},integerChanged:function(sender,value){this.$.catalogStatus.setContent("Целое: "+value);},lockProgress:function(){var c=this.$.buffered;c.setLockBar(!c.lockBar);this.$.catalogStatus.setContent(c.lockBar?"Связанный прогресс":"Независимый прогресс");},
  calendarChanged:function(sender,value){this.$.catalogStatus.setContent("Дата: "+value.toLocaleDateString("ru-RU"));},
  materialTheme:function(){BruUI.toggleTheme();},
  toggleActivity:function(){this.$.activity.setActive(!this.$.activity.active);},
  searchChanged:function(sender){this.$.catalogStatus.setContent("Поиск: "+sender.value);},selectionChanged:function(sender,value){this.$.catalogStatus.setContent("Выбрано: "+value);},
  leftPane:function(){this.$.sliding.selectViewByIndex(0,true);},rightPane:function(){this.$.sliding.selectViewByIndex(1,true);},
  switchFlex:function(){var c=this.$.flexDemo;enyo.LunaFlex.apply(c,c.lunaFlexMode==="modern"?"original":"modern");this.$.catalogStatus.setContent("Flexbox: "+c.lunaFlexMode);},
  modalOpen:function(){this.$.modal.openAtCenter();},modalClose:function(){this.$.modal.close();},modalConfirm:function(){this.$.modal.close();this.$.catalogStatus.setContent("Диалог подтверждён");},
  listOpen:function(){this.$.popupList.openAtControl(this.$.listAnchor);},popupSelected:function(sender,i){this.$.catalogStatus.setContent("PopupList: "+sender.fetchValue(i));},
  decoratorChosen:function(sender,id){this.$.catalogStatus.setContent("Декоратор: "+id);},
  pulloutOpen:function(){this.$.pullout.open();},pulloutClose:function(){this.$.pullout.close();},
  nativeRow:function(sender,i){if(i>=1000)return false;this.$.nativeItem.setContent("Оригинальная запись "+i);this.$.nativeItem.addRemoveClass("luna-catalog-selected",sender.isSelected(i));return true;},
  nativeRowClicked:function(sender,e){this.$.nativeList.select(e.rowIndex);},range:function(){this.$.nativeList.selectRange(2,6);this.$.catalogStatus.setContent("Выделено: "+this.$.nativeList.getSelectedRows().length);},
  sectionSelection:function(sender,keys){this.$.catalogStatus.setContent("Секционный выбор: "+keys.length);},selectAll:function(){this.$.sectionList.selectAllRecords();},clearAll:function(){this.$.sectionList.clearSelection();},
  sliderChange:function(sender,value){var p=Number(value);if(!Number.isFinite(p))p=sender.position;this.$.bar.setPosition(p);this.$.operation.update({active:true,phase:"transfer",message:"Определённый прогресс стенда",progress:p});},
  indeterminate:function(){this.$.operation.update({active:true,phase:"receiving",message:"Неопределённый прогресс",progress:null});},idleOperation:function(){this.$.operation.update({active:false});},
  previousCard:function(){this.$.carousel.previous();},nextCard:function(){this.$.carousel.next();},swapParts:function(){this.$.swap.setSelected(this.$.swap.selected?0:1);},
  catalogChoose:function(sender,item){this.$.catalogStatus.setContent("Компонент: "+item.label);},resetCatalogSearch:function(){this.$.catalogSearch.setQuery("");},
  _clearStress:function(){(this._stressTimers||[]).forEach(clearTimeout);this._stressTimers=[];if(this._stressControl){this._stressControl.destroy();this._stressControl=null;}},
  _newStress:function(){this._clearStress();var c=this._stressControl=new enyo.LunaPageStack({components:[{content:"Первое состояние"},{content:"Второе состояние"},{content:"Третье состояние"}]});c.renderInto(this.$.stressHost.hasNode());c.removeClass("enyo-fit");return c;},
  stressSwap:function(){var c=this._newStress(),self=this;this.$.stressStatus.setContent("Выполняется серия переходов");c.push(1);this._stressTimers.push(setTimeout(function(){c.push(2);},45),setTimeout(function(){c.back();},90),setTimeout(function(){self.$.stressStatus.setContent("Итоговое представление: "+(c.selected+1));},550));},
  stressDestroy:function(){var c=this._newStress(),self=this;c.push(1);this._stressTimers.push(setTimeout(function(){self._clearStress();self.$.stressStatus.setContent("Контрол уничтожен во время перехода");},45));},
  stressTheme:function(){var c=this._newStress(),self=this;c.push(1);this._stressTimers.push(setTimeout(function(){BruUI.toggleTheme();self.$.stressStatus.setContent("Тема изменена во время перехода");},45));},
  destroy:function(){this._clearStress();this.inherited(arguments);}
 });
 enyo.LunaCatalog={mount:function(showcase){var root=showcase.hasNode(),grid=showcase.$.grid.hasNode(),extra=new LunaCatalogExtended(),mount=document.createElement("div");root.insertBefore(mount,showcase.$.status.hasNode());extra.renderInto(mount);extra.removeClass("enyo-fit");var ext=extra.hasNode();
   // Place the extended catalogue before the live output, without rebuilding existing kinds.
   var labels={controls:"Контролы",panels:"Панели",surfaces:"Поверхности",lists:"Списки",indicators:"Индикаторы",selectors:"Селекторы",motion:"Движение",adaptive:"Адаптивность",theme:"Темизация",stress:"Стресс-тесты"};
   var order=["panels","panels","controls","selectors","controls","surfaces","selectors","lists","motion","lists","motion","indicators"];Array.from(grid.children).forEach(function(n,i){n.dataset.catalog=order[i]||"controls";});
   var nav=document.createElement("section");nav.className="luna-catalog-navigation";nav.setAttribute("aria-label","Каталог Enyo");
   var h=document.createElement("h2");h.textContent="Каталог · 10 разделов";nav.appendChild(h);
   var search=document.createElement("input");search.type="search";search.placeholder="Фильтр компонентов";search.setAttribute("aria-label","Фильтр каталога");nav.appendChild(search);
   var filters=document.createElement("div");filters.className="luna-catalog-filters";nav.appendChild(filters);var current="all",buttons={};
   function render(){var q=search.value.toLocaleLowerCase().trim();Array.from(root.querySelectorAll("[data-catalog]")).forEach(function(n){var section=n.dataset.catalog,match=current==="all"||section===current;n.hidden=!match||!!q&&!n.textContent.toLocaleLowerCase().includes(q);});Object.keys(buttons).forEach(function(k){buttons[k].setAttribute("aria-pressed",String(k===current));});}
   [["all","Все"]].concat(Object.entries(labels)).forEach(function(pair){var b=document.createElement("button");b.type="button";b.textContent=pair[1];b.onclick=function(){current=pair[0];render();};filters.appendChild(b);buttons[pair[0]]=b;});search.oninput=render;
   var prefs=document.createElement("div");prefs.className="luna-catalog-preferences";var fields={rendering:["Отрисовка",["Оригинальная","Объёмная","Векторная"]],density:["Плотность",["Компактная","Обычная","Сенсорная","TV"]],scale:["Масштаб",["85%","100%","115%","130%"]],motion:["Движение",["Обычное","Замедленное","Выкл"]],texture:["Фактура",["Гладкая","Полосы"]]};
   var selects={};function syncPreferences(){Object.keys(selects).forEach(function(key){selects[key].value=T.get(key);});}document.addEventListener("luna-themechange",syncPreferences);Object.keys(fields).forEach(function(key){var label=document.createElement("label"),s=document.createElement("select");label.append(document.createTextNode(fields[key][0]));s.setAttribute("aria-label",fields[key][0]);T.choices[key].forEach(function(value,i){var o=document.createElement("option");o.value=value;o.textContent=fields[key][1][i];s.appendChild(o);});selects[key]=s;s.value=T.get(key);s.onchange=function(){T.set(key,s.value);};label.appendChild(s);prefs.appendChild(label);});
   var theme=document.createElement("button");theme.type="button";theme.textContent="TV-фокус";theme.onclick=function(){BruUI.toggleLayout();theme.setAttribute("aria-pressed",String(document.documentElement.dataset.bruLayout==="tv"));};prefs.appendChild(theme);nav.appendChild(prefs);root.insertBefore(nav,grid);enyo.LunaSpatial.install(document,function(){return document.documentElement.dataset.bruLayout==="tv";});render();return {destroy:function(){document.removeEventListener("luna-themechange",syncPreferences);extra.destroy();mount.remove();nav.remove();}};
 }};
})();
