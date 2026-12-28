package lockin.fleetflow.drivers.service;

import lockin.fleetflow.drivers.domain.AssignmentStatus;
import lockin.fleetflow.drivers.domain.DriverAssignment;
import lockin.fleetflow.drivers.dto.AssignmentDTO;

import java.util.List;
import java.util.UUID;

public interface IAssignmentService {
    AssignmentDTO create(AssignmentDTO assignmentDTO);
    AssignmentDTO findById(Long idDriAss);
    List<AssignmentDTO> findAll();
    List<AssignmentDTO> findByDriverId(UUID driverId);
    List<AssignmentDTO> findByVehicleId(String vehicleId);
    List<AssignmentDTO> findByStatus(AssignmentStatus status);
    AssignmentDTO update(long idDriAss, DriverAssignment driverAssignment);
    void deleteById(long id);
    AssignmentDTO createForDriver(AssignmentDTO assignmentDTO);
    AssignmentDTO assignDriverToVehicle(UUID driverId, String vehicleId, AssignmentDTO details);
    AssignmentDTO completeAssignment(long idDriAss, Long changedBy, String reason);
    AssignmentDTO cancelAssignment(long idDriAss, Long changedBy, String reason);
}
