package lockin.fleetflow.users.messaging;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DeliveryEventsConfig {

    // Exchange appartenant à Deliveries : même nom et mêmes options que chez lui
    public static final String EXCHANGE = "fleetflow.deliveries";
    public static final String ROUTE_COMPLETED_KEY = "route.completed";
    public static final String ROUTE_COMPLETED_QUEUE = "users.route-completed";

    @Bean
    TopicExchange deliveriesExchange() {
        return new TopicExchange(EXCHANGE, true, false);
    }

    // Users est le consommateur : c'est lui qui déclare sa queue
    @Bean
    Queue routeCompletedQueue() {
        return new Queue(ROUTE_COMPLETED_QUEUE, true);
    }

    @Bean
    Binding routeCompletedBinding(Queue routeCompletedQueue, TopicExchange deliveriesExchange) {
        return BindingBuilder.bind(routeCompletedQueue).to(deliveriesExchange).with(ROUTE_COMPLETED_KEY);
    }
}
