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

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DriverIntegrationServicesTest {

    @Mock
    private IUsersClient usersClient;
    @Mock
    private IAssignmentRepsitory assignmentRepo;
    @Mock
    private IDeliveriesClient deliveriesClient;
    @Mock
    private IRoutesClient routesClient;
    @Mock
    private IOrdersClient ordersClient;

    private DriverIntegrationServiceImpl driverIntegrationService;
    private DeliveryIntegrationServiceImpl deliveryIntegrationService;
    private RemoteServiceCaller remoteCaller;

    @BeforeEach
    void setUp() {
        remoteCaller = new RemoteServiceCaller();
        driverIntegrationService = new DriverIntegrationServiceImpl(
                usersClient, assignmentRepo, Mappers.getMapper(IMapper.class), remoteCaller);
        deliveryIntegrationService = new DeliveryIntegrationServiceImpl(
                deliveriesClient, routesClient, ordersClient, remoteCaller);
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
    void getDriverProfile_combinesUserAndAssignments() {
        UUID driverId = UUID.randomUUID();
        UserDTO driver = new UserDTO(driverId, "Ali", "Driver", "ali@f.tn", "111", Role.DRIVER, true, LocalDateTime.now());
        DriverAssignment assignment = new DriverAssignment(1L, driverId, "veh-1",
                LocalDateTime.now(), LocalDateTime.now().plusDays(1), AssignmentStatus.Active, List.of());

        when(usersClient.findById(driverId)).thenReturn(driver);
        when(assignmentRepo.findByIdDriver(driverId)).thenReturn(List.of(assignment));

        DriverProfileDTO profile = driverIntegrationService.getDriverProfile(driverId);

        assertEquals(driverId, profile.user().id());
        assertEquals(1, profile.assignments().size());
    }

    @Test
    void getDriverRoutes_filtersRoutesByDriverId() {
        RouteDTO r1 = new RouteDTO(UUID.randomUUID(), 5L, "v1", null, LocalDateTime.now(), 12.0, RouteStatus.PLANNED, List.of());
        RouteDTO r2 = new RouteDTO(UUID.randomUUID(), 9L, "v2", null, LocalDateTime.now(), 25.0, RouteStatus.IN_PROGRESS, List.of());
        when(routesClient.findAll()).thenReturn(List.of(r1, r2));

        List<RouteDTO> driverRoutes = deliveryIntegrationService.getDriverRoutes(5L);

        assertEquals(1, driverRoutes.size());
        assertEquals(r1.id(), driverRoutes.getFirst().id());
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
