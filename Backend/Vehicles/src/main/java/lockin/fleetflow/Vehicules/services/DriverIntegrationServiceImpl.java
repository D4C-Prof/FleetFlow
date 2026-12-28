package lockin.fleetflow.Vehicules.services;

import lockin.fleetflow.Vehicules.client.IDriverClient;
import lockin.fleetflow.Vehicules.web.dto.DriverAssignmentDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.concurrent.CompletableFuture;

@Slf4j
@Service
@RequiredArgsConstructor
public class DriverIntegrationServiceImpl implements IDriverIntegrationService {

    private final IDriverClient driverClient;

    @Override
    public DriverAssignmentDTO getAssignmentByIdSync(long assignmentId) {
        log.info("[SYNC] Fetching assignment {} from Drivers on thread: {}",
                assignmentId, Thread.currentThread().getName());
        return driverClient.getAssignmentById(assignmentId);
    }

    @Override
    @Async
    public CompletableFuture<List<DriverAssignmentDTO>> getAllAssignmentsAsync() {
        log.info("[ASYNC] Fetching all assignments from Drivers on thread: {}",
                Thread.currentThread().getName());
        List<DriverAssignmentDTO> assignments = driverClient.getAllAssignments();
        return CompletableFuture.completedFuture(assignments);
    }
}
