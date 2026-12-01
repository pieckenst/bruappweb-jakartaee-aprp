 
<%--  
    Document   : index
    Created on : 17 сент. 2026 г., 23:05:19
    Author     : rsncra
--%>

<%@page contentType="text/html" pageEncoding="UTF-8"%>

<!DOCTYPE html>
<html lang="ru">
    <head>

        <meta http-equiv="Content-Type"
              content="text/html; charset=UTF-8">

        <meta name="viewport"
              content="width=device-width, initial-scale=1.0">

        <title>Лабораторный практикум</title>

        <script
            src="enyo/framework/enyo.js"
            launch="debug=true">
        </script>

    </head>

    <body>

        <!--
            Server-side data.
            These elements exist before the Enyo application is created.
        -->
        <div id="server-data" style="display: none;">

            <span id="server-container"><%= application.getServerInfo() %></span>

            <span id="server-java"><%= System.getProperty("java.version") %></span>

            <span id="server-vm"><%= System.getProperty("java.vm.name") %></span>

            <span id="server-os"><%= System.getProperty("os.name") %></span>

            <span id="server-os-version"><%= System.getProperty("os.version") %></span>

            <span id="server-architecture"><%= System.getProperty("os.arch") %></span>

        </div>

        <!-- Enyo application -->
        <div id="app"></div>


        <!--
            At this point the body has been parsed and #app exists.
        -->
        <script>
            new ServerInformationApp().renderInto(
                document.getElementById("app")
            );

            enyo.ready();
        </script>

    </body>
</html>
 
