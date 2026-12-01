import by.belarus.belarussianrussianuniversity.bruappweb.lab6.CarManager;
import java.util.concurrent.Executors;
import java.util.HashSet;

public class CarManagerSmokeTest {
    static void check(boolean value, String name) {
        if (!value) throw new AssertionError(name);
        System.out.println("PASS: " + name);
    }
    static boolean rejected(Runnable action) {
        try { action.run(); return false; }
        catch (IllegalArgumentException ex) { return true; }
    }
    public static void main(String[] args) throws Exception {
        CarManager manager = new CarManager();
        check(manager.getCars().size() == 4, "initial data");
        check(manager.findByModel(" kia ").orElseThrow().getPrice() == 15000, "case-insensitive search");
        check(manager.findByModel("missing").isEmpty(), "missing model");
        check(manager.findByMaxPrice(25000).size() == 3, "inclusive price filter");
        check(manager.findByMaxPrice(0).isEmpty(), "empty result");
        var snapshot = manager.getCars();
        var car = manager.addCar("  Лада <Тест>  ", 12000);
        check(car.getId() == 5 && car.getModel().equals("Лада <Тест>"), "add and Unicode");
        check(snapshot.size() == 4 && manager.getCars().size() == 5, "immutable snapshot");
        check(manager.findByMaxPrice(12000).get(0).getId() == 5, "server filter after add");
        check(rejected(() -> manager.addCar("", 1)), "reject empty model");
        check(rejected(() -> manager.addCar("Test", 0)), "reject zero price");
        check(rejected(() -> manager.findByMaxPrice(-1)), "reject negative filter");
        check(rejected(() -> manager.addCar("Test", Long.MAX_VALUE)), "reject unsafe JSON integer");
        try (var pool = Executors.newFixedThreadPool(8)) {
            for (int i = 0; i < 100; i++) pool.submit(() -> manager.addCar("Concurrent", 1));
        }
        var ids = new HashSet<Integer>();
        manager.getCars().forEach(c -> ids.add(c.getId()));
        check(ids.size() == 105 && manager.getCars().size() == 105, "concurrent unique IDs");
    }
}
