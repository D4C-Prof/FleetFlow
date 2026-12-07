package lockin.fleetflow.users.messaging;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitConfig {

    public static final String EXCHANGE = "fleetflow.events";
    public static final String USER_CREATED_KEY = "user.created";
    public static final String USER_CREATED_QUEUE = "notification.user-created";

    @Bean
    TopicExchange fleetflowExchange() {
        return new TopicExchange(EXCHANGE);
    }

    // File durable : les messages attendent le consommateur
    @Bean
    Queue userCreatedQueue() {
        return new Queue(USER_CREATED_QUEUE, true);
    }

    @Bean
    Binding userCreatedBinding(Queue userCreatedQueue, TopicExchange fleetflowExchange) {
        return BindingBuilder.bind(userCreatedQueue).to(fleetflowExchange).with(USER_CREATED_KEY);
    }

    // Les messages sont envoyés en JSON
    @Bean
    MessageConverter jsonMessageConverter() {
        return new JacksonJsonMessageConverter();
    }
}
