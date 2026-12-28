package lockin.fleetflow.Vehicules.services;

import lockin.fleetflow.Vehicules.web.dto.DriverAssignmentDTO;

import java.util.List;
import java.util.concurrent.CompletableFuture;

public interface IDriverIntegrationService {

    DriverAssignmentDTO getAssignmentByIdSync(long assignmentId);

    CompletableFuture<List<DriverAssignmentDTO>> getAllAssignmentsAsync();
}
