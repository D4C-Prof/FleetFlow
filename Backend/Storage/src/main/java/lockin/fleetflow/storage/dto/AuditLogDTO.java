package lockin.fleetflow.storage.dto;

import lockin.fleetflow.storage.domain.AuditAction;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AuditLogDTO {
    private Long id;
    private LocalDateTime timestamp;
    private AuditAction action;
    private String entityType;
    private Long entityId;
    private Long warehouseId;
    private String previousState;
    private String newState;
    private Long performedBy;
    private String details;
}
