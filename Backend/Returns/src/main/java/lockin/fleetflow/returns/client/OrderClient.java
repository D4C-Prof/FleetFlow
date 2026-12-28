package lockin.fleetflow.returns.client;

import lockin.fleetflow.returns.client.dto.OrderSummaryDTO;
import lockin.fleetflow.returns.client.dto.PackageSummaryDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(
        name = "${fleetflow.clients.orders.name:orders-packages-service}",
        url = "${fleetflow.clients.orders.url:}"
)
public interface OrderClient {

    @GetMapping("/api/orders/{id}")
    OrderSummaryDTO getOrder(@PathVariable("id") Long id);

    @GetMapping("/api/packages/{barcode}")
    PackageSummaryDTO getPackageByBarcode(@PathVariable("barcode") String barcode);
}
