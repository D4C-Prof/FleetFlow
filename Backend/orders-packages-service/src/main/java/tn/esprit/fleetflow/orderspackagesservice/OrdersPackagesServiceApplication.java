package tn.esprit.fleetflow.orderspackagesservice;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;
import org.springframework.amqp.rabbit.annotation.EnableRabbit;

@SpringBootApplication
@EnableFeignClients
@EnableRabbit
public class OrdersPackagesServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(
                OrdersPackagesServiceApplication.class, args
        );
    }
}
