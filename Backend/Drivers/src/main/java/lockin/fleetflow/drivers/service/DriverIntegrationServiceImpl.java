package lockin.fleetflow.drivers.service;

import lockin.fleetflow.drivers.client.IUsersClient;
import lockin.fleetflow.drivers.client.RemoteServiceCaller;
import lockin.fleetflow.drivers.dto.*;
import lockin.fleetflow.drivers.exception.BusinessRuleException;
import lockin.fleetflow.drivers.repository.IAssignmentRepsitory;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executor;

@Slf4j
@Service
@RequiredArgsConstructor
public class DriverIntegrationServiceImpl implements IDriverIntegrationService {

    private final IUsersClient usersClient;
    private final IAssignmentRepsitory assignmentRepo;
    private final IMapper mapper;
    private final RemoteServiceCaller remoteCaller;
    @Qualifier("driversTaskExecutor")
    private final Executor driversTaskExecutor;

    @Override
    public List<UserDTO> getAllDrivers(boolean activeOnly) {
        List<UserDTO> drivers = remoteCaller.call(
                "Users", "Drivers list",
                () -> usersClient.findAllByRole(Role.DRIVER));
        if (!activeOnly) {
            return drivers;
        }
        return drivers.stream().filter(UserDTO::active).toList();
    }

    @Override
    @Async("driversTaskExecutor")
    public CompletableFuture<List<UserDTO>> getAllDriversAsync(boolean activeOnly) {
        log.info("[ASYNC] Fetching drivers (activeOnly={}) on thread: {}",
                activeOnly, Thread.currentThread().getName());
        return CompletableFuture.completedFuture(getAllDrivers(activeOnly));
    }

    @Override
    public UserDTO getDriverById(UUID driverId) {
        UserDTO user = remoteCaller.call("Users", "Driver " + driverId, () -> usersClient.findById(driverId));
        if (user.role() != Role.DRIVER) {
            throw new BusinessRuleException("User " + driverId + " is not a DRIVER (role: " + user.role() + ")");
        }
        return user;
    }

    @Override
    public DriverProfileDTO getDriverProfile(UUID driverId) {
        UserDTO driver = getDriverById(driverId);
        List<AssignmentDTO> assignments = mapper.assToDTOList(assignmentRepo.findByIdDriver(driverId));
        return new DriverProfileDTO(driver, assignments);
    }

    @Override
    @Async("driversTaskExecutor")
    public CompletableFuture<DriverProfileDTO> getDriverProfileAsync(UUID driverId) {
        log.info("[ASYNC] Building driver profile {} in parallel on thread: {}",
                driverId, Thread.currentThread().getName());
        CompletableFuture<UserDTO> driverFuture = CompletableFuture.supplyAsync(
                () -> getDriverById(driverId), driversTaskExecutor);
        CompletableFuture<List<AssignmentDTO>> assignmentsFuture = CompletableFuture.supplyAsync(
                () -> mapper.assToDTOList(assignmentRepo.findByIdDriver(driverId)), driversTaskExecutor);

        CompletableFuture.allOf(driverFuture, assignmentsFuture);
        return CompletableFuture.completedFuture(new DriverProfileDTO(
                remoteCaller.joinUnwrapped(driverFuture),
                remoteCaller.joinUnwrapped(assignmentsFuture)));
    }
}

