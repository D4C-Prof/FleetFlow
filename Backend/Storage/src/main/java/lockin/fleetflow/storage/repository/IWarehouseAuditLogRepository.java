package lockin.fleetflow.storage.repository;

import lockin.fleetflow.storage.domain.AuditAction;
import lockin.fleetflow.storage.domain.WarehouseAuditLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface IWarehouseAuditLogRepository extends JpaRepository<WarehouseAuditLog, Long> {
    List<WarehouseAuditLog> findByWarehouseIdOrderByTimestampDesc(Long warehouseId);
    List<WarehouseAuditLog> findByActionOrderByTimestampDesc(AuditAction action);
    List<WarehouseAuditLog> findAllByOrderByTimestampDesc();
}
