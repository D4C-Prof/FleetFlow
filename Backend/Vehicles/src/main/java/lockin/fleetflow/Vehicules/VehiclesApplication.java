package lockin.fleetflow.Vehicules;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;
import org.springframework.scheduling.annotation.EnableAsync;


@SpringBootApplication
@EnableFeignClients
@EnableAsync
public class VehiclesApplication {
    public static void main(String[] args) {
        SpringApplication.run(VehiclesApplication.class, args);
    }
}
