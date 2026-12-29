# FleetFlow Notifications Microservice (Express.js)

Event-driven notification backend service built with **Node.js / Express.js**, **RabbitMQ (`amqplib`)**, **Server-Sent Events (SSE)**, and **Eureka** discovery.

## Default Port

- Service URL: `http://localhost:8088`
- API Gateway Route: `http://localhost:9000/api/notifications/**`

## RabbitMQ Bindings

| Exchange | Routing Key | Queue | Source Microservice |
| --- | --- | --- | --- |
| `fleetflow.events` | `user.created` | `notification.user-created` | `Users` |
| `fleetflow.deliveries` | `delivery.status.changed`, `route.completed`, `route.cancelled`, `incident.reported` | `notification.deliveries` | `Deliveries` |
| `fleetflow.returns.exchange` | `return.#` | `notification.returns` | `Returns` |
| `fleetflow.events` | `notification.send`, `order.#`, `storage.#`, `vehicle.#`, `driver.#` | `notification.events` | Any microservice |

## Run Locally

```bash
cd Backend/Notifications
npm install
npm start
```

