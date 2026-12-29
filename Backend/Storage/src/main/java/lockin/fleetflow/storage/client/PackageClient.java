package lockin.fleetflow.storage.client;

import lockin.fleetflow.storage.dto.PackageResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "orders-packages-service", path = "/api/packages")
public interface PackageClient {

    @GetMapping("/{barcode}")
    PackageResponse getByBarcode(@PathVariable("barcode") String barcode);
}
