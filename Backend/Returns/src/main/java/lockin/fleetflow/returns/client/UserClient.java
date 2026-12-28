package lockin.fleetflow.returns.client;

import lockin.fleetflow.returns.client.dto.UserSummaryDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.UUID;

@FeignClient(
        name = "${fleetflow.clients.users.name:Users}",
        url = "${fleetflow.clients.users.url:}",
        path = "/api/users"
)
public interface UserClient {

    @GetMapping("/{id}")
    UserSummaryDTO getUser(@PathVariable("id") UUID id);
}
