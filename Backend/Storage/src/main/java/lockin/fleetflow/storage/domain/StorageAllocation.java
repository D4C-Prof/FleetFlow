package lockin.fleetflow.storage.domain;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "storage_allocation")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class StorageAllocation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long idPackage;

    @Column(length = 100)
    private String packageBarcode;

    @Column(nullable = false)
    private LocalDateTime allocatedAt;

    @Column(nullable = true)
    private LocalDateTime releasedAt;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal occupiedVolume;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "storage_bay_id", nullable = false)
    @JsonIgnore
    private StorageBay storageBay;
}
