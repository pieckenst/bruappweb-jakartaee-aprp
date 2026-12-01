package by.belarus.belarussianrussianuniversity.bruappweb.lab8;

import java.io.Serializable;

public class Employee implements Serializable {

    private static final long serialVersionUID = 1L;

    private int id;
    private String fio;
    private String department;
    private String address;
    private double wage;

    public Employee() {
    }

    public Employee(int id,
                    String fio,
                    String department,
                    String address,
                    double wage) {

        this.id = id;
        this.fio = fio;
        this.department = department;
        this.address = address;
        this.wage = wage;
    }

    public int getId() {
        return id;
    }

    public void setId(int id) {
        this.id = id;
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
}