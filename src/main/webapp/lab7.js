enyo.kind({
    name: "Lab7App",
    kind: "VFlexBox",
    flex: 1,

    components: [
        {
            kind: "PageHeader",
            components: [
                {
                    content: "Лабораторная работа №7",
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
            className: "lab7-scroll-area",
            allowHtml: true
        },

        {
            kind: "Toolbar",
            components: [
                {
                    content: "Использование персистентных классов"
                },
                {
                    kind: "Spacer"
                },
                {
                    name: "status",
                    content: "База данных: проверка..."
                }
            ]
        }
    ],

    rendered: function() {
        this.inherited(arguments);

        this.renderPage();
        this.loadStudents();
    },

    renderPage: function() {

        var html =
            '<div class="lab7-page">' +

                '<div class="lab7-heading">' +
                    '<div class="lab7-title">' +
                        'Использование персистентных классов' +
                    '</div>' +
                    '<div class="lab7-subtitle">' +
                        'Hibernate + SQL Server' +
                    '</div>' +
                '</div>' +

                '<div class="lab7-section">' +
                    '<div class="lab7-section-title">' +
                        'Записи в базе данных' +
                    '</div>' +

                    '<div class="lab7-actions">' +
                        '<button ' +
                            'id="lab7-refresh" ' +
                            'class="lab7-button">' +
                            'Обновить' +
                        '</button>' +

                        '<input ' +
                            'id="lab7-search" ' +
                            'class="lab7-input" ' +
                            'type="text" ' +
                            'placeholder="Поиск по ФИО">' +

                        '<button ' +
                            'id="lab7-search-button" ' +
                            'class="lab7-button">' +
                            'Найти' +
                        '</button>' +
                    '</div>' +

                    '<div id="lab7-students">' +
                        '<div class="lab7-loading">' +
                            'Загрузка...' +
                        '</div>' +
                    '</div>' +
                '</div>' +

                '<div class="lab7-section">' +
                    '<div class="lab7-section-title">' +
                        'Добавить запись' +
                    '</div>' +

                    '<div class="lab7-form">' +
                        '<input ' +
                            'id="lab7-add-fio" ' +
                            'class="lab7-input" ' +
                            'type="text" ' +
                            'placeholder="ФИО">' +

                        '<input ' +
                            'id="lab7-add-age" ' +
                            'class="lab7-input lab7-age" ' +
                            'type="number" ' +
                            'min="0" ' +
                            'max="150" ' +
                            'placeholder="Возраст">' +

                        '<button ' +
                            'id="lab7-add" ' +
                            'class="lab7-button">' +
                            'Добавить' +
                        '</button>' +
                    '</div>' +
                '</div>' +

                '<div class="lab7-section">' +
                    '<div class="lab7-section-title">' +
                        'Редактировать запись' +
                    '</div>' +

                    '<div class="lab7-form">' +
                        '<input ' +
                            'id="lab7-edit-fio" ' +
                            'class="lab7-input" ' +
                            'type="text" ' +
                            'placeholder="ФИО">' +

                        '<input ' +
                            'id="lab7-edit-age" ' +
                            'class="lab7-input lab7-age" ' +
                            'type="number" ' +
                            'min="0" ' +
                            'max="150" ' +
                            'placeholder="Новый возраст">' +

                        '<button ' +
                            'id="lab7-edit" ' +
                            'class="lab7-button">' +
                            'Сохранить' +
                        '</button>' +
                    '</div>' +
                '</div>' +

                '<div class="lab7-section">' +
                    '<div class="lab7-section-title">' +
                        'Удалить запись' +
                    '</div>' +

                    '<div class="lab7-form">' +
                        '<input ' +
                            'id="lab7-delete-fio" ' +
                            'class="lab7-input" ' +
                            'type="text" ' +
                            'placeholder="ФИО">' +

                        '<button ' +
                            'id="lab7-delete" ' +
                            'class="lab7-button lab7-danger">' +
                            'Удалить' +
                        '</button>' +
                    '</div>' +
                '</div>' +

                '<div class="lab7-section lab7-theory">' +
                    '<div class="lab7-section-title">' +
                        'Структура Hibernate' +
                    '</div>' +

                    '<p>' +
                        '<b>Stud</b> — персистентный класс, ' +
                        'представляющий запись студента.' +
                    '</p>' +

                    '<p>' +
                        '<b>Stud.hbm.xml</b> — отображение полей ' +
                        'класса на столбцы таблицы.' +
                    '</p>' +

                    '<p>' +
                        '<b>hibernate.cfg.xml</b> — настройки ' +
                        'подключения Hibernate к SQL Server.' +
                    '</p>' +

                    '<p>' +
                        '<b>StudRepository</b> выполняет операции ' +
                        'Hibernate над персистентными объектами.' +
                    '</p>' +
                '</div>' +

            '</div>';

        this.$.content.setContent(html);

        this.bindEvents();
    },

    bindEvents: function() {

        var self = this;

        document.getElementById("lab7-refresh").onclick =
            function() {
                self.loadStudents();
            };

        document.getElementById("lab7-search-button").onclick =
            function() {
                self.searchStudents();
            };

        document.getElementById("lab7-add").onclick =
            function() {
                self.addStudent();
            };

        document.getElementById("lab7-edit").onclick =
            function() {
                self.editStudent();
            };

        document.getElementById("lab7-delete").onclick =
            function() {
                self.deleteStudent();
            };
    },

    loadStudents: function() {

        var self = this;

        fetch("lab7/api")
            .then(function(response) {
                if (!response.ok) {
                    throw new Error(
                        "HTTP " + response.status
                    );
                }

                return response.json();
            })
            .then(function(data) {
                self.renderStudents(data);
                self.$.status.setContent(
                    "База данных: подключена"
                );
            })
            .catch(function(error) {
                self.renderError(error);
                self.$.status.setContent(
                    "База данных: ошибка"
                );
            });
    },

    searchStudents: function() {

        var self = this;

        var value =
            document.getElementById(
                "lab7-search"
            ).value.trim();

        if (!value) {
            this.loadStudents();
            return;
        }

        fetch(
            "lab7/api/search?fio=" +
            encodeURIComponent(value)
        )
            .then(function(response) {
                if (!response.ok) {
                    throw new Error(
                        "HTTP " + response.status
                    );
                }

                return response.json();
            })
            .then(function(data) {
                self.renderStudents(data);
            })
            .catch(function(error) {
                self.renderError(error);
            });
    },

    addStudent: function() {

        var self = this;

        var fio =
            document.getElementById(
                "lab7-add-fio"
            ).value.trim();

        var age =
            document.getElementById(
                "lab7-add-age"
            ).value;

        this.postAction(
            "add",
            fio,
            age,
            function() {

                document.getElementById(
                    "lab7-add-fio"
                ).value = "";

                document.getElementById(
                    "lab7-add-age"
                ).value = "";

                self.loadStudents();
            }
        );
    },

    editStudent: function() {

        var self = this;

        var fio =
            document.getElementById(
                "lab7-edit-fio"
            ).value.trim();

        var age =
            document.getElementById(
                "lab7-edit-age"
            ).value;

        this.postAction(
            "update",
            fio,
            age,
            function() {
                self.loadStudents();
            }
        );
    },

    deleteStudent: function() {

        var self = this;

        var fio =
            document.getElementById(
                "lab7-delete-fio"
            ).value.trim();

        if (!fio) {
            window.alert("Введите ФИО.");
            return;
        }

        if (!window.confirm(
            "Удалить запись \"" + fio + "\"?"
        )) {
            return;
        }

        this.postAction(
            "delete",
            fio,
            "",
            function() {

                document.getElementById(
                    "lab7-delete-fio"
                ).value = "";

                self.loadStudents();
            }
        );
    },

    postAction: function(
        action,
        fio,
        age,
        callback
    ) {

        var self = this;

        var body =
            "action=" +
            encodeURIComponent(action) +
            "&fio=" +
            encodeURIComponent(fio) +
            "&age=" +
            encodeURIComponent(age);

        fetch(
            "lab7/api",
            {
                method: "POST",
                headers: {
                    "Content-Type":
                        "application/x-www-form-urlencoded; charset=UTF-8"
                },
                body: body
            }
        )
            .then(function(response) {
                return response.json();
            })
            .then(function(data) {

                if (!data.success) {
                    throw new Error(data.error);
                }

                callback();

            })
            .catch(function(error) {
                window.alert(error.message);
            });
    },

    renderStudents: function(students) {

        var target =
            document.getElementById(
                "lab7-students"
            );

        if (!students.length) {
            target.innerHTML =
                '<div class="lab7-empty">' +
                'Записи не найдены.' +
                '</div>';

            return;
        }

        var html =
            '<table class="lab7-table">' +
                '<thead>' +
                    '<tr>' +
                        '<th>ФИО</th>' +
                        '<th>Возраст</th>' +
                    '</tr>' +
                '</thead>' +
                '<tbody>';

        for (var i = 0; i < students.length; i++) {

            html +=
                '<tr>' +
                    '<td>' +
                        this.escapeHtml(
                            students[i].fio
                        ) +
                    '</td>' +
                    '<td class="lab7-age-cell">' +
                        students[i].age +
                    '</td>' +
                '</tr>';
        }

        html +=
                '</tbody>' +
            '</table>';

        target.innerHTML = html;
    },

    renderError: function(error) {

        document.getElementById(
            "lab7-students"
        ).innerHTML =
            '<div class="lab7-error">' +
                'Ошибка обращения к базе данных:<br>' +
                this.escapeHtml(error.message) +
            '</div>';
    },

    escapeHtml: function(value) {

        return String(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    },

    goHome: function() {
        window.location.href = "index.jsp";
    }
});