 
function getServerValue(id) {
    var element = document.getElementById(id);

    if (!element) {
        return "Unavailable";
    }

    return element.textContent.trim();
}


enyo.kind({
    name: "ServerInformationApp",

    kind: "VFlexBox",

    flex: 1,

    components: [

        {
            
  kind: "PageHeader",

    components: [

        {
            content: "Server Information",
            flex: 1
        },

        {
            kind: "Button",
            caption: "Refresh",
            onclick: "refreshPage"
        },

        {
            kind: "Button",
            caption: "Лабораторная №6",
            onclick: "openLab6"
        },

        {
            kind: "Button",
            caption: "Лабораторная №7",
            onclick: "openLab7"
        },

        {
            kind: "Button",
            caption: "Лабораторная №8",
            onclick: "openLab8"
        }

    ]

        },

        {
            kind: "Scroller",
            flex: 1,

            components: [

                {
                    kind: "Divider",
                    caption: "Runtime environment"
                },

                {
                    kind: "Item",

                    components: [

                        {
                            content: "Servlet container",
                            className: "info-label",
                            flex: 1
                        },

                        {
                            name: "containerValue",
                            content: "Loading...",
                            className: "info-value"
                        }

                    ]
                },

                {
                    kind: "Item",

                    components: [

                        {
                            content: "Java",
                            className: "info-label",
                            flex: 1
                        },

                        {
                            name: "javaValue",
                            content: "Loading...",
                            className: "info-value"
                        }

                    ]
                },

                {
                    kind: "Item",

                    components: [

                        {
                            content: "Virtual machine",
                            className: "info-label",
                            flex: 1
                        },

                        {
                            name: "vmValue",
                            content: "Loading...",
                            className: "info-value"
                        }

                    ]
                },

                {
                    kind: "Divider",
                    caption: "Operating system"
                },

                {
                    kind: "Item",

                    components: [

                        {
                            content: "Operating system",
                            className: "info-label",
                            flex: 1
                        },

                        {
                            name: "osValue",
                            content: "Loading...",
                            className: "info-value"
                        }

                    ]
                },

                {
                    kind: "Item",

                    components: [

                        {
                            content: "Version",
                            className: "info-label",
                            flex: 1
                        },

                        {
                            name: "osVersionValue",
                            content: "Loading...",
                            className: "info-value"
                        }

                    ]
                },

                {
                    kind: "Item",

                    components: [

                        {
                            content: "Architecture",
                            className: "info-label",
                            flex: 1
                        },

                        {
                            name: "architectureValue",
                            content: "Loading...",
                            className: "info-value"
                        }

                    ]
                },

                {
                    kind: "Divider",
                    caption: "Application"
                },

                {
                    kind: "Item",

                    components: [

                        {
                            content: "Application",
                            className: "info-label",
                            flex: 1
                        },

                        {
                            content: "bruappweb"
                        }

                    ]
                },

                {
                    kind: "Item",

                    components: [

                        {
                            content: "Platform",
                            className: "info-label",
                            flex: 1
                        },

                        {
                            content: "Jakarta EE"
                        }

                    ]
                }

            ]
        },

        {
            kind: "Toolbar",

            components: [

                {
                    content: "Server information"
                },

                {
                    kind: "Spacer"
                },

                {
                    caption: "Reload",
                    onclick: "refreshPage"
                }

            ]
        }

    ],
    
    
    


    rendered: function() {

        this.inherited(arguments);

        /*
         * The application has now been rendered and the JSP-generated
         * server-data elements definitely exist in the document.
         */

        this.$.containerValue.setContent(
            getServerValue("server-container")
        );

        this.$.javaValue.setContent(
            getServerValue("server-java")
        );

        this.$.vmValue.setContent(
            getServerValue("server-vm")
        );

        this.$.osValue.setContent(
            getServerValue("server-os")
        );

        this.$.osVersionValue.setContent(
            getServerValue("server-os-version")
        );

        this.$.architectureValue.setContent(
            getServerValue("server-architecture")
        );
    },
    
    


    refreshPage: function() {
        window.location.reload();
    },
    
    openLab6: function() {
    window.location.href = "my.htm";
},

openLab7: function() {
    window.location.href = "lab7.jsp";
},

openLab8: function() {
    window.location.href = "lab8.xhtml";
}
});
 
