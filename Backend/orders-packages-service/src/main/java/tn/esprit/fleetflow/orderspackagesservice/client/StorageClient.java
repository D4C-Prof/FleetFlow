package tn.esprit.fleetflow.orderspackagesservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import tn.esprit.fleetflow.orderspackagesservice.dto.StorageAllocationResponse;
import java.util.List;

@FeignClient(name = "Storage", path = "/api/allocations")
public interface StorageClient {

    @GetMapping("/package/{idPackage}")
    List<StorageAllocationResponse> getPackageAllocations(
        @PathVariable("idPackage") Long idPackage
    );
}
