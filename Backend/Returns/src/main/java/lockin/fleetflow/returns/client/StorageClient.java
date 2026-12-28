package lockin.fleetflow.returns.client;

import lockin.fleetflow.returns.client.dto.AllocatePackageDTO;
import lockin.fleetflow.returns.client.dto.WarehouseSummaryDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(
        name = "${fleetflow.clients.storage.name:Storage}",
        url = "${fleetflow.clients.storage.url:}",
        path = "/api"
)
public interface StorageClient {

    @GetMapping("/warehouses/{id}")
    WarehouseSummaryDTO getWarehouse(@PathVariable("id") Long id);

    @PostMapping("/allocations/allocate")
    Object allocatePackage(@RequestBody AllocatePackageDTO request);
}
