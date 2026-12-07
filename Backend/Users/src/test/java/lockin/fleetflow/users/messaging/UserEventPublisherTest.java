package lockin.fleetflow.users.messaging;

import lockin.fleetflow.users.domain.Role;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class UserEventPublisherTest {

    // Faux RabbitMQ
    @Mock
    private RabbitTemplate rabbitTemplate;

    @InjectMocks
    private UserEventPublisher publisher;

    private final UserCreatedEvent event =
            new UserCreatedEvent(UUID.randomUUID(), "Ali", "ali@test.com", Role.CUSTOMER);

    @Test
    void publishSendsTheMessageToTheExchange() {
        publisher.publishUserCreated(event);

        verify(rabbitTemplate).convertAndSend(RabbitConfig.EXCHANGE, RabbitConfig.USER_CREATED_KEY, event);
    }

    @Test
    void publishDoesNotFailWhenRabbitMqIsDown() {
        doThrow(new AmqpException("broker indisponible")).when(rabbitTemplate)
                .convertAndSend(RabbitConfig.EXCHANGE, RabbitConfig.USER_CREATED_KEY, event);

        assertDoesNotThrow(() -> publisher.publishUserCreated(event));
    }
}
