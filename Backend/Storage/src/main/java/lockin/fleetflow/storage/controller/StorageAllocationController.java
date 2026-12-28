package lockin.fleetflow.storage.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lockin.fleetflow.storage.dto.AllocatePackageRequest;
import lockin.fleetflow.storage.dto.StorageAllocationDTO;
import lockin.fleetflow.storage.service.IStorageAllocationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Storage Allocations", description = "Allocate and release packages in storage bays with allocation history")
@RestController
@RequiredArgsConstructor
@RequestMapping("/allocations")
public class StorageAllocationController {

    private final IStorageAllocationService allocationService;

    @Operation(summary = "List all allocation history records")
    @GetMapping
    public List<StorageAllocationDTO> findAll() {
        return allocationService.findAll();
    }

    @Operation(summary = "List all currently active package allocations")
    @GetMapping("/active")
    public List<StorageAllocationDTO> findActive() {
        return allocationService.findActiveAllocations();
    }

    @Operation(summary = "Get an allocation by ID")
    @GetMapping("/{id}")
    @ApiResponse(responseCode = "200", description = "Allocation found")
    @ApiResponse(responseCode = "404", description = "Allocation not in database")
    public StorageAllocationDTO getAllocation(@PathVariable Long id) {
        return allocationService.findById(id);
    }

    @Operation(summary = "List allocations for a storage bay")
    @GetMapping("/bay/{bayId}")
    public List<StorageAllocationDTO> findByBay(@PathVariable Long bayId) {
        return allocationService.findByBayId(bayId);
    }

    @Operation(summary = "List allocations for a warehouse")
    @GetMapping("/warehouse/{warehouseId}")
    public List<StorageAllocationDTO> findByWarehouse(@PathVariable Long warehouseId) {
        return allocationService.findByWarehouseId(warehouseId);
    }

    @Operation(summary = "List allocation history for a package")
    @GetMapping("/package/{idPackage}")
    public List<StorageAllocationDTO> findByPackage(@PathVariable Long idPackage) {
        return allocationService.findByPackageId(idPackage);
    }

    @Operation(summary = "Allocate a package to a storage bay")
    @PostMapping("/allocate")
    @ResponseStatus(HttpStatus.CREATED)
    public StorageAllocationDTO allocatePackage(@Valid @RequestBody AllocatePackageRequest request) {
        return allocationService.allocatePackage(request);
    }

    @Operation(summary = "Release a package allocation by allocation ID")
    @PostMapping("/release/{id}")
    public StorageAllocationDTO releasePackage(@PathVariable Long id,
                                               @RequestParam(required = false) Long performedBy) {
        return allocationService.releasePackage(id, performedBy);
    }

    @Operation(summary = "Release an active allocation by package ID")
    @PostMapping("/release/package/{idPackage}")
    public StorageAllocationDTO releaseByPackageId(@PathVariable Long idPackage,
                                                   @RequestParam(required = false) Long performedBy) {
        return allocationService.releaseByPackageId(idPackage, performedBy);
    }
}
