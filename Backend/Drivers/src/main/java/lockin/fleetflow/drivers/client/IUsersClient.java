package lockin.fleetflow.drivers.client;


import lockin.fleetflow.drivers.dto.Role;
import lockin.fleetflow.drivers.dto.UserDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.List;
import java.util.UUID;

@FeignClient(
        name = "${fleetflow.clients.users.name:Users}",
        url = "${fleetflow.clients.users.url:}",
        contextId = "usersClient"
)
public interface IUsersClient {
    @GetMapping("/api/users")
    List<UserDTO> findAll();

    @GetMapping("/api/users")
    List<UserDTO> findAllByRole(@RequestParam("role") Role role);

    @GetMapping("/api/users/{id}")
    UserDTO findById(@PathVariable("id") UUID id);
}
