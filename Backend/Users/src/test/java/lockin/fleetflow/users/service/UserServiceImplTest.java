package lockin.fleetflow.users.service;

import feign.FeignException;
import lockin.fleetflow.users.client.DeliveryClient;
import lockin.fleetflow.users.messaging.UserCreatedEvent;
import org.springframework.context.ApplicationEventPublisher;
import lockin.fleetflow.users.client.DeliverySummary;
import lockin.fleetflow.users.exception.ActiveDeliveriesException;
import lockin.fleetflow.users.exception.RemoteServiceException;
import java.util.List;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import lockin.fleetflow.users.domain.Role;
import lockin.fleetflow.users.domain.User;
import lockin.fleetflow.users.dto.UserDTO;
import lockin.fleetflow.users.dto.UserRequest;
import lockin.fleetflow.users.exception.DuplicateEmailException;
import lockin.fleetflow.users.exception.ResourceNotFoundException;
import lockin.fleetflow.users.repository.IUserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceImplTest {

    // Fausse base : aucune connexion à PostgreSQL
    @Mock
    private IUserRepository userRepository;

    // Faux service Deliveries
    @Mock
    private DeliveryClient deliveryClient;

    // Faux émetteur d'événements
    @Mock
    private ApplicationEventPublisher eventPublisher;

    @InjectMocks
    private UserServiceImpl userService;

    private final UserRequest request =
            new UserRequest("Ali", "Ben Salah", "ali@test.com", "22123456", Role.DRIVER);

    @Test
    void createSavesTheUserWhenEmailIsFree() {
        when(userRepository.existsByEmailIgnoreCase("ali@test.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(call -> call.getArgument(0));

        UserDTO result = userService.create(request);

        assertEquals("ali@test.com", result.email());
        assertEquals(Role.DRIVER, result.role());
        verify(userRepository).save(any(User.class));
        verify(eventPublisher).publishEvent(any(UserCreatedEvent.class));
    }

    @Test
    void createFailsWhenEmailIsAlreadyUsed() {
        when(userRepository.existsByEmailIgnoreCase("ali@test.com")).thenReturn(true);

        assertThrows(DuplicateEmailException.class, () -> userService.create(request));

        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void findByIdFailsWhenUserDoesNotExist() {
        UUID id = UUID.randomUUID();
        when(userRepository.findById(id)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> userService.findById(id));
    }

    @Test
    void setActiveFalseDeactivatesTheUser() {
        UUID id = UUID.randomUUID();
        User user = User.builder().id(id).role(Role.DRIVER).build();
        when(userRepository.findById(id)).thenReturn(Optional.of(user));

        UserDTO result = userService.setActive(id, false);

        assertFalse(result.active());
    }

    @Test
    void deactivateFailsWhenDriverHasUnfinishedDeliveries() {
        User driver = existingDriver();
        when(deliveryClient.findByDriver(driver.getId()))
                .thenReturn(List.of(new DeliverySummary(UUID.randomUUID(), "IN_PROGRESS")));

        assertThrows(ActiveDeliveriesException.class, () -> userService.setActive(driver.getId(), false));

        assertTrue(driver.isActive());
    }

    @Test
    void deactivateFailsWhenDeliveriesServiceIsDown() {
        User driver = existingDriver();
        when(deliveryClient.findByDriver(driver.getId())).thenThrow(mock(FeignException.class));

        assertThrows(RemoteServiceException.class, () -> userService.setActive(driver.getId(), false));

        assertTrue(driver.isActive());
    }

    @Test
    void deleteIsAllowedWhenAllDeliveriesAreFinished() {
        User driver = existingDriver();
        when(deliveryClient.findByDriver(driver.getId()))
                .thenReturn(List.of(new DeliverySummary(UUID.randomUUID(), "DELIVERED")));

        userService.delete(driver.getId());

        verify(userRepository).delete(driver);
    }

    @Test
    void changingDriverRoleFailsWhenDriverHasUnfinishedDeliveries() {
        User driver = existingDriver();
        when(deliveryClient.findByDriver(driver.getId()))
                .thenReturn(List.of(new DeliverySummary(UUID.randomUUID(), "PENDING")));
        UserRequest toCustomer =
                new UserRequest("Ali", "Ben Salah", "ali@test.com", "22123456", Role.CUSTOMER);

        assertThrows(ActiveDeliveriesException.class, () -> userService.update(driver.getId(), toCustomer));

        assertEquals(Role.DRIVER, driver.getRole());
    }

    @Test
    void registerCompletedRouteIncrementsTheCounter() {
        User driver = existingDriver();

        userService.registerCompletedRoute(driver.getId());
        userService.registerCompletedRoute(driver.getId());

        assertEquals(2, driver.getCompletedRoutes());
    }

    @Test
    void registerCompletedRouteIgnoresAnUnknownDriver() {
        UUID id = UUID.randomUUID();
        when(userRepository.findById(id)).thenReturn(Optional.empty());

        userService.registerCompletedRoute(id);

        verify(userRepository, never()).save(any(User.class));
    }

    private User existingDriver() {
        UUID id = UUID.randomUUID();
        User driver = User.builder().id(id).role(Role.DRIVER).build();
        when(userRepository.findById(id)).thenReturn(Optional.of(driver));
        return driver;
    }
}
