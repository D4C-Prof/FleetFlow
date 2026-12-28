package lockin.fleetflow.storage.repository;

import lockin.fleetflow.storage.domain.Warehouse;
import lockin.fleetflow.storage.domain.WarehouseStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface IWarehouseRepository extends JpaRepository<Warehouse, Long> {
    List<Warehouse> findByCityIgnoreCase(String city);
    List<Warehouse> findByStatus(WarehouseStatus status);
    boolean existsByNameIgnoreCaseAndCityIgnoreCase(String name, String city);
}
