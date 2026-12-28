package lockin.fleetflow.storage.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lockin.fleetflow.storage.domain.BayStatus;
import lockin.fleetflow.storage.dto.StorageBayDTO;
import lockin.fleetflow.storage.service.IStorageBayService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Storage Bays", description = "Manage storage bays and track bay occupancy")
@RestController
@RequiredArgsConstructor
@RequestMapping("/bays")
public class StorageBayController {

    private final IStorageBayService bayService;

    @Operation(summary = "List all storage bays")
    @GetMapping
    public List<StorageBayDTO> findAll() {
        return bayService.findAll();
    }

    @Operation(summary = "Add a storage bay")
    @PostMapping("/add")
    @ResponseStatus(HttpStatus.CREATED)
    public StorageBayDTO addStorageBay(@Valid @RequestBody StorageBayDTO bayDTO) {
        return bayService.create(bayDTO);
    }

    @Operation(summary = "Get a storage bay by ID")
    @GetMapping("/{id}")
    @ApiResponse(responseCode = "200", description = "Storage bay found")
    @ApiResponse(responseCode = "404", description = "Storage bay not in database")
    public StorageBayDTO getStorageBay(@PathVariable Long id) {
        return bayService.findById(id);
    }

    @Operation(summary = "List all storage bays for a warehouse")
    @GetMapping("/warehouse/{warehouseId}")
    public List<StorageBayDTO> findByWarehouse(@PathVariable Long warehouseId) {
        return bayService.findByWarehouseId(warehouseId);
    }

    @Operation(summary = "List available storage bays for a warehouse")
    @GetMapping("/warehouse/{warehouseId}/available")
    public List<StorageBayDTO> findAvailableBays(@PathVariable Long warehouseId) {
        return bayService.findAvailableBays(warehouseId);
    }

    @Operation(summary = "Update a storage bay")
    @PutMapping("/update/{id}")
    public StorageBayDTO updateStorageBay(@PathVariable Long id, @Valid @RequestBody StorageBayDTO bayDTO) {
        return bayService.update(id, bayDTO);
    }

    @Operation(summary = "Update storage bay status (e.g. Unavailable or restore)")
    @PatchMapping("/{id}/status")
    public StorageBayDTO updateStatus(@PathVariable Long id,
            @RequestParam BayStatus status,
            @RequestParam(required = false) Long performedBy) {
        return bayService.updateStatus(id, status, performedBy);
    }

    @Operation(summary = "Delete a storage bay")
    @DeleteMapping("/delete/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteStorageBay(@PathVariable Long id) {
        bayService.deleteById(id);
    }
}
