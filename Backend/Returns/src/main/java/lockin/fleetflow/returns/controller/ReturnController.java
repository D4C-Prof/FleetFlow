package lockin.fleetflow.returns.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lockin.fleetflow.returns.domain.ReturnEventLog;
import lockin.fleetflow.returns.domain.ReturnStatus;
import lockin.fleetflow.returns.domain.ReturnType;
import lockin.fleetflow.returns.dto.*;
import lockin.fleetflow.returns.service.IReturnService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@Tag(name = "Returns (Service de Retour)", description = "Manage client returns, unsold stock returns, inspection, restocking, and async events")
@RestController
@RequestMapping("/returns")
@RequiredArgsConstructor
public class ReturnController {

    private final IReturnService returnService;

    @Operation(summary = "Create a return request (client return or unsold product return)")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReturnRequestDTO create(@Valid @RequestBody CreateReturnRequest request) {
        return returnService.createReturn(request);
    }

    @Operation(summary = "List return requests with optional filters")
    @GetMapping
    public List<ReturnRequestDTO> findAll(
            @RequestParam(required = false) ReturnStatus status,
            @RequestParam(required = false) ReturnType returnType,
            @RequestParam(required = false) String customerId,
            @RequestParam(required = false) Long orderId) {
        return returnService.findAll(status, returnType, customerId, orderId);
    }

    @Operation(summary = "Get a return request by ID")
    @GetMapping("/{id}")
    public ReturnRequestDTO findById(@PathVariable UUID id) {
        return returnService.findById(id);
    }

    @Operation(summary = "Get a return request by RMA number")
    @GetMapping("/rma/{rmaNumber}")
    public ReturnRequestDTO findByRma(@PathVariable String rmaNumber) {
        return returnService.findByRmaNumber(rmaNumber);
    }

    @Operation(summary = "Approve a requested return")
    @PostMapping("/{id}/approve")
    public ReturnRequestDTO approve(@PathVariable UUID id) {
        return returnService.approveReturn(id);
    }

    @Operation(summary = "Reject a requested return")
    @PostMapping("/{id}/reject")
    public ReturnRequestDTO reject(
            @PathVariable UUID id,
            @RequestParam(required = false) String notes) {
        return returnService.rejectReturn(id, notes);
    }

    @Operation(summary = "Schedule reverse pickup with a driver (sync check with Users/Deliveries)")
    @PostMapping("/{id}/schedule-pickup")
    public ReturnRequestDTO schedulePickup(
            @PathVariable UUID id,
            @Valid @RequestBody SchedulePickupRequest request) {
        return returnService.schedulePickup(id, request);
    }

    @Operation(summary = "Mark returned products as received at the warehouse")
    @PostMapping("/{id}/receive")
    public ReturnRequestDTO receive(@PathVariable UUID id) {
        return returnService.markReceivedAtWarehouse(id);
    }

    @Operation(summary = "Inspect returned products, set disposition, and restock in Storage if RESTOCK")
    @PostMapping("/{id}/inspect")
    public ReturnRequestDTO inspect(
            @PathVariable UUID id,
            @Valid @RequestBody InspectReturnRequest request) {
        return returnService.inspectReturn(id, request);
    }

    @Operation(summary = "Mark refund as completed")
    @PostMapping("/{id}/refund")
    public ReturnRequestDTO refund(@PathVariable UUID id) {
        return returnService.markRefunded(id);
    }

    @Operation(summary = "Update return status (validated state machine)")
    @PatchMapping("/{id}/status")
    public ReturnRequestDTO updateStatus(
            @PathVariable UUID id,
            @Valid @RequestBody StatusUpdateRequest request) {
        return returnService.updateStatus(id, request.status());
    }

    @Operation(summary = "Cancel a return before pickup/arrival")
    @PostMapping("/{id}/cancel")
    public ReturnRequestDTO cancel(@PathVariable UUID id) {
        return returnService.cancelReturn(id);
    }

    @Operation(summary = "Get return statistics by status, type, and reason")
    @GetMapping("/statistics")
    public ReturnStatisticsDTO statistics() {
        return returnService.getStatistics();
    }

    @Operation(summary = "List all asynchronous return event logs")
    @GetMapping("/events")
    public List<ReturnEventLog> allEvents() {
        return returnService.getAllEventLogs();
    }

    @Operation(summary = "List asynchronous event logs for a specific return")
    @GetMapping("/{id}/events")
    public List<ReturnEventLog> returnEvents(@PathVariable UUID id) {
        return returnService.getEventLogsForReturn(id);
    }
}
