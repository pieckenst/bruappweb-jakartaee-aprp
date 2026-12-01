package prst;

import java.io.Serializable;

public class Stud implements Serializable {

    private String fio;
    private int age;

    public Stud() {
    }

    public Stud(String fio, int age) {
        this.fio = fio;
        this.age = age;
    }

    public String getFio() {
        return fio;
    }

    public void setFio(String fio) {
        this.fio = fio;
    }

    public int getAge() {
        return age;
    }

    public void setAge(int age) {
        this.age = age;
    }
}