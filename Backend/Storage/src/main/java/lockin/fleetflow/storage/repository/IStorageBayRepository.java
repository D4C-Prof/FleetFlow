package lockin.fleetflow.storage.repository;

import lockin.fleetflow.storage.domain.BayStatus;
import lockin.fleetflow.storage.domain.StorageBay;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface IStorageBayRepository extends JpaRepository<StorageBay, Long> {
    List<StorageBay> findByWarehouseId(Long warehouseId);

    List<StorageBay> findByStatus(BayStatus status);

    List<StorageBay> findByWarehouseIdAndStatus(Long warehouseId, BayStatus status);

    boolean existsByWarehouseIdAndBayCodeIgnoreCase(Long warehouseId, String bayCode);
}
