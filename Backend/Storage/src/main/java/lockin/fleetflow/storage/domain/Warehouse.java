package lockin.fleetflow.storage.domain;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "warehouse")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Warehouse {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String address;

    @Column(nullable = false)
    private String city;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal capacity;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private WarehouseStatus status = WarehouseStatus.Active;

    @OneToMany(mappedBy = "warehouse", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonIgnore
    private List<StorageBay> storageBays = new ArrayList<>();

    public BigDecimal getOccupiedCapacity() {
        if (storageBays == null || storageBays.isEmpty()) {
            return BigDecimal.ZERO;
        }
        return storageBays.stream()
                .map(bay -> bay.getOccupiedCapacity() != null ? bay.getOccupiedCapacity() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public BigDecimal getAvailableCapacity() {
        if (capacity == null) {
            return BigDecimal.ZERO;
        }
        BigDecimal available = capacity.subtract(getOccupiedCapacity());
        return available.compareTo(BigDecimal.ZERO) < 0 ? BigDecimal.ZERO : available;
    }

    public List<StorageBay> getStorageBays() {
        return storageBays;
    }

    public void refreshStatus() {
        if (status == WarehouseStatus.Inactive) {
            return;
        }
        if (getAvailableCapacity().compareTo(BigDecimal.ZERO) <= 0) {
            status = WarehouseStatus.Full;
            return;
        }
        boolean hasBays = storageBays != null && !storageBays.isEmpty();
        boolean allBaysFull = hasBays && storageBays.stream()
                .allMatch(bay -> bay.getStatus() == BayStatus.Full || bay.getStatus() == BayStatus.Unavailable);
        status = allBaysFull ? WarehouseStatus.Full : WarehouseStatus.Active;
    }
}
