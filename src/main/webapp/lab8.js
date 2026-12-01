enyo.kind({
    name: "Lab8Header",
    kind: "PageHeader",

    components: [
        {
            content: "Лабораторная работа №8",
            flex: 1
        },

        {
            kind: "Button",
            caption: "Главная",
            onclick: "goHome"
        }
    ],

    goHome: function () {

        window.location.href = "index.jsp";
    }
});


enyo.kind({
    name: "Lab8Footer",
    kind: "Toolbar",

    components: [

        {
            content: "Современные сетевые технологии"
        },

        {
            kind: "Spacer"
        },

        {
            content: "Jakarta Faces"
        }
    ]
});