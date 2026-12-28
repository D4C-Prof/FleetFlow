package tn.esprit.fleetflow.orderspackagesservice.controller;

import tn.esprit.fleetflow.orderspackagesservice.client.UserClient;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import tn.esprit.fleetflow.orderspackagesservice.dto.UserResponse;

@RestController
@RequestMapping("/api/integration")
public class UserIntegrationController {

    private final UserClient userClient;

    public UserIntegrationController(UserClient userClient) {
        this.userClient = userClient;
    }

    @GetMapping("/users")
    public List<UserResponse> getUsers() {
        return userClient.getAllUsers();
    }
}
