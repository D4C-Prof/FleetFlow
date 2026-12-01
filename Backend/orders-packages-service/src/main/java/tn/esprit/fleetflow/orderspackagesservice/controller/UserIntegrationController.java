package tn.esprit.fleetflow.orderspackagesservice.controller;

import tn.esprit.fleetflow.orderspackagesservice.client.UserClient;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/integration")
public class UserIntegrationController {

    private final UserClient userClient;

    public UserIntegrationController(UserClient userClient) {
        this.userClient = userClient;
    }

    @GetMapping("/users")
    public List<Map<String, Object>> getUsers() {
        return userClient.getAllUsers();
    }
}