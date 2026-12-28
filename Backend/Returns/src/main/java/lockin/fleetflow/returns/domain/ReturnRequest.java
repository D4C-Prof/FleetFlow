package lockin.fleetflow.returns.domain;

import jakarta.persistence.*;
import lockin.fleetflow.returns.exception.BusinessRuleException;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "return_requests")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReturnRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true, length = 40)
    private String rmaNumber;

    // Reference to MS1 orders-packages-service (nullable for standalone unsold stock returns)
    private Long orderId;

    private Long packageId;

    @Column(length = 100)
    private String packageBarcode;

    // Stored as String to stay compatible with both MS1 Long customerId and Users UUID
    @Column(length = 64)
    private String customerId;

    // Optional reference to MS5 Deliveries
    private UUID deliveryId;

    // Assigned driver for reverse pickup (Users/Drivers UUID)
    private UUID assignedDriverId;

    // Target warehouse/bay in Storage service
    private Long targetWarehouseId;

    private Long targetStorageBayId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ReturnType returnType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ReturnReason reason;

    @Column(length = 1000)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private ReturnStatus status = ReturnStatus.REQUESTED;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private ReturnDisposition disposition = ReturnDisposition.PENDING;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private RefundStatus refundStatus = RefundStatus.PENDING;

    @Column(precision = 12, scale = 2)
    private BigDecimal refundAmount;

    @Column(length = 1000)
    private String inspectionNotes;

    @Column(length = 100)
    private String inspectedBy;

    private LocalDateTime inspectedAt;

    @Column(nullable = false, updatable = false)
    private LocalDateTime requestedAt;

    private LocalDateTime receivedAt;

    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "returnRequest", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<ReturnItem> items = new ArrayList<>();

    @PrePersist
    void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (this.requestedAt == null) {
            this.requestedAt = now;
        }
        this.updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public void addItem(ReturnItem item) {
        items.add(item);
        item.setReturnRequest(this);
    }

    public void transitionTo(ReturnStatus next) {
        if (!this.status.canMoveTo(next)) {
            throw new BusinessRuleException(
                    "Cannot transition return " + rmaNumber + " from " + status + " to " + next);
        }
        this.status = next;
        if (next == ReturnStatus.RECEIVED_AT_WAREHOUSE && this.receivedAt == null) {
            this.receivedAt = LocalDateTime.now();
        }
    }

    public BigDecimal calculateTotalItemsValue() {
        return items.stream()
                .map(item -> {
                    BigDecimal price = item.getUnitPrice() != null ? item.getUnitPrice() : BigDecimal.ZERO;
                    int qty = item.getQuantity() != null ? item.getQuantity() : 0;
                    return price.multiply(BigDecimal.valueOf(qty));
                })
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public BigDecimal calculateTotalVolume() {
        return items.stream()
                .map(item -> item.getOccupiedVolume() != null ? item.getOccupiedVolume() : BigDecimal.ONE)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
