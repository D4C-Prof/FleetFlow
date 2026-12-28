package lockin.fleetflow.drivers.repository;

import lockin.fleetflow.drivers.domain.AssignmentStatus;
import lockin.fleetflow.drivers.domain.DriverAssignment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface IAssignmentRepsitory extends JpaRepository<DriverAssignment, Long> {
    List<DriverAssignment> findByIdDriver(UUID idDriver);
    List<DriverAssignment> findByIdVehicle(String idVehicle);
    List<DriverAssignment> findByStatus(AssignmentStatus status);
    boolean existsByIdDriverAndStatus(UUID idDriver, AssignmentStatus status);
    boolean existsByIdVehicleAndStatus(String idVehicle, AssignmentStatus status);
}
