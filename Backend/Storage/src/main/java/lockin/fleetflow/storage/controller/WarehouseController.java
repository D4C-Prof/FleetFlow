package lockin.fleetflow.storage.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lockin.fleetflow.storage.domain.WarehouseStatus;
import lockin.fleetflow.storage.dto.CapacityCheckDTO;
import lockin.fleetflow.storage.dto.WarehouseDTO;
import lockin.fleetflow.storage.service.IWarehouseService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Warehouses", description = "Manage warehouses and monitor storage capacity")
@RestController
@RequiredArgsConstructor
@RequestMapping("/warehouses")
public class WarehouseController {

    private final IWarehouseService warehouseService;

    @Operation(summary = "List all warehouses")
    @GetMapping
    public List<WarehouseDTO> findAll() {
        return warehouseService.findAll();
    }

    @Operation(summary = "Add a warehouse")
    @PostMapping("/add")
    @ResponseStatus(HttpStatus.CREATED)
    public WarehouseDTO addWarehouse(@Valid @RequestBody WarehouseDTO warehouseDTO) {
        return warehouseService.createWarehouse(warehouseDTO);
    }

    @Operation(summary = "Get a warehouse by ID")
    @GetMapping("/{id}")
    @ApiResponse(responseCode = "200", description = "Warehouse found")
    @ApiResponse(responseCode = "404", description = "Warehouse not in database")
    public WarehouseDTO getWarehouse(@PathVariable Long id) {
        return warehouseService.findById(id);
    }

    @Operation(summary = "Find warehouses by city")
    @GetMapping("/city/{city}")
    public List<WarehouseDTO> findByCity(@PathVariable String city) {
        return warehouseService.findByCity(city);
    }

    @Operation(summary = "Find warehouses by status")
    @GetMapping("/status/{status}")
    public List<WarehouseDTO> findByStatus(@PathVariable WarehouseStatus status) {
        return warehouseService.findByStatus(status);
    }

    @Operation(summary = "Update a warehouse")
    @PutMapping("/update/{id}")
    public WarehouseDTO updateWarehouse(@PathVariable Long id, @Valid @RequestBody WarehouseDTO warehouseDTO) {
        return warehouseService.updateWarehouse(id, warehouseDTO);
    }

    @Operation(summary = "Delete a warehouse")
    @DeleteMapping("/delete/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteWarehouse(@PathVariable Long id) {
        warehouseService.deleteById(id);
    }

    @Operation(summary = "Check storage capacity for a warehouse")
    @GetMapping("/{id}/capacity")
    public CapacityCheckDTO checkCapacity(@PathVariable Long id) {
        return warehouseService.checkCapacity(id);
    }

    @Operation(summary = "Check storage capacity across all warehouses")
    @GetMapping("/capacity")
    public List<CapacityCheckDTO> checkAllCapacities() {
        return warehouseService.checkAllCapacities();
    }
}
