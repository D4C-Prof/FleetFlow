package lockin.fleetflow.drivers.client;


import lockin.fleetflow.drivers.dto.UserDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;
import java.util.UUID;

@FeignClient(name = "Users")
public interface IUsersClient {
    @GetMapping("/api/users")
    List<UserDTO> findAll();

    @GetMapping("/api/users/{id}")
    List<UserDTO> findById(@PathVariable("id") UUID id);
}
