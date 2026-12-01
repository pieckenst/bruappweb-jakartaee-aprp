package by.belarus.belarussianrussianuniversity.bruappweb.lab6;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;
import org.springframework.web.servlet.view.InternalResourceViewResolver;
import org.springframework.web.servlet.view.JstlView;

/** Изолированный контекст DispatcherServlet для ЛР №6. */
@Configuration
@EnableWebMvc
public class Lab6MvcConfig {
    @Bean
    public CarManager carManager() { return new CarManager(); }

    @Bean
    public MyController myController(CarManager manager) { return new MyController(manager); }

    @Bean
    public InternalResourceViewResolver viewResolver() {
        InternalResourceViewResolver resolver = new InternalResourceViewResolver();
        resolver.setViewClass(JstlView.class);
        resolver.setPrefix("/WEB-INF/views/lab6/");
        resolver.setSuffix(".jsp");
        return resolver;
    }
}
