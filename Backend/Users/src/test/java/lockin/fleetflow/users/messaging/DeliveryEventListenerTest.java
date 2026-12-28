package lockin.fleetflow.users.messaging;

import lockin.fleetflow.users.service.IUserService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.UUID;

import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class DeliveryEventListenerTest {

    // Faux service utilisateurs
    @Mock
    private IUserService userService;

    @InjectMocks
    private DeliveryEventListener listener;

    @Test
    void routeCompletedMessageIsPassedToTheService() {
        UUID driverId = UUID.randomUUID();
        RouteCompletedEvent event = new RouteCompletedEvent(UUID.randomUUID(), driverId, "veh-1", Instant.now());

        listener.onRouteCompleted(event);

        verify(userService).registerCompletedRoute(driverId);
    }
}
