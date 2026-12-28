package lockin.fleetflow.returns.messaging;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConditionalOnProperty(name = "fleetflow.messaging.rabbitmq.enabled", havingValue = "true")
public class RabbitMqConfig {

    @Bean
    public TopicExchange returnsExchange(
            @Value("${fleetflow.messaging.rabbitmq.exchange:fleetflow.returns.exchange}") String exchangeName) {
        return new TopicExchange(exchangeName, true, false);
    }

    @Bean
    public Queue returnsEventsQueue(
            @Value("${fleetflow.messaging.rabbitmq.queue:fleetflow.returns.events.queue}") String queueName) {
        return new Queue(queueName, true);
    }

    @Bean
    public Binding returnsEventsBinding(Queue returnsEventsQueue, TopicExchange returnsExchange) {
        return BindingBuilder.bind(returnsEventsQueue).to(returnsExchange).with("return.#");
    }
}
