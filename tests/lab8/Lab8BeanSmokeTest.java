import by.belarus.belarussianrussianuniversity.bruappweb.lab8.Lab8Bean;
import by.belarus.belarussianrussianuniversity.bruappweb.lab8.Employee;

public class Lab8BeanSmokeTest {
    private static void check(boolean ok, String name) { if (!ok) throw new AssertionError(name); }
    public static void main(String[] args) {
        Lab8Bean bean = new Lab8Bean();
        check(bean.getVisibleEmployees().size() == 4, "initial list");
        bean.setSearchName("  иВАНОВ  "); bean.searchEmployees();
        check(bean.getVisibleEmployees().size() == 1, "case-insensitive filter");
        Employee selected = bean.getVisibleEmployees().get(0); bean.deleteEmployee(selected);
        check(bean.getVisibleEmployees().isEmpty(), "filtered delete");
        bean.setFio("Иванов Тест"); bean.setDepartment("ИТ"); bean.setAddress("Могилёв"); bean.setWage(23.5); bean.addEmployee();
        check(bean.getVisibleEmployees().size() == 1, "filtered add");
        bean.clearSearch(); check(bean.getVisibleEmployees().size() == 4, "reset");
        bean.setFio("Некорректный"); bean.setDepartment("ИТ"); bean.setAddress("Могилёв"); bean.setWage(Double.NaN); bean.addEmployee();
        check(bean.getVisibleEmployees().size() == 4, "NaN validation");
        System.out.println("PASS: search, filtered add/delete, reset, invalid wage");
    }
}
