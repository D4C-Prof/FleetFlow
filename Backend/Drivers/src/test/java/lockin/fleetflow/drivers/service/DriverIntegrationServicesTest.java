package lockin.fleetflow.drivers.service;

import feign.FeignException;
import feign.Request;
import feign.RequestTemplate;
import lockin.fleetflow.drivers.client.*;
import lockin.fleetflow.drivers.domain.AssignmentStatus;
import lockin.fleetflow.drivers.domain.DriverAssignment;
import lockin.fleetflow.drivers.dto.*;
import lockin.fleetflow.drivers.exception.BusinessRuleException;
import lockin.fleetflow.drivers.exception.ResourceNotFoundException;
import lockin.fleetflow.drivers.repository.IAssignmentRepsitory;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mapstruct.factory.Mappers;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Executor;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DriverIntegrationServicesTest {

    @Mock
    private IUsersClient usersClient;
    @Mock
    private IAssignmentRepsitory assignmentRepo;
    @Mock
    private IVehiclesClient vehiclesClient;
    @Mock
    private IMaintenancesClient maintenancesClient;
    @Mock
    private IDeliveriesClient deliveriesClient;
    @Mock
    private IRoutesClient routesClient;
    @Mock
    private IOrdersClient ordersClient;

    private DriverIntegrationServiceImpl driverIntegrationService;
    private VehicleIntegrationServiceImpl vehicleIntegrationService;
    private DeliveryIntegrationServiceImpl deliveryIntegrationService;
    private RemoteServiceCaller remoteCaller;

    @BeforeEach
    void setUp() {
        remoteCaller = new RemoteServiceCaller();
        Executor directExecutor = Runnable::run;
        driverIntegrationService = new DriverIntegrationServiceImpl(
                usersClient, assignmentRepo, Mappers.getMapper(IMapper.class), remoteCaller, directExecutor);
        vehicleIntegrationService = new VehicleIntegrationServiceImpl(
                vehiclesClient, maintenancesClient, remoteCaller, directExecutor);
        deliveryIntegrationService = new DeliveryIntegrationServiceImpl(
                deliveriesClient, routesClient, ordersClient, remoteCaller, directExecutor);
    }

    @Test
    void getAllDrivers_activeOnlyFiltersInactiveUsers() {
        UserDTO active = new UserDTO(UUID.randomUUID(), "Active", "Driver", "a@f.tn", "111", Role.DRIVER, true, LocalDateTime.now());
        UserDTO inactive = new UserDTO(UUID.randomUUID(), "Inactive", "Driver", "i@f.tn", "222", Role.DRIVER, false, LocalDateTime.now());
        when(usersClient.findAllByRole(Role.DRIVER)).thenReturn(List.of(active, inactive));

        List<UserDTO> result = driverIntegrationService.getAllDrivers(true);

        assertEquals(1, result.size());
        assertEquals(active.id(), result.getFirst().id());
    }

    @Test
    void getDriverProfileAsync_combinesUserAndAssignmentsInParallel() {
        UUID driverId = UUID.randomUUID();
        UserDTO driver = new UserDTO(driverId, "Ali", "Driver", "ali@f.tn", "111", Role.DRIVER, true, LocalDateTime.now());
        DriverAssignment assignment = new DriverAssignment(1L, driverId, "veh-1",
                LocalDateTime.now(), LocalDateTime.now().plusDays(1), AssignmentStatus.Active, List.of());

        when(usersClient.findById(driverId)).thenReturn(driver);
        when(assignmentRepo.findByIdDriver(driverId)).thenReturn(List.of(assignment));

        DriverProfileDTO profile = driverIntegrationService.getDriverProfileAsync(driverId).join();

        assertEquals(driverId, profile.user().id());
        assertEquals(1, profile.assignments().size());
    }

    @Test
    void getVehicleReadinessAsync_computesReadinessFromVehicleAndMaintenance() {
        String vehicleId = "veh-1";
        VehicleDTO vehicle = VehicleDTO.builder()
                .id(vehicleId).registration("123 Tun 456").brand("Ford").model("Transit")
                .year(2022).mileage(10000).status(VehicleStatus.Available).build();
        MaintenanceDTO completed = MaintenanceDTO.builder()
                .id("m-1").vehicleId(vehicleId).type(MaintenanceType.PREVENTIVE)
                .maintenanceDate(new Date()).cost(BigDecimal.TEN).status(MaintenanceStatus.COMPLETED).build();

        when(vehiclesClient.getVehicleById(vehicleId)).thenReturn(ResponseEntity.ok(vehicle));
        when(maintenancesClient.getMaintenancesByVehicleId(vehicleId)).thenReturn(ResponseEntity.ok(List.of(completed)));

        VehicleReadinessDTO readiness = vehicleIntegrationService.getVehicleReadinessAsync(vehicleId).join();

        assertFalse(readiness.hasOngoingMaintenance());
        assertTrue(readiness.readyForAssignment());
        assertEquals(1, readiness.maintenances().size());
    }

    @Test
    void getDriverDashboardAsync_aggregatesDeliveriesRoutesAndStatistics() {
        UUID d5 = UUID.randomUUID();
        UUID d9 = UUID.randomUUID();
        RouteDTO r1 = new RouteDTO(UUID.randomUUID(), d5, "v1", null, LocalDateTime.now(), 12.0, RouteStatus.PLANNED, List.of());
        RouteDTO r2 = new RouteDTO(UUID.randomUUID(), d9, "v2", null, LocalDateTime.now(), 25.0, RouteStatus.IN_PROGRESS, List.of());
        DeliveryDTO d1 = new DeliveryDTO(UUID.randomUUID(), r1.id(), 10L, null, 1, DeliveryStatus.DELIVERED, null, null);
        DeliveryStatisticsDTO stats = new DeliveryStatisticsDTO(8, 1, 1);

        when(deliveriesClient.getDriverDeliveries(d5)).thenReturn(List.of(d1));
        when(routesClient.findAll()).thenReturn(List.of(r1, r2));
        when(deliveriesClient.getDriverStatistics(d5)).thenReturn(stats);

        DriverDeliveryDashboardDTO dashboard = deliveryIntegrationService.getDriverDashboardAsync(d5).join();

        assertEquals(d5, dashboard.driverId());
        assertEquals(1, dashboard.deliveries().size());
        assertEquals(1, dashboard.routes().size());
        assertEquals(8, dashboard.statistics().completedDeliveries());
    }

    @Test
    void remoteCaller_translatesFeignNotFoundAndConflict() {
        Request dummy = Request.create(Request.HttpMethod.GET, "/test", Map.of(), null, StandardCharsets.UTF_8, new RequestTemplate());
        FeignException notFound = new FeignException.NotFound("not found", dummy, null, null);
        FeignException conflict = new FeignException.Conflict("conflict", dummy, null, null);

        assertThrows(ResourceNotFoundException.class,
                () -> remoteCaller.call("Deliveries", "Delivery 1", () -> { throw notFound; }));
        assertThrows(BusinessRuleException.class,
                () -> remoteCaller.call("Deliveries", "Delivery 1", () -> { throw conflict; }));
    }
}
