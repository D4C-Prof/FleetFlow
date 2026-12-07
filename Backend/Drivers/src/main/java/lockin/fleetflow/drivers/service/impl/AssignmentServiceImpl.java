package lockin.fleetflow.drivers.service.impl;

import lockin.fleetflow.drivers.client.IMaintenancesClient;
import lockin.fleetflow.drivers.client.IUsersClient;
import lockin.fleetflow.drivers.client.IVehiclesClient;
import lockin.fleetflow.drivers.client.RemoteServiceCaller;
import lockin.fleetflow.drivers.domain.AssignmentHistory;
import lockin.fleetflow.drivers.domain.AssignmentStatus;
import lockin.fleetflow.drivers.domain.DriverAssignment;
import lockin.fleetflow.drivers.dto.*;
import lockin.fleetflow.drivers.exception.BusinessRuleException;
import lockin.fleetflow.drivers.exception.ResourceNotFoundException;
import lockin.fleetflow.drivers.repository.IAssignmentRepsitory;
import lockin.fleetflow.drivers.repository.IHistoryRepository;
import lockin.fleetflow.drivers.service.IAssignmentService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
@RequiredArgsConstructor
public class AssignmentServiceImpl implements IAssignmentService {
    private final IMapper map;
    private final IAssignmentRepsitory assRepo;
    private final IHistoryRepository historyRepo;
    private final IUsersClient iuc;
    private final IVehiclesClient ivc;
    private final IMaintenancesClient imc;
    private final RemoteServiceCaller remoteCaller;

    @Override
    public AssignmentDTO create(AssignmentDTO assignmentDTO) {
        DriverAssignment driAss = map.toEntity(assignmentDTO);
        return map.toDTO(assRepo.save(driAss));
    }

    @Override
    @Transactional(readOnly = true)
    public AssignmentDTO findById(Long idDriAss) {
        return map.toDTO(assRepo
                .findById(idDriAss)
                .orElseThrow(() -> new ResourceNotFoundException("Driver Assignment", idDriAss)));
    }

    @Override
    @Transactional(readOnly = true)
    public List<AssignmentDTO> findAll() {
        return map.assToDTOList(assRepo.findAll());
    }

    @Override
    @Transactional(readOnly = true)
    public List<AssignmentDTO> findByDriverId(UUID driverId) {
        return map.assToDTOList(assRepo.findByIdDriver(driverId));
    }

    @Override
    @Transactional(readOnly = true)
    public List<AssignmentDTO> findByVehicleId(String vehicleId) {
        return map.assToDTOList(assRepo.findByIdVehicle(vehicleId));
    }

    @Override
    @Transactional(readOnly = true)
    public List<AssignmentDTO> findByStatus(AssignmentStatus status) {
        return map.assToDTOList(assRepo.findByStatus(status));
    }

    @Override
    public AssignmentDTO update(long idDriAss, DriverAssignment driAss) {
        DriverAssignment old = assRepo
                .findById(idDriAss)
                .orElseThrow(() -> new ResourceNotFoundException("Driver Assignment", idDriAss));
        old.setIdDriver(driAss.getIdDriver());
        old.setIdVehicle(driAss.getIdVehicle());
        old.setStartDate(driAss.getStartDate());
        old.setEndDate(driAss.getEndDate());
        old.setStatus(driAss.getStatus());
        return map.toDTO(assRepo.save(old));
    }

    @Override
    public void deleteById(long id) {
        assRepo.deleteById(id);
    }

    @Override
    public AssignmentDTO createForDriver(AssignmentDTO assDTO) {
        List<UserDTO> drivers = remoteCaller.call("Users", "Drivers", () -> iuc.findAllByRole(Role.DRIVER));
        UserDTO selectedDriver = drivers.stream()
                .filter(UserDTO::active)
                .filter(d -> !assRepo.existsByIdDriverAndStatus(d.id(), AssignmentStatus.Active))
                .findFirst()
                .orElseThrow(() -> new BusinessRuleException("No available active driver found"));

        List<VehicleDTO> vehicles = remoteCaller.call(
                "Vehicles", "Available vehicles",
                () -> ivc.getAllVehiclesByAvailability(VehicleStatus.Available).getBody());
        if (vehicles.isEmpty()) {
            throw new BusinessRuleException("No available vehicle found");
        }
        VehicleDTO selectedVehicle = vehicles.stream()
                .filter(v -> !hasMaintenanceInProgress(v.getId()))
                .findFirst()
                .orElseThrow(() -> new BusinessRuleException("No available vehicle without ongoing maintenance found"));

        return assignValidated(selectedDriver.id(), selectedVehicle, assDTO);
    }

    @Override
    public AssignmentDTO assignDriverToVehicle(UUID driverId, String vehicleId, AssignmentDTO details) {
        UserDTO user = remoteCaller.call("Users", "Driver " + driverId, () -> iuc.findById(driverId));
        if (user.role() != Role.DRIVER) {
            throw new BusinessRuleException("User " + driverId + " does not have DRIVER role");
        }
        if (!user.active()) {
            throw new BusinessRuleException("Driver " + driverId + " is inactive");
        }
        if (assRepo.existsByIdDriverAndStatus(driverId, AssignmentStatus.Active)) {
            throw new BusinessRuleException("Driver " + driverId + " already has an Active assignment");
        }

        VehicleDTO vehicle = remoteCaller.call(
                "Vehicles", "Vehicle " + vehicleId,
                () -> ivc.getVehicleById(vehicleId).getBody());
        if (vehicle.getStatus() != VehicleStatus.Available) {
            throw new BusinessRuleException("Vehicle " + vehicleId + " is not Available (status: " + vehicle.getStatus() + ")");
        }
        if (assRepo.existsByIdVehicleAndStatus(vehicleId, AssignmentStatus.Active)) {
            throw new BusinessRuleException("Vehicle " + vehicleId + " already has an Active assignment");
        }
        if (hasMaintenanceInProgress(vehicleId)) {
            throw new BusinessRuleException("Vehicle " + vehicleId + " has maintenance IN_PROGRESS");
        }

        return assignValidated(driverId, vehicle, details);
    }

    @Override
    public AssignmentDTO completeAssignment(long idDriAss, Long changedBy, String reason) {
        return transitionAssignmentStatus(idDriAss, AssignmentStatus.Completed, changedBy,
                reason != null ? reason : "Assignment completed");
    }

    @Override
    public AssignmentDTO cancelAssignment(long idDriAss, Long changedBy, String reason) {
        return transitionAssignmentStatus(idDriAss, AssignmentStatus.Cancelled, changedBy,
                reason != null ? reason : "Assignment cancelled");
    }

    private AssignmentDTO assignValidated(UUID driverId, VehicleDTO vehicle, AssignmentDTO details) {
        vehicle.setStatus(VehicleStatus.inUse);
        remoteCaller.call("Vehicles", "Vehicle " + vehicle.getId(), () -> ivc.updateVehicle(vehicle.getId(), vehicle).getBody());

        LocalDateTime now = LocalDateTime.now();
        DriverAssignment assignment = details != null ? map.toEntity(details) : new DriverAssignment();
        assignment.setIdDriver(driverId);
        assignment.setIdVehicle(vehicle.getId());
        if (assignment.getStartDate() == null) {
            assignment.setStartDate(now);
        }
        if (assignment.getEndDate() == null) {
            assignment.setEndDate(assignment.getStartDate().plusDays(1));
        }
        assignment.setStatus(AssignmentStatus.Active);

        DriverAssignment saved = assRepo.save(assignment);
        recordHistory(saved, AssignmentStatus.Planned, AssignmentStatus.Active, 0L, "Driver assigned to vehicle");
        return map.toDTO(saved);
    }

    private AssignmentDTO transitionAssignmentStatus(long idDriAss, AssignmentStatus targetStatus, Long changedBy, String reason) {
        DriverAssignment assignment = assRepo.findById(idDriAss)
                .orElseThrow(() -> new ResourceNotFoundException("Driver Assignment", idDriAss));
        if (assignment.getStatus() == AssignmentStatus.Completed || assignment.getStatus() == AssignmentStatus.Cancelled) {
            throw new BusinessRuleException("Assignment " + idDriAss + " is already " + assignment.getStatus());
        }

        AssignmentStatus previousStatus = assignment.getStatus();
        assignment.setStatus(targetStatus);
        if (targetStatus == AssignmentStatus.Completed && assignment.getEndDate() == null) {
            assignment.setEndDate(LocalDateTime.now());
        }
        DriverAssignment saved = assRepo.save(assignment);
        recordHistory(saved, previousStatus, targetStatus, changedBy != null ? changedBy : 0L, reason);

        VehicleDTO vehicle = remoteCaller.call(
                "Vehicles", "Vehicle " + assignment.getIdVehicle(),
                () -> ivc.getVehicleById(assignment.getIdVehicle()).getBody());
        if (vehicle.getStatus() == VehicleStatus.inUse) {
            vehicle.setStatus(VehicleStatus.Available);
            remoteCaller.call("Vehicles", "Vehicle " + vehicle.getId(),
                    () -> ivc.updateVehicle(vehicle.getId(), vehicle).getBody());
        }
        return map.toDTO(saved);
    }

    private boolean hasMaintenanceInProgress(String vehicleId) {
        List<MaintenanceDTO> maintenances = remoteCaller.call(
                "Vehicles", "Maintenances for vehicle " + vehicleId,
                () -> imc.getMaintenancesByVehicleId(vehicleId).getBody());
        return maintenances.stream().anyMatch(m -> m.getStatus() == MaintenanceStatus.IN_PROGRESS);
    }

    private void recordHistory(DriverAssignment assignment, AssignmentStatus prev, AssignmentStatus next,
                               Long changedBy, String reason) {
        AssignmentHistory history = new AssignmentHistory();
        history.setAssignment(assignment);
        history.setPreviousStatus(prev);
        history.setNewStatus(next);
        history.setChangeDate(LocalDateTime.now());
        history.setChangedBy(changedBy);
        history.setReason(reason);
        historyRepo.save(history);
    }
}
