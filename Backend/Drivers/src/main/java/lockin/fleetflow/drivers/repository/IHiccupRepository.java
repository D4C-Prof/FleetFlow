package lockin.fleetflow.drivers.repository;

import lockin.fleetflow.drivers.domain.DriverHiccup;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface IHiccupRepository extends JpaRepository<DriverHiccup, Long> {
    List<DriverHiccup> findByIdDriver(long idDriver);
}
