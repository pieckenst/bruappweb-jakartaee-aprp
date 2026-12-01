package hiberlabvis;

import java.io.IOException;
import java.util.List;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import prst.Stud;

@WebServlet("/lab7/api/*")
public class StudServlet extends HttpServlet {

    private final StudRepository repository =
            new StudRepository();

    @Override
    protected void doGet(
            HttpServletRequest request,
            HttpServletResponse response)
            throws ServletException, IOException {

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        String path = request.getPathInfo();

        try {
            List<Stud> students;

            if ("/search".equals(path)) {
                String fio = request.getParameter("fio");

                if (fio == null) {
                    fio = "";
                }

                students = repository.search(fio);

            } else {
                students = repository.findAll();
            }

            response.getWriter().print(toJson(students));

        } catch (Exception ex) {
            sendError(response, ex);
        }
    }

    @Override
    protected void doPost(
            HttpServletRequest request,
            HttpServletResponse response)
            throws ServletException, IOException {

        request.setCharacterEncoding("UTF-8");

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        String action = request.getParameter("action");

        try {
            if ("add".equals(action)) {

                String fio =
                        request.getParameter("fio");

                int age =
                        Integer.parseInt(
                                request.getParameter("age")
                        );

                validateStudent(fio, age);

                repository.insert(
                        new Stud(fio.trim(), age)
                );

            } else if ("update".equals(action)) {

                String fio =
                        request.getParameter("fio");

                int age =
                        Integer.parseInt(
                                request.getParameter("age")
                        );

                validateStudent(fio, age);

                repository.updateAge(
                        fio.trim(),
                        age
                );

            } else if ("delete".equals(action)) {

                String fio =
                        request.getParameter("fio");

                if (fio == null || fio.trim().isEmpty()) {
                    throw new IllegalArgumentException(
                            "ФИО не указано."
                    );
                }

                repository.delete(fio.trim());

            } else {
                throw new IllegalArgumentException(
                        "Неизвестная операция."
                );
            }

            response.getWriter().print(
                    "{\"success\":true}"
            );

        } catch (Exception ex) {
            sendError(response, ex);
        }
    }

    private void validateStudent(String fio, int age) {

        if (fio == null || fio.trim().isEmpty()) {
            throw new IllegalArgumentException(
                    "ФИО не указано."
            );
        }

        if (age < 0 || age > 150) {
            throw new IllegalArgumentException(
                    "Возраст должен быть от 0 до 150."
            );
        }
    }

    private void sendError(
            HttpServletResponse response,
            Exception ex)
            throws IOException {

        response.setStatus(
                HttpServletResponse.SC_BAD_REQUEST
        );

        String message =
                ex.getMessage() != null
                    ? ex.getMessage()
                    : ex.getClass().getSimpleName();

        response.getWriter().print(
                "{\"success\":false,\"error\":\"" +
                escapeJson(message) +
                "\"}"
        );
    }

  private String toJson(List<Stud> students) {

    StringBuilder json =
            new StringBuilder("[");

    for (int i = 0; i < students.size(); i++) {

        Stud student = students.get(i);

        if (i > 0) {
            json.append(",");
        }

        json.append("{")
            .append("\"fio\":\"")
            .append(escapeJson(student.getFio()))
            .append("\",")
            .append("\"age\":")
            .append(student.getAge())
            .append("}");
    }

    json.append("]");

    return json.toString();
}

    private String escapeJson(String value) {

        return value
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\r", "\\r")
                .replace("\n", "\\n");
    }
}