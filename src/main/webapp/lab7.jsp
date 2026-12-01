<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Лабораторная работа №7</title>

    <script
        src="enyo/framework/enyo.js"
        launch="debug=true">
    </script>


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