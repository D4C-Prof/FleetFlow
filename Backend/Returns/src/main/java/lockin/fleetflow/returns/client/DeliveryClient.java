package lockin.fleetflow.returns.client;

import lockin.fleetflow.returns.client.dto.DeliverySummaryDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;
import java.util.UUID;

@FeignClient(
        name = "${fleetflow.clients.deliveries.name:Deliveries}",
        url = "${fleetflow.clients.deliveries.url:}",
        path = "/api/deliveries"
)
public interface DeliveryClient {

    @GetMapping("/driver/{driverId}")
    List<DeliverySummaryDTO> getDriverDeliveries(@PathVariable("driverId") UUID driverId);
}
