package lockin.fleetflow.storage.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lockin.fleetflow.storage.domain.AuditAction;
import lockin.fleetflow.storage.dto.AuditLogDTO;
import lockin.fleetflow.storage.service.IAuditLogService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Warehouse Audit Logs", description = "Administrator view of warehouse, bay, and allocation audit logs")
@RestController
@RequiredArgsConstructor
@RequestMapping("/audit-logs")
public class AuditLogController {

    private final IAuditLogService auditLogService;

    @Operation(summary = "View all warehouse audit logs")
    @GetMapping
    public List<AuditLogDTO> findAll() {
        return auditLogService.findAll();
    }

    @Operation(summary = "View audit logs for a specific warehouse")
    @GetMapping("/warehouse/{warehouseId}")
    public List<AuditLogDTO> findByWarehouse(@PathVariable Long warehouseId) {
        return auditLogService.findByWarehouseId(warehouseId);
    }

    @Operation(summary = "View audit logs filtered by action")
    @GetMapping("/action/{action}")
    public List<AuditLogDTO> findByAction(@PathVariable AuditAction action) {
        return auditLogService.findByAction(action);
    }
}
