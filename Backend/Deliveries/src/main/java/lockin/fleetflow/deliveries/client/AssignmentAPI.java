package lockin.fleetflow.deliveries.client;

import lockin.fleetflow.deliveries.client.dto.AssignmentDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;

import java.util.List;

/**
 * MS4 Drivers (context path /api). MS4 has no "active assignment of a driver" endpoint yet, so we read
 * the list and filter in ExternalServices. Replace by a dedicated endpoint when MS4 offers one.
 */
@FeignClient(name = "${fleetflow.clients.drivers.name:Drivers}",
        url = "${fleetflow.clients.drivers.url:}", path = "/api/Assignments")
public interface AssignmentAPI {

    @GetMapping
    List<AssignmentDTO> getAssignments();
}
