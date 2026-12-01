<%@page contentType="text/html" pageEncoding="UTF-8"%>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Лабораторная работа №6</title>

    <script
        src="<c:url value='/enyo/framework/enyo.js'/>"
        launch="debug=true">
    </script>

    <link
        rel="stylesheet"
        type="text/css"
        href="<c:url value='/lab6.css'/>">

    <script src="<c:url value='/lab6.js'/>"></script>
</head>

<body>
    <div id="lab6-app" data-base="<c:out value='${pageContext.request.contextPath}'/>/"></div>

    <%-- Серверное представление: carList передан через ModelAndView. --%>
    <template id="lab6-initial-cars">
        <c:choose>
            <c:when test="${empty carList}">
                <div class="lab6-empty">Автомобили не найдены.</div>
            </c:when>
            <c:otherwise>
                <table class="lab6-car-table">
                    <thead><tr><th>ID</th><th>Модель</th><th>Цена</th></tr></thead>
                    <tbody>
                        <c:forEach var="car" items="${carList}">
                            <tr>
                                <td><c:out value="${car.id}"/></td>
                                <td class="lab6-model"><c:out value="${car.model}"/></td>
                                <td class="lab6-price"><c:out value="${car.price}"/></td>
                            </tr>
                        </c:forEach>
                    </tbody>
                </table>
            </c:otherwise>
        </c:choose>
    </template>
    <noscript>Для интерактивных операций требуется JavaScript.</noscript>

    <script>
        new Lab6CarApp().renderInto(
            document.getElementById("lab6-app")
        );

        enyo.ready();
    </script>
</body>
</html>