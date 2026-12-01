<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Лабораторная работа №7</title>

    <script
        src="enyo/framework/enyo.js"
        launch="debug=true">
    </script>

    <link
        rel="stylesheet"
        type="text/css"
        href="lab7.css">

    <script src="lab7.js"></script>
</head>

<body>

    <div id="lab7-app"></div>

    <script>
        new Lab7App().renderInto(
            document.getElementById("lab7-app")
        );

        enyo.ready();
    </script>

</body>
</html>