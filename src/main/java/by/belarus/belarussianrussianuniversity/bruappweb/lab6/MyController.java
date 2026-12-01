package by.belarus.belarussianrussianuniversity.bruappweb.lab6;

import jakarta.json.Json;
import jakarta.json.JsonArrayBuilder;
import jakarta.json.JsonObject;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;
import org.springframework.web.servlet.ModelAndView;

/** Контроллер Spring MVC для JSP и асинхронных запросов Enyo. */
@Controller
public class MyController {
    private static final String JSON = "application/json;charset=UTF-8";
    private final CarManager manager;

    public MyController(CarManager manager) {
        this.manager = manager;
    }

    @GetMapping("/my.htm")
    public ModelAndView showCars() {
        return new ModelAndView("main", "carList", manager.getCars());
    }

    @GetMapping(value = "/lab6/cars.htm", produces = JSON)
    @ResponseBody
    public ResponseEntity<String> getCars() {
        return response(HttpStatus.OK, toJson(manager.getCars()));
    }

    @GetMapping(value = "/lab6/search.htm", produces = JSON)
    @ResponseBody
    public ResponseEntity<String> findPrice(@RequestParam(name = "model", defaultValue = "") String model) {
        return manager.findByModel(model)
            .map(car -> response(HttpStatus.OK, toJson(car)))
            .orElseGet(() -> error(HttpStatus.NOT_FOUND, "Автомобиль с моделью «" + model.strip() + "» не найден."));
    }

    @PostMapping(value = "/lab6/add.htm", produces = JSON,
                 consumes = "application/x-www-form-urlencoded")
    @ResponseBody
    public ResponseEntity<String> addCar(
            @RequestParam(name = "model", defaultValue = "") String model,
            @RequestParam(name = "price", defaultValue = "") String price) {
        Car car = manager.addCar(model, parsePrice(price));
        JsonObject result = Json.createObjectBuilder()
            .add("car", toJson(car)).add("cars", toJson(manager.getCars())).build();
        return response(HttpStatus.CREATED, result);
    }

    @GetMapping(value = "/lab6/filter.htm", produces = JSON)
    @ResponseBody
    public ResponseEntity<String> filterCars(
            @RequestParam(name = "maxPrice", defaultValue = "") String maxPrice) {
        return response(HttpStatus.OK, toJson(manager.findByMaxPrice(parsePrice(maxPrice))));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseBody
    public ResponseEntity<String> invalidInput(IllegalArgumentException ex) {
        return error(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    private static long parsePrice(String value) {
        try {
            return Long.parseLong(value.strip());
        } catch (NumberFormatException ex) {
            throw new IllegalArgumentException("Введите корректную целую цену.");
        }
    }

    private static JsonObject toJson(Car car) {
        return Json.createObjectBuilder().add("id", car.getId())
            .add("model", car.getModel()).add("price", car.getPrice()).build();
    }

    private static jakarta.json.JsonArray toJson(List<Car> cars) {
        JsonArrayBuilder builder = Json.createArrayBuilder();
        cars.forEach(car -> builder.add(toJson(car)));
        return builder.build();
    }

    private static ResponseEntity<String> error(HttpStatus status, String message) {
        return response(status, Json.createObjectBuilder().add("error", message).build());
    }

    private static ResponseEntity<String> response(HttpStatus status, jakarta.json.JsonValue value) {
        return ResponseEntity.status(status)
            .header("Content-Type", JSON).header("Cache-Control", "no-store")
            .body(value.toString());
    }
}
