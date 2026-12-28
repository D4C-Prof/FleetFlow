package lockin.fleetflow.drivers.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lockin.fleetflow.drivers.dto.OrderTrackingDTO;
import lockin.fleetflow.drivers.dto.PackageDTO;
import lockin.fleetflow.drivers.dto.ShipmentOrderDTO;
import lockin.fleetflow.drivers.service.IDeliveryIntegrationService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Driver Orders & Packages", description = "Read-only order and package barcode lookups for drivers via orders-packages-service")
@RestController
@RequiredArgsConstructor
@RequestMapping("/orders")
public class DriverOrderController {

    private final IDeliveryIntegrationService deliveryIntegrationService;

    @Operation(summary = "Get shipment order details for a delivery")
    @GetMapping("/{id}")
    public ShipmentOrderDTO getOrderById(@PathVariable Long id) {
        return deliveryIntegrationService.getOrderById(id);
    }

    @Operation(summary = "Track order and its packages")
    @GetMapping("/{id}/tracking")
    public OrderTrackingDTO trackOrder(@PathVariable Long id) {
        return deliveryIntegrationService.trackOrder(id);
    }

    @Operation(summary = "Look up package details by barcode")
    @GetMapping("/packages/{barcode}")
    public PackageDTO getPackageByBarcode(@PathVariable String barcode) {
        return deliveryIntegrationService.getPackageByBarcode(barcode);
    }
}

