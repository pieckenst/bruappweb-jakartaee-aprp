/* Live component bench, no mocked visual controls or backend writes. */
enyo.kind({name:"LunaShowcase",kind:"Control",className:"luna-demo",
    components:[
        {nodeTag:"a",content:"← Лабораторный практикум",domAttributes:{href:"index.jsp"}},
        {nodeTag:"h1",content:"Enyo · компоненты и движение"},
        {content:"Heritage / Onyx · webOS, Smartisan и ColorOS"},
        {className:"luna-demo-row",components:[
            {kind:"enyo.MotionButton",content:"Сменить тему",onclick:"theme"},
            {kind:"enyo.MotionButton",name:"settings",content:"Настройки интерфейса",onclick:"settings"},
            {kind:"enyo.MotionButton",content:"Узкая компоновка",onclick:"narrow"},
            {kind:"enyo.MotionButton",content:"Широкая компоновка",onclick:"wide"}
        ]},
        {name:"grid",className:"luna-demo-grid",components:[
            {kind:"enyo.LunaSurface",className:"luna-demo-card",components:[{nodeTag:"h2",content:"Панель и навигация"},{kind:"enyo.LunaToolbar",name:"stageToolbar",title:"Каталог",subtitle:"Независимые переходы",commands:[{id:"open",label:"Открыть"}],onCommand:"toolbarCommand",onBack:"toolbarBack"},{kind:"enyo.LunaQuickLaunch",items:[{id:"home",label:"Обзор",icon:"⌂"},{id:"files",label:"Записи",icon:"▤"}],selected:"home",onNavigate:"launchDemo"},{kind:"enyo.MotionButton",content:"Уведомление с действием",onclick:"toastDemo"}]},
            {kind:"enyo.LunaSurface",className:"luna-demo-card",components:[{nodeTag:"h2",content:"Оригинальные панели"},{kind:"Pane",name:"nativePane",style:"height:100px;position:relative;overflow:hidden",components:[{content:"Первое окно Pane"},{content:"Второе окно Pane"}]},{kind:"enyo.MotionButton",content:"Переключить Pane",onclick:"paneNext"},{kind:"enyo.MotionButton",content:"Открыть Toaster",onclick:"showToaster"},{kind:"Toaster",name:"toaster",modal:true,scrim:true,components:[{content:"Оригинальный Toaster"},{kind:"enyo.MotionButton",content:"Закрыть Toaster",onclick:"hideToaster"}]}]},
            {kind:"enyo.LunaSurface",className:"luna-demo-card",components:[{nodeTag:"h2",content:"Базовые контролы"},{kind:"CheckBox",name:"check"},{kind:"Input",hint:"Введите текст"},{kind:"Slider",position:35},{kind:"ProgressButton",name:"nativeProgress",position:45,progressText:"Выполнение",cancelable:true,onCancel:"cancelDemo"},{kind:"Spinner",showing:true},{kind:"Toolbar",name:"legacyToolbar",components:[{caption:"Один"},{caption:"Два"}]}]},
            {kind:"enyo.LunaSurface",className:"luna-demo-card",components:[{nodeTag:"h2",content:"Оригинальные контролы Enyo"},{kind:"ToggleButton",name:"legacySwitch",onLabel:"Вкл",offLabel:"Выкл"},{kind:"RadioGroup",components:[{caption:"Авто"},{caption:"Таблица"},{caption:"Карточки"}]},{kind:"DatePicker",name:"date",label:"Дата",value:new Date(2026,0,31)},{kind:"TimePicker",name:"time",label:"Время",is24HrMode:true,minuteInterval:5,value:new Date(2026,0,1,12,30)}]},
            {kind:"enyo.LunaSurface",className:"luna-demo-card",components:[{nodeTag:"h2",content:"Механические контролы"},
                {className:"luna-demo-row",components:[{kind:"enyo.LunaSwitch",name:"switcher",label:"Тестовый переключатель",onChange:"changed"},{content:"Перетяните ползунок или нажмите"}]},
                {kind:"enyo.LunaProgressText",name:"progress",value:38,label:"Готовность"},
                {className:"luna-demo-row",components:[{kind:"enyo.MotionButton",content:"− 10%",onclick:"minus"},{kind:"enyo.MotionButton",content:"+ 10%",onclick:"plus"}]}
            ]},
            {kind:"enyo.LunaSurface",className:"luna-demo-card",surface:"graphite",components:[{nodeTag:"h2",content:"Плавающие поверхности"},
                {kind:"enyo.MotionButton",name:"menuButton",content:"Команды",domAttributes:{type:"button","aria-haspopup":"dialog","aria-expanded":"false"},onclick:"menu"},
                {kind:"enyo.LunaCommandMenu",name:"commands",commands:[{id:"open",label:"Открыть"},{id:"edit",label:"Редактировать"},{id:"delete",label:"Удалить (демонстрация)",danger:true},{id:"disabled",label:"Недоступно",disabled:true}],onCommand:"command"},
                {content:"Графитовая поверхность остаётся тёмной в светлой теме."}
            ]},
            {kind:"enyo.LunaSurface",className:"luna-demo-card",surface:"inset",components:[{nodeTag:"h2",content:"Барабанный селектор"},
                {kind:"enyo.LunaWheelPicker",name:"wheel",items:["Январь","Февраль","Март","Апрель","Май","Июнь","Июль","Август","Сентябрь","Октябрь","Ноябрь","Декабрь"],index:2,label:"Месяц",onChange:"wheelChanged"}]},
            {kind:"enyo.LunaSurface",className:"luna-demo-card",components:[{nodeTag:"h2",content:"Строки и действия"},
                {kind:"enyo.LunaSwipeItem",label:"Сотрудник · пример",actionLabel:"Архив",onAction:"action"},
                {content:"Сдвиг влево или кнопка с многоточием открывают действие."}]},
            {kind:"enyo.LunaSurface",className:"luna-demo-card",components:[{nodeTag:"h2",content:"Стек представлений"},
                {kind:"enyo.LunaPageStack",name:"stack",components:[{content:"Первое представление"},{content:"Второе представление"},{content:"Третье представление"}]},
                {className:"luna-demo-row",components:[{kind:"enyo.MotionButton",content:"Вперёд",onclick:"forward"},{kind:"enyo.MotionButton",content:"Назад",onclick:"back"}]}
            ]},
            {kind:"enyo.LunaSurface",className:"luna-demo-card",components:[{nodeTag:"h2",content:"Быстрый индекс"},
                {kind:"enyo.LunaQuickIndex",entries:["А","Б","В","Г","Д","Е","Ж","З","И","К","Л","М"],onJump:"jump"}]},
            {kind:"enyo.LunaSurface",className:"luna-demo-card",components:[{nodeTag:"h2",content:"Интерполяция кадров"},
                {kind:"enyo.LunaFrameSequence",name:"frames",frames:["enyo/extensions/luna/assets/frame-0.svg","enyo/extensions/luna/assets/frame-1.svg","enyo/extensions/luna/assets/frame-2.svg"]},
                {className:"luna-demo-row",components:[{kind:"enyo.MotionButton",content:"Пуск",onclick:"play"},{kind:"enyo.MotionButton",content:"Обратно",onclick:"rewind"}]}
            ]},
            {kind:"enyo.LunaSurface",className:"luna-demo-card",components:[{nodeTag:"h2",content:"Индикаторы загрузки"},
                {className:"luna-demo-row",components:[{kind:"enyo.LunaSpinner",variant:"classic",label:"Классический"},{kind:"enyo.LunaSpinner",variant:"arc",label:"Дуга"},{kind:"enyo.LunaSpinner",variant:"orbit",label:"Орбита"},{kind:"enyo.LunaSpinner",variant:"cycle",label:"Составной"}]}]}
        ]},
        {name:"status",className:"luna-demo-status",domAttributes:{role:"status","aria-live":"polite"},content:"Готово"}
    ],
    rendered:function(){this.inherited(arguments);this.removeClass("enyo-fit");this.$.nativeProgress.setProgressText("Выполнение");if(!this._catalog)this._catalog=enyo.LunaCatalog.mount(this);},destroy:function(){if(this._catalog){this._catalog.destroy();this._catalog=null;}this.inherited(arguments);},settings:function(){enyo.LunaTheme.open(this.$.settings.hasNode());},
    toolbarCommand:function(){this.$.stageToolbar.navigate({title:"Запись",subtitle:"Просмотр сведений",canBack:true,commands:[{id:"open",label:"Далее"}]},"forward");},
    toolbarBack:function(){this.$.stageToolbar.navigate({title:"Каталог",subtitle:"Независимые переходы",commands:[{id:"open",label:"Открыть"}]},"back");},
    launchDemo:function(sender,id){this.$.status.setContent("Навигация: "+id);},
    toastDemo:function(){var self=this;enyo.LunaNotifications.show({message:"Операция завершена",actionLabel:"Подробнее",action:function(){self.$.status.setContent("Открыты сведения уведомления");}});},
    paneNext:function(){this.$.nativePane.selectViewByIndex((this.$.nativePane.getViewIndex()+1)%2,true);},
    showToaster:function(){this.$.toaster.open();},hideToaster:function(){this.$.toaster.close();},cancelDemo:function(){this.$.status.setContent("Запрошена отмена");},
    forward:function(){this.$.stack.push((this.$.stack.selected+1)%3);},back:function(){this.$.stack.back();},jump:function(sender,value){this.$.status.setContent("Индекс: "+value);},play:function(){this.$.frames.playTo(1,450);},rewind:function(){this.$.frames.playTo(0,450);},theme:function(){BruUI.toggleTheme();},narrow:function(){this.applyStyle("max-width","390px");},wide:function(){this.applyStyle("max-width",null);},
    changed:function(sender,value){this.$.status.setContent(value?"Включено":"Выключено");},minus:function(){this.$.progress.setValue(Math.max(0,this.$.progress.value-10));},plus:function(){this.$.progress.setValue(Math.min(100,this.$.progress.value+10));},
    menu:function(){this.$.commands.openFor(this.$.menuButton.hasNode());},command:function(sender,id){this.$.status.setContent("Команда: "+id);},
    wheelChanged:function(sender,event){this.$.status.setContent("Месяц: "+event.value);},action:function(){this.$.status.setContent("Демонстрационное действие выполнено. Данные не изменены.");}
});
