package lockin.fleetflow.deliveries.client;

import feign.FeignException;
import feign.Request;
import lockin.fleetflow.deliveries.client.dto.AssignmentDTO;
import lockin.fleetflow.deliveries.client.dto.OrderDTO;
import lockin.fleetflow.deliveries.client.dto.VehicleDTO;
import lockin.fleetflow.deliveries.exception.BusinessRuleException;
import lockin.fleetflow.deliveries.exception.ExternalServiceException;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ExternalServicesTest {

    private final OrderAPI orders = mock(OrderAPI.class);
    private final VehicleAPI vehicles = mock(VehicleAPI.class);
    private final AssignmentAPI assignments = mock(AssignmentAPI.class);
    private final ExternalServices external = new ExternalServices(orders, vehicles, assignments, true);

    private static FeignException notFound() {
        Request request = Request.create(Request.HttpMethod.GET, "http://x", Collections.emptyMap(), null,
                StandardCharsets.UTF_8, null);
        return new FeignException.NotFound("404", request, null, Collections.emptyMap());
    }

    private static OrderDTO order(String status) {
        return new OrderDTO(1L, 1L, "Tunis", "Sfax", status, 2.0);
    }

    @Test
    void confirmedOrderIsAccepted() {
        when(orders.getOrder(1L)).thenReturn(order("CONFIRMED"));
        assertDoesNotThrow(() -> external.assertOrderUsable(1L));
    }

    @Test
    void cancelledOrDeliveredOrderIsRejected() {
        when(orders.getOrder(1L)).thenReturn(order("CANCELLED"));
        assertThrows(BusinessRuleException.class, () -> external.assertOrderUsable(1L));
        when(orders.getOrder(1L)).thenReturn(order("DELIVERED"));
        assertThrows(BusinessRuleException.class, () -> external.assertOrderUsable(1L));
    }

    @Test
    void unknownOrderIsABusinessError() {
        when(orders.getOrder(9L)).thenThrow(notFound());
        assertThrows(BusinessRuleException.class, () -> external.assertOrderUsable(9L));
    }

    @Test
    void remoteFailureBecomesExternalServiceException() {
        when(orders.getOrder(1L)).thenThrow(new RuntimeException("connection refused"));
        assertThrows(ExternalServiceException.class, () -> external.assertOrderUsable(1L));
    }

    @Test
    void onlyAvailableVehiclesAreAccepted() {
        when(vehicles.getVehicle("v1")).thenReturn(new VehicleDTO("v1", "123TN", "b", "m", "Available"));
        when(vehicles.getVehicle("v2")).thenReturn(new VehicleDTO("v2", "456TN", "b", "m", "inUse"));
        assertDoesNotThrow(() -> external.assertVehicleAvailable("v1"));
        assertThrows(BusinessRuleException.class, () -> external.assertVehicleAvailable("v2"));
    }

    @Test
    void driverNeedsAnActiveAssignment() {
        when(assignments.getAssignments()).thenReturn(List.of(
                new AssignmentDTO(1L, 5L, 10L, null, null, "Completed"),
                new AssignmentDTO(2L, 6L, 11L, null, null, "Active")));
        assertDoesNotThrow(() -> external.assertDriverHasActiveAssignment(6L));
        assertThrows(BusinessRuleException.class, () -> external.assertDriverHasActiveAssignment(5L)); // only Completed
        assertThrows(BusinessRuleException.class, () -> external.assertDriverHasActiveAssignment(99L)); // none
    }

    @Test
    void disabledClientsSkipAllChecks() {
        ExternalServices off = new ExternalServices(orders, vehicles, assignments, false);
        off.assertOrderUsable(1L);
        off.assertVehicleAvailable("v");
        off.assertDriverHasActiveAssignment(1L);
        verifyNoInteractions(orders, vehicles, assignments);
    }
}
