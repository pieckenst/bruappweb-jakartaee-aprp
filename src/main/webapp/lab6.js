// Enyo отображает данные; все операции над моделью выполняются на Java-сервере.
function lab6Base() {
    return document.getElementById("lab6-app").getAttribute("data-base");
}

function lab6FormatPrice(price) {
    return Number(price).toLocaleString("ru-RU");
}

function lab6EscapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function lab6RenderCars(list) {
    if (!list.length) {
        return '<div class="lab6-empty">Автомобили не найдены.</div>';
    }

    var html =
        '<table class="lab6-car-table">' +
            '<thead>' +
                '<tr>' +
                    '<th>ID</th>' +
                    '<th>Модель</th>' +
                    '<th>Цена</th>' +
                '</tr>' +
            '</thead>' +
            '<tbody>';

    for (var i = 0; i < list.length; i++) {
        html +=
            '<tr>' +
                '<td>' + lab6EscapeHtml(list[i].id) + '</td>' +
                '<td class="lab6-model">' +
                    lab6EscapeHtml(list[i].model) +
                '</td>' +
                '<td class="lab6-price">' +
                    lab6FormatPrice(list[i].price) +
                '</td>' +
            '</tr>';
    }

    html +=
            '</tbody>' +
        '</table>';

    return html;
}

enyo.kind({
    name: "Lab6CarApp", kind: "BruShell", page: "lab6", technology: "Spring MVC · JSP · Enyo",
    rendered: function() {
        this.inherited(arguments);
        if (this.lab6Initialized) return;
        this.lab6Initialized = true;
        this.renderPage();
    },
    renderPage: function() {
        var initial = document.getElementById("lab6-initial-cars").innerHTML;
        var field = function(id,label,type,extra){return '<div class="bru-field"><label for="'+id+'">'+label+'</label><input id="'+id+'" type="'+type+'" '+(extra||'')+'></div>';};
        var btn = function(id,label,cls){return '<button type="button" id="'+id+'" class="'+(cls||'')+'">'+label+'</button>';};
        var list = BruUI.panel('Каталог автомобилей', '<div class="bru-record-tools"><span class="bru-count">Записей: <strong data-count-target="lab6-car-list">0</strong></span>'+BruUI.recordSwitcher()+'</div><div id="lab6-car-list">'+initial+'</div>');
        var filtered = BruUI.panel('Результаты фильтрации', '<div class="bru-record-tools"><span class="bru-count">Найдено: <strong data-count-target="lab6-filter-result">0</strong></span><button type="button" id="lab6-reset-filter">Сбросить</button></div><div id="lab6-filter-result">'+initial+'</div>');
        var find = BruUI.panel('Поиск цены по модели',field('lab6-model-search','Модель','text','placeholder="Например, KIA"')+btn('lab6-find-button','Найти','bru-primary')+'<div id="lab6-search-result" class="bru-result" role="status" style="margin-top:12px">Введите модель автомобиля.</div>');
        var add = BruUI.panel('Добавление автомобиля',field('lab6-new-model','Модель','text','maxlength="200"')+field('lab6-new-price','Цена','number','min="1" step="1"')+btn('lab6-add-button','Добавить автомобиль','bru-positive'));
        var filter = BruUI.panel('Фильтр по цене',field('lab6-max-price','Максимальная цена','number','min="0" step="1"')+btn('lab6-filter-button','Применить фильтр','bru-primary'));
        this.$.content.setContent('<div>'+BruUI.hero('06','Каталог автомобилей','Model · View · Controller — операции выполняются на Java-сервере')+'<div class="bru-workspace"><div class="bru-stack">'+list+filtered+'</div><div class="bru-stack bru-tools">'+find+add+filter+'</div></div>'+BruUI.theory('<p><b>Model:</b> Car и CarManager хранят модель и состояние на сервере.</p><p><b>View:</b> JSP / JSTL выводят начальное представление, Enyo обновляет интерфейс.</p><p><b>Controller:</b> MyController обрабатывает запросы Spring MVC и возвращает данные.</p>')+'</div>');
        this.bindEvents();
        this.$.content.hasNode().querySelectorAll('.lab6-price').forEach(function(cell){cell.textContent=lab6FormatPrice(cell.textContent.trim());});
        BruUI.mount();
    },

    bindEvents: function() {
        var self = this;
        document.getElementById("lab6-find-button").onclick = function() { self.findPrice(); };
        document.getElementById("lab6-add-button").onclick = function() { self.addCar(); };
        document.getElementById("lab6-filter-button").onclick = function() { self.filterCars(); };
        document.getElementById("lab6-reset-filter").onclick = function() { self.resetFilter(); };
        [["lab6-new-model","addCar"],["lab6-new-price","addCar"],["lab6-max-price","filterCars"]].forEach(function(pair){document.getElementById(pair[0]).onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();self[pair[1]]();}};});
        document.getElementById("lab6-model-search").onkeydown = function(event) {
            if (event.key === "Enter" || event.keyCode === 13) self.findPrice();
        };
    },

    setBusy: function(busy) {
        this.lab6Busy = busy;
        if (typeof BruUI !== "undefined") BruUI.busy(busy);
        ["lab6-find-button", "lab6-add-button", "lab6-filter-button", "lab6-reset-filter"].forEach(function(id) {
            var el = document.getElementById(id); if (el) el.disabled = busy;
        });
    },

    request: async function(path, options) {
        var response = await fetch(lab6Base() + path, options || { cache: "no-store" });
        BruUI.phase("receiving","Получение ответа…");
        var data;
        try { data = await response.json(); }
        catch (error) { throw new Error("Некорректный ответ сервера (HTTP " + response.status + ")."); }
        if (!response.ok) throw new Error(data.error || ("Ошибка HTTP " + response.status));
        BruUI.phase("rendering","Обновление представления…");
        return data;
    },

    findPrice: async function() {
        if (this.lab6Busy) return;
        var model = document.getElementById("lab6-model-search").value.trim();
        var result = document.getElementById("lab6-search-result");
        if (!model) { result.textContent = "Введите модель автомобиля."; return; }
        this.setBusy(true);
        result.innerHTML = '<span class="bru-spinner"></span>Поиск…';
        try {
            var car = await this.request("lab6/search.htm?" + new URLSearchParams({model: model}));
            result.innerHTML = "Цена автомобиля <b>" + lab6EscapeHtml(car.model) +
                "</b>: <b>" + lab6FormatPrice(car.price) + "</b>";
            this.message("Автомобиль найден.");
        } catch (error) {
            result.textContent = error.message; this.message(error.message,"error");
        } finally { this.setBusy(false); }
    },

    addCar: async function() {
        if (this.lab6Busy) return;
        var modelInput = document.getElementById("lab6-new-model");
        var priceInput = document.getElementById("lab6-new-price");
        var model = modelInput.value.trim();
        var price = Number(priceInput.value);
        if (!model) { this.message("Введите модель автомобиля.","error"); return; }
        if (!priceInput.value.trim() || !Number.isSafeInteger(price) || price <= 0) {
            this.message("Введите корректную целую цену.","error"); return;
        }
        this.setBusy(true);
        try {
            var data = await this.request("lab6/add.htm", {
                method: "POST",
                headers: {"Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"},
                body: new URLSearchParams({model: model, price: String(price)})
            });
            document.getElementById("lab6-car-list").innerHTML = lab6RenderCars(data.cars);
            document.getElementById("lab6-filter-result").innerHTML = lab6RenderCars(data.cars);
            document.getElementById("lab6-max-price").value = "";
            modelInput.value = "";
            priceInput.value = "";
            this.message("Автомобиль добавлен.");
        } catch (error) { this.message(error.message,"error"); }
        finally { this.setBusy(false); }
    },

    filterCars: async function() {
        if (this.lab6Busy) return;
        var input = document.getElementById("lab6-max-price");
        var result = document.getElementById("lab6-filter-result");
        var price = Number(input.value);
        if (!input.value.trim() || !Number.isSafeInteger(price) || price < 0) {
            this.message("Введите корректную максимальную цену.","error"); return;
        }
        this.setBusy(true);
        try {
            var list = await this.request("lab6/filter.htm?" + new URLSearchParams({maxPrice: String(price)}));
            result.innerHTML = lab6RenderCars(list);
            this.message("Найдено автомобилей: " + list.length);
        } catch (error) { this.message(error.message,"error"); }
        finally { this.setBusy(false); }
    },

    message: function(message, type) {
        if (typeof BruUI !== "undefined") BruUI.notify(message,type); else if(type==="error") window.alert(message);
    },
    resetFilter: async function() {
        if(this.lab6Busy)return;
        this.setBusy(true);
        try {var list=await this.request("lab6/cars.htm");document.getElementById("lab6-filter-result").innerHTML=lab6RenderCars(list);document.getElementById("lab6-max-price").value="";this.message("Фильтр сброшен.");}
        catch(error){this.message(error.message,"error");}finally{this.setBusy(false);}
    },
    goHome: function() {
        window.location.href = lab6Base() + "index.jsp";
    }
});
