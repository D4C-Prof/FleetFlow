package lockin.fleetflow.storage.domain;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lockin.fleetflow.storage.exception.BusinessRuleException;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "storage_bay", uniqueConstraints = @UniqueConstraint(columnNames = { "warehouse_id", "bay_code" }))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class StorageBay {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "bay_code", nullable = false)
    private String bayCode;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal capacity;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal occupiedCapacity = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private BayStatus status = BayStatus.Available;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "warehouse_id", nullable = false)
    @JsonIgnore
    private Warehouse warehouse;

    @OneToMany(mappedBy = "storageBay", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonIgnore
    private List<StorageAllocation> allocations = new ArrayList<>();

    public BigDecimal getAvailableCapacity() {
        if (capacity == null) {
            return BigDecimal.ZERO;
        }
        BigDecimal occupied = occupiedCapacity != null ? occupiedCapacity : BigDecimal.ZERO;
        BigDecimal available = capacity.subtract(occupied);
        return available.compareTo(BigDecimal.ZERO) < 0 ? BigDecimal.ZERO : available;
    }

    public boolean checkAvailability() {
        return status != BayStatus.Unavailable
                && status != BayStatus.Full
                && getAvailableCapacity().compareTo(BigDecimal.ZERO) > 0;
    }

    public boolean checkAvailability(BigDecimal quantity) {
        return quantity != null
                && quantity.compareTo(BigDecimal.ZERO) > 0
                && checkAvailability()
                && getAvailableCapacity().compareTo(quantity) >= 0;
    }

    public boolean allocate(BigDecimal quantity) {
        if (!checkAvailability(quantity)) {
            return false;
        }
        BigDecimal current = occupiedCapacity != null ? occupiedCapacity : BigDecimal.ZERO;
        occupiedCapacity = current.add(quantity);
        status = occupiedCapacity.compareTo(capacity) >= 0 ? BayStatus.Full : BayStatus.Occupied;
        return true;
    }

    public void release(BigDecimal quantity) {
        if (quantity == null || quantity.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessRuleException("Release quantity must be greater than zero");
        }
        BigDecimal current = occupiedCapacity != null ? occupiedCapacity : BigDecimal.ZERO;
        BigDecimal updated = current.subtract(quantity);
        occupiedCapacity = updated.compareTo(BigDecimal.ZERO) < 0 ? BigDecimal.ZERO : updated;
        if (status != BayStatus.Unavailable) {
            if (occupiedCapacity.compareTo(BigDecimal.ZERO) == 0) {
                status = BayStatus.Available;
            } else if (occupiedCapacity.compareTo(capacity) < 0) {
                status = BayStatus.Occupied;
            }
        }
    }
}
