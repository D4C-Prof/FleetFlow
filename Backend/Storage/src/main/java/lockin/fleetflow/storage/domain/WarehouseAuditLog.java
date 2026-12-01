package lockin.fleetflow.storage.domain;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "warehouse_audit_log")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class WarehouseAuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private LocalDateTime timestamp;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AuditAction action;

    @Column(nullable = false, length = 64)
    private String entityType;

    @Column(nullable = false)
    private Long entityId;

    @Column(nullable = true)
    private Long warehouseId;

    @Column(nullable = true, length = 128)
    private String previousState;

    @Column(nullable = true, length = 128)
    private String newState;

    @Column(nullable = false)
    private Long performedBy;

    @Column(nullable = true, length = 511)
    private String details;
}
