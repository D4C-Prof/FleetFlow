package lockin.fleetflow.deliveries.client;

import feign.FeignException;
import lockin.fleetflow.deliveries.client.dto.AssignmentDTO;
import lockin.fleetflow.deliveries.client.dto.OrderDTO;
import lockin.fleetflow.deliveries.client.dto.VehicleDTO;
import lockin.fleetflow.deliveries.exception.BusinessRuleException;
import lockin.fleetflow.deliveries.exception.ExternalServiceException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * The one place that knows how the other microservices' answers map to MS5 business rules
 * (anti-corruption layer). When a teammate changes an API, adapt the Feign interface and this class only.
 * Set fleetflow.clients.enabled=false to skip all remote checks (tests, running MS5 alone).
 */
@Component
public class ExternalServices {

    private final OrderAPI orders;
    private final VehicleAPI vehicles;
    private final AssignmentAPI assignments;
    private final boolean enabled;

    public ExternalServices(OrderAPI orders, VehicleAPI vehicles, AssignmentAPI assignments,
                            @Value("${fleetflow.clients.enabled:true}") boolean enabled) {
        this.orders = orders;
        this.vehicles = vehicles;
        this.assignments = assignments;
        this.enabled = enabled;
    }

    /** The order must exist in MS1 and must not be cancelled or already delivered. */
    public void assertOrderUsable(Long orderId) {
        if (!enabled) {
            return;
        }
        OrderDTO order = call("Orders", "Order " + orderId, () -> orders.getOrder(orderId));
        String status = order.status();
        if ("CANCELLED".equalsIgnoreCase(status) || "DELIVERED".equalsIgnoreCase(status)) {
            throw new BusinessRuleException("Order " + orderId + " is " + status + " and cannot be delivered");
        }
    }

    /** The vehicle must exist in MS3 and have status Available. */
    public void assertVehicleAvailable(String vehicleId) {
        if (!enabled) {
            return;
        }
        VehicleDTO vehicle = call("Vehicles", "Vehicle " + vehicleId, () -> vehicles.getVehicle(vehicleId));
        if (!"Available".equalsIgnoreCase(vehicle.status())) {
            throw new BusinessRuleException("Vehicle " + vehicleId + " is not available (status: " + vehicle.status() + ")");
        }
    }

    /** The driver must have an Active assignment in MS4. */
    public void assertDriverHasActiveAssignment(Long driverId) {
        if (!enabled) {
            return;
        }
        var all = call("Drivers", "Assignments", assignments::getAssignments);
        boolean active = all != null && all.stream().anyMatch(a -> isActiveFor(a, driverId));
        if (!active) {
            throw new BusinessRuleException("Driver " + driverId + " has no ACTIVE assignment");
        }
    }

    private static boolean isActiveFor(AssignmentDTO a, Long driverId) {
        return driverId.equals(a.idDriver()) && "Active".equalsIgnoreCase(a.status());
    }

    private <T> T call(String service, String what, java.util.function.Supplier<T> request) {
        try {
            T result = request.get();
            if (result == null) {
                throw new BusinessRuleException(what + " not found in " + service + " service");
            }
            return result;
        } catch (FeignException.NotFound e) {
            throw new BusinessRuleException(what + " not found in " + service + " service");
        } catch (RuntimeException e) {
            throw new ExternalServiceException(service + " service is unavailable or returned an error", e);
        }
    }
}
