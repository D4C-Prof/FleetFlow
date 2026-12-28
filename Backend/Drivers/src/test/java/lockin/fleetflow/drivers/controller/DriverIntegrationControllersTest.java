package lockin.fleetflow.drivers.controller;

import lockin.fleetflow.drivers.dto.*;
import lockin.fleetflow.drivers.exception.BusinessRuleException;
import lockin.fleetflow.drivers.exception.GlobalExceptionHandler;
import lockin.fleetflow.drivers.exception.ResourceNotFoundException;
import lockin.fleetflow.drivers.service.IDeliveryIntegrationService;
import lockin.fleetflow.drivers.service.IDriverIntegrationService;
import lockin.fleetflow.drivers.service.IVehicleIntegrationService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class DriverIntegrationControllersTest {

    @Mock
    private IDriverIntegrationService driverIntegrationService;
    @Mock
    private IVehicleIntegrationService vehicleIntegrationService;
    @Mock
    private IDeliveryIntegrationService deliveryIntegrationService;

    @Test
    void driverUserController_listsDriversAndHandlesNotFound() throws Exception {
        MockMvc mvc = MockMvcBuilders.standaloneSetup(new DriverUserController(driverIntegrationService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        UUID id = UUID.randomUUID();
        UserDTO driver = new UserDTO(id, "Ali", "Ben", "ali@f.tn", "22111000", Role.DRIVER, true, LocalDateTime.now());
        when(driverIntegrationService.getAllDrivers(true)).thenReturn(List.of(driver));
        when(driverIntegrationService.getAllDriversAsync(true)).thenReturn(CompletableFuture.completedFuture(List.of(driver)));
        when(driverIntegrationService.getDriverById(id)).thenThrow(new ResourceNotFoundException("Driver not found"));

        mvc.perform(get("/users").param("activeOnly", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].role").value("DRIVER"));

        var asyncResult = mvc.perform(get("/users/async").param("activeOnly", "true"))
                .andExpect(request().asyncStarted())
                .andReturn();
        mvc.perform(asyncDispatch(asyncResult))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].role").value("DRIVER"));

        mvc.perform(get("/users/{id}", id))
                .andExpect(status().isNotFound());
    }

    @Test
    void driverVehicleController_listsAvailableVehiclesAndHandlesConflict() throws Exception {
        MockMvc mvc = MockMvcBuilders.standaloneSetup(new DriverVehicleController(vehicleIntegrationService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        VehicleDTO v = VehicleDTO.builder().id("v1").registration("123 Tun 456").brand("Ford").model("Transit")
                .year(2022).mileage(10000).status(VehicleStatus.Available).build();
        VehicleReadinessDTO readiness = new VehicleReadinessDTO(v, List.of(), false, true);
        when(vehicleIntegrationService.getAvailableVehicles()).thenReturn(List.of(v));
        when(vehicleIntegrationService.getVehicleReadinessAsync("v1"))
                .thenReturn(CompletableFuture.completedFuture(readiness));
        when(vehicleIntegrationService.getVehicleById("missing")).thenThrow(new BusinessRuleException("Unavailable"));

        mvc.perform(get("/vehicles/available"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value("v1"));

        var asyncResult = mvc.perform(get("/vehicles/v1/readiness/async"))
                .andExpect(request().asyncStarted())
                .andReturn();
        mvc.perform(asyncDispatch(asyncResult))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.readyForAssignment").value(true));

        mvc.perform(get("/vehicles/missing"))
                .andExpect(status().isConflict());
    }

    @Test
    void driverDeliveryAndRouteAndOrderControllers_routeAndValidateRequests() throws Exception {
        MockMvc mvc = MockMvcBuilders.standaloneSetup(
                        new DriverDeliveryController(deliveryIntegrationService),
                        new DriverRouteController(deliveryIntegrationService),
                        new DriverOrderController(deliveryIntegrationService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        UUID driverId = UUID.randomUUID();
        UUID deliveryId = UUID.randomUUID();
        UUID routeId = UUID.randomUUID();
        DeliveryDTO updated = new DeliveryDTO(deliveryId, routeId, 100L, null, 1, DeliveryStatus.IN_PROGRESS, null, null);
        DriverDeliveryDashboardDTO dashboard = new DriverDeliveryDashboardDTO(
                driverId, List.of(updated), List.of(), new DeliveryStatisticsDTO(12, 1, 2));
        when(deliveryIntegrationService.updateDeliveryStatus(eq(deliveryId), eq(driverId), any(StatusUpdateRequest.class)))
                .thenReturn(updated);
        when(deliveryIntegrationService.getDriverStatistics(driverId))
                .thenReturn(new DeliveryStatisticsDTO(12, 1, 2));
        when(deliveryIntegrationService.getDriverDashboardAsync(driverId))
                .thenReturn(CompletableFuture.completedFuture(dashboard));
        when(deliveryIntegrationService.getPackageByBarcode("PKG-123"))
                .thenReturn(new PackageDTO(1L, "PKG-123", 4.5, 10.0, 10.0, 10.0, PackageStatus.IN_TRANSIT));

        mvc.perform(put("/deliveries/{id}/status", deliveryId)
                        .header("X-User-Id", driverId.toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"IN_PROGRESS\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));

        mvc.perform(get("/deliveries/driver/{driverId}/statistics", driverId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.completedDeliveries").value(12));

        var asyncDashboard = mvc.perform(get("/deliveries/driver/{driverId}/dashboard/async", driverId))
                .andExpect(request().asyncStarted())
                .andReturn();
        mvc.perform(asyncDispatch(asyncDashboard))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.statistics.completedDeliveries").value(12));

        mvc.perform(get("/orders/packages/PKG-123"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.barcode").value("PKG-123"));
    }
}

