package lockin.fleetflow.users.messaging;

import lockin.fleetflow.users.service.IUserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class DeliveryEventListener {

    private final IUserService userService;

    @RabbitListener(queues = DeliveryEventsConfig.ROUTE_COMPLETED_QUEUE)
    public void onRouteCompleted(RouteCompletedEvent event) {
        log.info("Message route.completed reçu pour le chauffeur {}", event.driverId());
        userService.registerCompletedRoute(event.driverId());
    }
}
