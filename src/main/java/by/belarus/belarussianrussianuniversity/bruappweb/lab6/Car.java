package by.belarus.belarussianrussianuniversity.bruappweb.lab6;

/** Модель предметной области. Объект неизменяем после создания. */
public final class Car {
    private final int id;
    private final String model;
    private final long price;

    public Car(int id, String model, long price) {
        this.id = id;
        this.model = model;
        this.price = price;
    }

    public int getId() { return id; }
    public String getModel() { return model; }
    public long getPrice() { return price; }
}
