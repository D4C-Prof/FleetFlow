package tn.esprit.fleetflow.orderspackagesservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import tn.esprit.fleetflow.orderspackagesservice.dto.UserResponse;

import java.util.List;
import java.util.UUID;

@FeignClient(name = "${fleetflow.clients.users.name:Users}",
        url = "${fleetflow.clients.users.url:}", path = "/api/users")
public interface UserClient {

    @GetMapping
    List<UserResponse> getAllUsers();

    @GetMapping("/{id}")
    UserResponse getUserById(@PathVariable("id") UUID id);
}
