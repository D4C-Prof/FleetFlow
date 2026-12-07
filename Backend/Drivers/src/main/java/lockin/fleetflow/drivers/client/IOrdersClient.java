package lockin.fleetflow.drivers.client;

import lockin.fleetflow.drivers.dto.OrderTrackingDTO;
import lockin.fleetflow.drivers.dto.PackageDTO;
import lockin.fleetflow.drivers.dto.ShipmentOrderDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(
        name = "${fleetflow.clients.orders.name:orders-packages-service}",
        url = "${fleetflow.clients.orders.url:}",
        contextId = "ordersClient"
)
public interface IOrdersClient {

    @GetMapping("/api/orders/{id}")
    ResponseEntity<ShipmentOrderDTO> getOrderById(@PathVariable("id") Long id);

    @GetMapping("/api/orders/{id}/tracking")
    ResponseEntity<OrderTrackingDTO> trackOrder(@PathVariable("id") Long id);

    @GetMapping("/api/packages/{barcode}")
    ResponseEntity<PackageDTO> getPackageByBarcode(@PathVariable("barcode") String barcode);
}

