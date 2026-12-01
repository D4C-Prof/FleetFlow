package tn.esprit.fleetflow.orderspackagesservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import java.util.List;
import java.util.Map;

@FeignClient(name = "Users", path = "/api/users")
public interface UserClient {

    @GetMapping
    List<Map<String, Object>> getAllUsers();
}