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
    name: "Lab6CarApp",
    kind: "VFlexBox",
    flex: 1,

    components: [
        {
            kind: "PageHeader",
            components: [
                {
                    content: "Лабораторная работа №6",
                    flex: 1
                },
                {
                    kind: "Button",
                    caption: "Главная",
                    onclick: "goHome"
                }
            ]
        },

        {
            name: "content",
            flex: 1,
            className: "lab6-scroll-area",
            allowHtml: true
        },

        {
            kind: "Toolbar",
            components: [
                {
                    content: "Технология Model-View-Controller"
                },
                {
                    kind: "Spacer"
                },
                {
                    content: "bruappweb"
                }
            ]
        }
    ],

    rendered: function() {
        this.inherited(arguments);
        if (this.lab6Initialized) return;
        this.lab6Initialized = true;
        this.renderPage();
    },

    renderPage: function() {
        var html =
            '<div class="lab6-page">' +

                '<div class="lab6-heading">' +
                    '<div class="lab6-title">' +
                        'Технология Model-View-Controller' +
                    '</div>' +
                    '<div class="lab6-subtitle">' +
                        'Серверная модель Java — Spring MVC — JSP / Enyo' +
                    '</div>' +
                '</div>' +

                '<div class="lab6-section">' +
                    '<div class="lab6-section-title">' +
                        'Список автомобилей' +
                    '</div>' +

                    '<div id="lab6-car-list">' +
                        document.getElementById("lab6-initial-cars").innerHTML +
                    '</div>' +
                '</div>' +

                '<div class="lab6-section">' +
                    '<div class="lab6-section-title">' +
                        'Поиск цены по модели' +
                    '</div>' +

                    '<div class="lab6-form">' +
                        '<input ' +
                            'id="lab6-model-search" ' +
                            'class="lab6-input" ' +
                            'type="text" ' +
                            'placeholder="Введите модель">' +

                        '<button ' +
                            'id="lab6-find-button" ' +
                            'class="lab6-button" ' +
                            'type="button">' +
                            'Найти' +
                        '</button>' +
                    '</div>' +

                    '<div ' +
                        'id="lab6-search-result" ' +
                        'class="lab6-result">' +
                        'Введите модель и нажмите «Найти».' +
                    '</div>' +
                '</div>' +

                '<div class="lab6-section">' +
                    '<div class="lab6-section-title">' +
                        'Добавление автомобиля' +
                    '</div>' +

                    '<div class="lab6-form">' +
                        '<input ' +
                            'id="lab6-new-model" ' +
                            'class="lab6-input lab6-model-input" ' +
                            'type="text" ' +
                            'placeholder="Модель">' +

                        '<input ' +
                            'id="lab6-new-price" ' +
                            'class="lab6-input lab6-price-input" ' +
                            'type="number" ' +
                            'min="1" ' +
                            'placeholder="Цена">' +

                        '<button ' +
                            'id="lab6-add-button" ' +
                            'class="lab6-button" ' +
                            'type="button">' +
                            'Добавить' +
                        '</button>' +
                    '</div>' +
                '</div>' +

                '<div class="lab6-section">' +
                    '<div class="lab6-section-title">' +
                        'Автомобили не дороже указанной цены' +
                    '</div>' +

                    '<div class="lab6-form">' +
                        '<input ' +
                            'id="lab6-max-price" ' +
                            'class="lab6-input" ' +
                            'type="number" ' +
                            'min="0" ' +
                            'placeholder="Максимальная цена">' +

                        '<button ' +
                            'id="lab6-filter-button" ' +
                            'class="lab6-button" ' +
                            'type="button">' +
                            'Фильтровать' +
                        '</button>' +
                    '</div>' +

                    '<div id="lab6-filter-result">' +
                        document.getElementById("lab6-initial-cars").innerHTML +
                    '</div>' +
                '</div>' +

                '<div class="lab6-section lab6-theory">' +
                    '<div class="lab6-section-title">' +
                        'Краткое теоретическое содержание' +
                    '</div>' +

                    '<p>' +
                        '<b>Model</b> представляет данные приложения. ' +
                        'В данной работе моделью является автомобиль ' +
                        'с идентификатором, моделью и ценой. Данные хранятся в Java-классе CarManager на сервере.' +
                    '</p>' +

                    '<p>' +
                        '<b>View</b> представляет пользовательский интерфейс, ' +
                        'через который отображаются данные и вводятся параметры поиска.' +
                    '</p>' +

                    '<p>' +
                        '<b>Controller</b> обрабатывает действия пользователя ' +
                        'и связывает модель с представлением. MyController обрабатывает HTTP-запросы через Spring MVC.' +
                    '</p>' +
                '</div>' +

            '</div>';

        this.$.content.setContent(html);

        this.bindEvents();
        var cells = this.$.content.hasNode().querySelectorAll(".lab6-price");
        for (var i = 0; i < cells.length; i++) {
            cells[i].textContent = lab6FormatPrice(cells[i].textContent.trim());
        }
    },

    bindEvents: function() {
        var self = this;
        document.getElementById("lab6-find-button").onclick = function() { self.findPrice(); };
        document.getElementById("lab6-add-button").onclick = function() { self.addCar(); };
        document.getElementById("lab6-filter-button").onclick = function() { self.filterCars(); };
        document.getElementById("lab6-model-search").onkeydown = function(event) {
            if (event.key === "Enter" || event.keyCode === 13) self.findPrice();
        };
    },

    setBusy: function(busy) {
        this.lab6Busy = busy;
        ["lab6-find-button", "lab6-add-button", "lab6-filter-button"].forEach(function(id) {
            document.getElementById(id).disabled = busy;
        });
    },

    request: async function(path, options) {
        var response = await fetch(lab6Base() + path, options || { cache: "no-store" });
        var data;
        try { data = await response.json(); }
        catch (error) { throw new Error("Некорректный ответ сервера (HTTP " + response.status + ")."); }
        if (!response.ok) throw new Error(data.error || ("Ошибка HTTP " + response.status));
        return data;
    },

    findPrice: async function() {
        if (this.lab6Busy) return;
        var model = document.getElementById("lab6-model-search").value.trim();
        var result = document.getElementById("lab6-search-result");
        if (!model) { result.textContent = "Введите модель автомобиля."; return; }
        this.setBusy(true);
        result.textContent = "Поиск...";
        try {
            var car = await this.request("lab6/search.htm?" + new URLSearchParams({model: model}));
            result.innerHTML = "Цена автомобиля <b>" + lab6EscapeHtml(car.model) +
                "</b>: <b>" + lab6FormatPrice(car.price) + "</b>";
        } catch (error) {
            result.textContent = error.message;
        } finally { this.setBusy(false); }
    },

    addCar: async function() {
        if (this.lab6Busy) return;
        var modelInput = document.getElementById("lab6-new-model");
        var priceInput = document.getElementById("lab6-new-price");
        var model = modelInput.value.trim();
        var price = Number(priceInput.value);
        if (!model) { window.alert("Введите модель автомобиля."); return; }
        if (!priceInput.value.trim() || !Number.isSafeInteger(price) || price <= 0) {
            window.alert("Введите корректную целую цену."); return;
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
        } catch (error) { window.alert(error.message); }
        finally { this.setBusy(false); }
    },

    filterCars: async function() {
        if (this.lab6Busy) return;
        var input = document.getElementById("lab6-max-price");
        var result = document.getElementById("lab6-filter-result");
        var price = Number(input.value);
        if (!input.value.trim() || !Number.isSafeInteger(price) || price < 0) {
            window.alert("Введите корректную максимальную цену."); return;
        }
        this.setBusy(true);
        try {
            var list = await this.request("lab6/filter.htm?" + new URLSearchParams({maxPrice: String(price)}));
            result.innerHTML = lab6RenderCars(list);
        } catch (error) { window.alert(error.message); }
        finally { this.setBusy(false); }
    },

    goHome: function() {
        window.location.href = lab6Base() + "index.jsp";
    }
});
