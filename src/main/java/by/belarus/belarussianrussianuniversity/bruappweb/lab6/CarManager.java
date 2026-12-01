package by.belarus.belarussianrussianuniversity.bruappweb.lab6;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/** Серверная модель: хранение и операции над автомобилями. */
public final class CarManager {
    // Максимальное целое число, точно представимое в JavaScript.
    private static final long MAX_PRICE = 9_007_199_254_740_991L;
    private final List<Car> cars = new ArrayList<>(List.of(
        new Car(1, "SL 500", 20000),
        new Car(2, "607", 35000),
        new Car(3, "KIA", 15000),
        new Car(4, "Toyota", 25000)
    ));
    private int nextCarId = 5;

    public synchronized List<Car> getCars() {
        return List.copyOf(cars);
    }

    public synchronized Optional<Car> findByModel(String model) {
        String value = validateModel(model);
        return cars.stream().filter(c -> c.getModel().equalsIgnoreCase(value)).findFirst();
    }

    public synchronized Car addCar(String model, long price) {
        String value = validateModel(model);
        validatePrice(price, 1);
        Car car = new Car(nextCarId++, value, price);
        cars.add(car);
        return car;
    }

    public synchronized List<Car> findByMaxPrice(long maxPrice) {
        validatePrice(maxPrice, 0);
        return cars.stream().filter(c -> c.getPrice() <= maxPrice).toList();
    }

    private static String validateModel(String model) {
        if (model == null || model.isBlank()) {
            throw new IllegalArgumentException("Введите модель автомобиля.");
        }
        String value = model.strip();
        if (value.length() > 200) {
            throw new IllegalArgumentException("Название модели не должно превышать 200 символов.");
        }
        return value;
    }

    private static void validatePrice(long price, long min) {
        if (price < min || price > MAX_PRICE) {
            throw new IllegalArgumentException("Введите корректную целую цену.");
        }
    }
}
