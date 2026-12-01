package lockin.fleetflow.storage.service;

import lockin.fleetflow.storage.domain.AuditAction;
import lockin.fleetflow.storage.dto.AuditLogDTO;

import java.util.List;

public interface IAuditLogService {
    void record(AuditAction action,
                String entityType,
                Long entityId,
                Long warehouseId,
                String previousState,
                String newState,
                Long performedBy,
                String details);

    List<AuditLogDTO> findAll();
    List<AuditLogDTO> findByWarehouseId(Long warehouseId);
    List<AuditLogDTO> findByAction(AuditAction action);
}
