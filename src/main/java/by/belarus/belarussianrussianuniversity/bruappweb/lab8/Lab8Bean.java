package by.belarus.belarussianrussianuniversity.bruappweb.lab8;

import jakarta.faces.view.ViewScoped;
import jakarta.inject.Named;

import java.io.Serializable;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Named("lab8")
@ViewScoped
public class Lab8Bean implements Serializable {

    private static final long serialVersionUID = 1L;

    private List<Employee> employees;

    private String fio;
    private String department;
    private String address;
    private double wage;

    private String searchName;
    private String output;

    private int nextId = 5;

    public Lab8Bean() {

        employees = new ArrayList<>();

        employees.add(new Employee(
                1,
                "Иванов Иван Иванович",
                "Отдел кадров",
                "г. Могилёв, ул. Ленинская, 10",
                18.50
        ));

        employees.add(new Employee(
                2,
                "Петров Пётр Петрович",
                "Бухгалтерия",
                "г. Могилёв, ул. Первомайская, 25",
                22.00
        ));

        employees.add(new Employee(
                3,
                "Сидорова Анна Сергеевна",
                "Отдел информационных технологий",
                "г. Могилёв, ул. Космонавтов, 7",
                25.50
        ));

        employees.add(new Employee(
                4,
                "Козлов Алексей Викторович",
                "Администрация",
                "г. Могилёв, ул. Комсомольская, 14",
                20.00
        ));
    }

    public void addEmployee() {

        if (fio == null || fio.trim().isEmpty()) {

            output = "Необходимо указать ФИО сотрудника.";
            return;
        }

        if (department == null || department.trim().isEmpty()) {

            output = "Необходимо указать отдел.";
            return;
        }

        if (address == null || address.trim().isEmpty()) {

            output = "Необходимо указать адрес.";
            return;
        }

        if (wage <= 0) {

            output = "Оплата должна быть больше нуля.";
            return;
        }

        Employee employee = new Employee(
                nextId++,
                fio.trim(),
                department.trim(),
                address.trim(),
                wage
        );

        employees.add(employee);

        output = "Сотрудник успешно добавлен.";

        clearEmployeeForm();
    }

    public void deleteEmployee(Employee employee) {

        if (employee == null) {

            output = "Не удалось определить сотрудника.";
            return;
        }

        employees.remove(employee);

        output = "Сотрудник \"" +
                employee.getFio() +
                "\" удалён.";
    }

    public void searchEmployees() {

        if (searchName == null ||
                searchName.trim().isEmpty()) {

            output = "Введите фамилию для поиска.";
            return;
        }

        String search = searchName
                .trim()
                .toLowerCase(Locale.ROOT);

        List<Employee> result = new ArrayList<>();

        for (Employee employee : employees) {

            String employeeName = employee.getFio();

            if (employeeName != null &&
                    employeeName
                            .toLowerCase(Locale.ROOT)
                            .contains(search)) {

                result.add(employee);
            }
        }

        if (result.isEmpty()) {

            output = "Сотрудники не найдены.";

        } else {

            output =
                    "Найдено сотрудников: " +
                    result.size();
        }
    }

    public void clearSearch() {

        searchName = "";

        output = "Поиск сброшен.";
    }

    public void clearEmployeeForm() {

        fio = "";
        department = "";
        address = "";
        wage = 0;
    }

    public List<Employee> getEmployees() {
        return employees;
    }

    public void setEmployees(List<Employee> employees) {
        this.employees = employees;
    }

    public String getFio() {
        return fio;
    }

    public void setFio(String fio) {
        this.fio = fio;
    }

    public String getDepartment() {
        return department;
    }

    public void setDepartment(String department) {
        this.department = department;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public double getWage() {
        return wage;
    }

    public void setWage(double wage) {
        this.wage = wage;
    }

    public String getSearchName() {
        return searchName;
    }

    public void setSearchName(String searchName) {
        this.searchName = searchName;
    }

    public String getOutput() {
        return output;
    }

    public void setOutput(String output) {
        this.output = output;
    }
}