package lockin.fleetflow.drivers.service;

import lockin.fleetflow.drivers.client.IMaintenancesClient;
import lockin.fleetflow.drivers.client.IUsersClient;
import lockin.fleetflow.drivers.client.IVehiclesClient;
import lockin.fleetflow.drivers.client.RemoteServiceCaller;
import lockin.fleetflow.drivers.domain.AssignmentHistory;
import lockin.fleetflow.drivers.domain.AssignmentStatus;
import lockin.fleetflow.drivers.domain.DriverAssignment;
import lockin.fleetflow.drivers.dto.*;
import lockin.fleetflow.drivers.exception.BusinessRuleException;
import lockin.fleetflow.drivers.repository.IAssignmentRepsitory;
import lockin.fleetflow.drivers.repository.IHistoryRepository;
import lockin.fleetflow.drivers.service.impl.AssignmentServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mapstruct.factory.Mappers;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Date;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AssignmentServiceImplTest {

    @Mock
    private IAssignmentRepsitory assignmentRepo;
    @Mock
    private IHistoryRepository historyRepo;
    @Mock
    private IUsersClient usersClient;
    @Mock
    private IVehiclesClient vehiclesClient;
    @Mock
    private IMaintenancesClient maintenancesClient;

    private AssignmentServiceImpl service;

    @BeforeEach
    void setUp() {
        IMapper mapper = Mappers.getMapper(IMapper.class);
        service = new AssignmentServiceImpl(
                mapper,
                assignmentRepo,
                historyRepo,
                usersClient,
                vehiclesClient,
                maintenancesClient,
                new RemoteServiceCaller()
        );
    }

    @Test
    void assignDriverToVehicle_happyPath_updatesVehicleAndSavesHistory() {
        UUID driverId = UUID.randomUUID();
        String vehicleId = "veh-1";

        UserDTO driver = new UserDTO(driverId, "Ali", "Ben", "ali@fleetflow.tn", "22000111", Role.DRIVER, true, LocalDateTime.now());
        VehicleDTO vehicle = VehicleDTO.builder()
                .id(vehicleId).registration("123 Tun 456").brand("Ford").model("Transit")
                .year(2022).mileage(10000).status(VehicleStatus.Available).build();

        when(usersClient.findById(driverId)).thenReturn(driver);
        when(assignmentRepo.existsByIdDriverAndStatus(driverId, AssignmentStatus.Active)).thenReturn(false);
        when(vehiclesClient.getVehicleById(vehicleId)).thenReturn(ResponseEntity.ok(vehicle));
        when(assignmentRepo.existsByIdVehicleAndStatus(vehicleId, AssignmentStatus.Active)).thenReturn(false);
        when(maintenancesClient.getMaintenancesByVehicleId(vehicleId)).thenReturn(ResponseEntity.ok(List.of()));
        when(vehiclesClient.updateVehicle(eq(vehicleId), any(VehicleDTO.class))).thenReturn(ResponseEntity.ok(vehicle));
        when(assignmentRepo.save(any(DriverAssignment.class))).thenAnswer(inv -> {
            DriverAssignment a = inv.getArgument(0);
            a.setIdDriAss(1L);
            return a;
        });

        AssignmentDTO result = service.assignDriverToVehicle(driverId, vehicleId, null);

        assertEquals(AssignmentStatus.Active, result.getStatus());
        assertEquals(driverId, result.getIdDriver());
        assertEquals(vehicleId, result.getIdVehicle());
        assertEquals(VehicleStatus.inUse, vehicle.getStatus());
        verify(vehiclesClient).updateVehicle(eq(vehicleId), any(VehicleDTO.class));
        verify(historyRepo).save(any(AssignmentHistory.class));
    }

    @Test
    void assignDriverToVehicle_rejectsNonDriverRole() {
        UUID userId = UUID.randomUUID();
        UserDTO customer = new UserDTO(userId, "Sami", "K", "sami@fleetflow.tn", "22000222", Role.CUSTOMER, true, LocalDateTime.now());
        when(usersClient.findById(userId)).thenReturn(customer);

        assertThrows(BusinessRuleException.class, () -> service.assignDriverToVehicle(userId, "veh-1", null));
        verifyNoInteractions(vehiclesClient);
    }

    @Test
    void assignDriverToVehicle_rejectsVehicleUnderOngoingMaintenance() {
        UUID driverId = UUID.randomUUID();
        String vehicleId = "veh-2";
        UserDTO driver = new UserDTO(driverId, "Ali", "Ben", "ali@fleetflow.tn", "22000111", Role.DRIVER, true, LocalDateTime.now());
        VehicleDTO vehicle = VehicleDTO.builder()
                .id(vehicleId).registration("200 Tun 999").brand("Renault").model("Master")
                .year(2021).mileage(45000).status(VehicleStatus.Available).build();
        MaintenanceDTO activeMaint = MaintenanceDTO.builder()
                .id("m-1").vehicleId(vehicleId).type(MaintenanceType.CURATIVE)
                .maintenanceDate(new Date()).cost(BigDecimal.TEN).status(MaintenanceStatus.IN_PROGRESS).build();

        when(usersClient.findById(driverId)).thenReturn(driver);
        when(assignmentRepo.existsByIdDriverAndStatus(driverId, AssignmentStatus.Active)).thenReturn(false);
        when(vehiclesClient.getVehicleById(vehicleId)).thenReturn(ResponseEntity.ok(vehicle));
        when(assignmentRepo.existsByIdVehicleAndStatus(vehicleId, AssignmentStatus.Active)).thenReturn(false);
        when(maintenancesClient.getMaintenancesByVehicleId(vehicleId)).thenReturn(ResponseEntity.ok(List.of(activeMaint)));

        assertThrows(BusinessRuleException.class, () -> service.assignDriverToVehicle(driverId, vehicleId, null));
        verify(assignmentRepo, never()).save(any());
    }

    @Test
    void completeAssignment_releasesVehicleAndLogsHistory() {
        UUID driverId = UUID.randomUUID();
        String vehicleId = "veh-3";
        DriverAssignment existing = new DriverAssignment(
                10L, driverId, vehicleId, LocalDateTime.now().minusHours(4), LocalDateTime.now().plusHours(4),
                AssignmentStatus.Active, List.of());
        VehicleDTO vehicle = VehicleDTO.builder()
                .id(vehicleId).registration("300 Tun 111").brand("Iveco").model("Daily")
                .year(2023).mileage(20000).status(VehicleStatus.inUse).build();

        when(assignmentRepo.findById(10L)).thenReturn(Optional.of(existing));
        when(assignmentRepo.save(any(DriverAssignment.class))).thenAnswer(inv -> inv.getArgument(0));
        when(vehiclesClient.getVehicleById(vehicleId)).thenReturn(ResponseEntity.ok(vehicle));
        when(vehiclesClient.updateVehicle(eq(vehicleId), any(VehicleDTO.class))).thenReturn(ResponseEntity.ok(vehicle));

        AssignmentDTO completed = service.completeAssignment(10L, 42L, "Shift finished");

        assertEquals(AssignmentStatus.Completed, completed.getStatus());
        assertEquals(VehicleStatus.Available, vehicle.getStatus());
        verify(historyRepo).save(any(AssignmentHistory.class));
        verify(vehiclesClient).updateVehicle(eq(vehicleId), any(VehicleDTO.class));
    }
}

