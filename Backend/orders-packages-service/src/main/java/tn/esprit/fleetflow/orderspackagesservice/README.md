# Orders and Packages (MS1)

MS1 exposes order and package APIs on port `8081`, registers as `orders-packages-service` in Eureka, and stores data in PostgreSQL (`orders_db`). The reference Gateway runs on port `9000`, but no route definitions for MS1 were found in the checked Gateway or Config Server configuration; configure and verify those routes before relying on Gateway access.

## Local configuration

Java 17 or newer and Maven are required. Start PostgreSQL, RabbitMQ (AMQP `5672`, management UI/API `15672`), and Eureka (`8761`) first. Set `DB_PASSWORD`, `RABBITMQ_USERNAME`, and `RABBITMQ_PASSWORD` in the process environment before starting MS1. Optional overrides are `DB_USERNAME` (defaults to `postgres`), `EUREKA_URL` (defaults to `http://localhost:8761/eureka`), and `FLEETFLOW_MESSAGING_ENABLED` (defaults to `true`). Spring Boot 4 uses `spring-boot-starter-rabbitmq` for the AMQP 0.9 API used by the Deliveries contract; `spring-boot-starter-amqp` targets generic AMQP 1.0. The Rabbit listener is explicitly enabled and starts automatically when messaging is enabled. No credentials are stored in this service's config.

PowerShell startup example (supply secret values in your local terminal, not in source control):

```powershell
$env:DB_PASSWORD = '<your database password>'
$env:RABBITMQ_USERNAME = '<your RabbitMQ username>'
$env:RABBITMQ_PASSWORD = '<your RabbitMQ password>'
$env:FLEETFLOW_MESSAGING_ENABLED = 'true'
.\mvnw.cmd spring-boot:run
```

After startup, check `http://localhost:8081/actuator/health`, the RabbitMQ management UI, and the Eureka dashboard. MS1 declares durable exchange `fleetflow.deliveries`, queue `orders-packages.delivery-status`, and binding key `delivery.status.changed`.

## API

- `POST /api/orders`: create a PENDING order; body contains a Users UUID `customerId`, `origin`, `destination`, and at least one package with positive dimensions and weight.
- `GET /api/orders[?customerId=<uuid>]`, `GET /api/orders/{id}`, `GET /api/orders/{id}/tracking`, and `GET /api/orders/statistics`.
- `PUT /api/orders/{id}` updates customer and route while PENDING or CONFIRMED.
- `PATCH /api/orders/{id}/confirm` and `PATCH /api/orders/{id}/cancel` perform allowed status changes.
- `POST /api/orders/{id}/packages` adds a package while PENDING or CONFIRMED.
- `GET /api/packages/{barcode}` retrieves a package.
- Swagger UI: `/swagger-ui/index.html`.

## Service contracts

Customer IDs are UUIDs, matching Users. The Feign client calls `GET /api/users/{id}`; only an active `CUSTOMER` may create or update an order. A missing Users service, timeout, or other remote failure returns 503 instead of accepting an unverified customer. The Users service can itself appear DOWN when its required `DB_PASSWORD` is absent or its database health check fails; configure Users' environment and check its `/actuator/health` before diagnosing the Gateway 503 as an MS1 routing issue.

MS1 listens on the existing Deliveries JSON contract: durable queue `orders-packages.delivery-status` bound to exchange `fleetflow.deliveries` with key `delivery.status.changed`. Payload fields are `deliveryId`, `routeId`, `orderId`, `status`, and `occurredAt`; status is serialized as a string. An `IN_PROGRESS` event moves a valid order to IN_TRANSIT; `DELIVERED` moves it to DELIVERED, and updates its packages. Events for unrecognized statuses do not change MS1 state.

Storage exposes allocation operations under `/allocations`; its request requires a package database ID and storage bay ID, while barcode and actor (`performedBy`) are optional. MS1 currently has no defined contract for selecting a storage bay, so allocation remains managed by Storage's API. The reference `Notifications` directory is empty and defines no notification API or event contract; MS1 does not publish notification messages.

## State rules

PENDING can become CONFIRMED or CANCELLED; CONFIRMED can become IN_TRANSIT or CANCELLED; IN_TRANSIT can become DELIVERED. Delivered and cancelled orders are terminal. Packages are registered on creation and follow the delivery event to IN_TRANSIT and DELIVERED. Invalid edits, package additions, and transitions return HTTP 409.
