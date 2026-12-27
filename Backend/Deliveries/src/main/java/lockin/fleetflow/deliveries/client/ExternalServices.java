package lockin.fleetflow.deliveries.client;

import feign.FeignException;
import lockin.fleetflow.deliveries.client.dto.AssignmentDTO;
import lockin.fleetflow.deliveries.client.dto.OrderDTO;
import lockin.fleetflow.deliveries.client.dto.VehicleDTO;
import lockin.fleetflow.deliveries.exception.BusinessRuleException;
import lockin.fleetflow.deliveries.exception.ExternalServiceException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.UUID;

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
    private final boolean ordersEnabled;
    private final boolean vehiclesEnabled;
    private final boolean driversEnabled;

    // Each switch defaults to true and is only active when fleetflow.clients.enabled is true too.
    @Autowired
    public ExternalServices(OrderAPI orders, VehicleAPI vehicles, AssignmentAPI assignments,
                            @Value("${fleetflow.clients.enabled:true}") boolean enabled,
                            @Value("${fleetflow.clients.orders.enabled:true}") boolean ordersEnabled,
                            @Value("${fleetflow.clients.vehicles.enabled:true}") boolean vehiclesEnabled,
                            @Value("${fleetflow.clients.drivers.enabled:true}") boolean driversEnabled) {
        this.orders = orders;
        this.vehicles = vehicles;
        this.assignments = assignments;
        this.ordersEnabled = enabled && ordersEnabled;
        this.vehiclesEnabled = enabled && vehiclesEnabled;
        this.driversEnabled = enabled && driversEnabled;
    }

    /** All three remote checks on, or all off. */
    public ExternalServices(OrderAPI orders, VehicleAPI vehicles, AssignmentAPI assignments, boolean enabled) {
        this(orders, vehicles, assignments, enabled, true, true, true);
    }

    /** The order must exist in MS1 and must not be cancelled or already delivered. */
    public void assertOrderUsable(Long orderId) {
        if (!ordersEnabled) {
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
        if (!vehiclesEnabled) {
            return;
        }
        VehicleDTO vehicle = call("Vehicles", "Vehicle " + vehicleId, () -> vehicles.getVehicle(vehicleId));
        if (!"Available".equalsIgnoreCase(vehicle.status())) {
            throw new BusinessRuleException("Vehicle " + vehicleId + " is not available (status: " + vehicle.status() + ")");
        }
    }

    /** The driver must have an Active assignment in MS4. */
    public void assertDriverHasActiveAssignment(UUID driverId) {
        if (!driversEnabled) {
            return;
        }
        var all = call("Drivers", "Assignments", assignments::getAssignments);
        boolean active = all != null && all.stream().anyMatch(a -> isActiveFor(a, driverId));
        if (!active) {
            throw new BusinessRuleException("Driver " + driverId + " has no ACTIVE assignment");
        }
    }

public void assertDriverVehicleAssignment(UUID driverId, String vehicleId) {

    if (driversEnabled) {
        var all = call("Drivers", "Assignments",
                assignments::getAssignments);

        boolean active = all.stream().anyMatch(a ->
                driverId.equals(a.idDriver())
                && vehicleId.equals(a.idVehicle())
                && "Active".equalsIgnoreCase(a.status()));

        if (!active) {
            throw new BusinessRuleException(
                    "Driver has no ACTIVE assignment with vehicle " + vehicleId);
        }
    }

    if (vehiclesEnabled) {
        VehicleDTO vehicle = call("Vehicles",
                "Vehicle " + vehicleId,
                () -> vehicles.getVehicle(vehicleId));

        boolean available =
                "Available".equalsIgnoreCase(vehicle.status());

        boolean assigned =
                driversEnabled
                && "inUse".equalsIgnoreCase(vehicle.status());

        if (!available && !assigned) {
            throw new BusinessRuleException(
                    "Vehicle " + vehicleId
                    + " is not usable (status: "
                    + vehicle.status() + ")");
        }
    }
}

    private static boolean isActiveFor(AssignmentDTO a, UUID driverId) {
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
