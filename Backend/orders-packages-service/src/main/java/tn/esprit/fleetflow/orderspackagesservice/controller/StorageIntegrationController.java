package tn.esprit.fleetflow.orderspackagesservice.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import tn.esprit.fleetflow.orderspackagesservice.client.StorageClient;
import tn.esprit.fleetflow.orderspackagesservice.dto.StorageAllocationResponse;
import tn.esprit.fleetflow.orderspackagesservice.service.OrderService;
import java.util.List;

@RestController
@RequestMapping("/api/integration/storage")
@RequiredArgsConstructor
public class StorageIntegrationController {

    private final StorageClient storageClient;
    private final OrderService orderService;

    @GetMapping("/packages/{barcode}")
    public List<StorageAllocationResponse> getPackageStorage(
        @PathVariable String barcode
    ) {
        var parcel = orderService.getPackageByBarcode(barcode);
        return storageClient.getPackageAllocations(parcel.getId());
    }
}
