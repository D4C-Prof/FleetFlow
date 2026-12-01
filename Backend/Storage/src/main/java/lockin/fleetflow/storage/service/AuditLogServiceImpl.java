package lockin.fleetflow.storage.service;

import lockin.fleetflow.storage.domain.AuditAction;
import lockin.fleetflow.storage.domain.WarehouseAuditLog;
import lockin.fleetflow.storage.dto.AuditLogDTO;
import lockin.fleetflow.storage.dto.IMapper;
import lockin.fleetflow.storage.repository.IWarehouseAuditLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AuditLogServiceImpl implements IAuditLogService {

    private final IWarehouseAuditLogRepository auditRepo;
    private final IMapper map;

    @Override
    @Transactional
    public void record(AuditAction action,
                       String entityType,
                       Long entityId,
                       Long warehouseId,
                       String previousState,
                       String newState,
                       Long performedBy,
                       String details) {
        WarehouseAuditLog log = new WarehouseAuditLog();
        log.setTimestamp(LocalDateTime.now());
        log.setAction(action);
        log.setEntityType(entityType);
        log.setEntityId(entityId);
        log.setWarehouseId(warehouseId);
        log.setPreviousState(previousState);
        log.setNewState(newState);
        log.setPerformedBy(performedBy != null ? performedBy : 0L);
        log.setDetails(details);
        auditRepo.save(log);
    }

    @Override
    @Transactional(readOnly = true)
    public List<AuditLogDTO> findAll() {
        return map.auditLogsToDTOList(auditRepo.findAllByOrderByTimestampDesc());
    }

    @Override
    @Transactional(readOnly = true)
    public List<AuditLogDTO> findByWarehouseId(Long warehouseId) {
        return map.auditLogsToDTOList(auditRepo.findByWarehouseIdOrderByTimestampDesc(warehouseId));
    }

    @Override
    @Transactional(readOnly = true)
    public List<AuditLogDTO> findByAction(AuditAction action) {
        return map.auditLogsToDTOList(auditRepo.findByActionOrderByTimestampDesc(action));
    }
}
