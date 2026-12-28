# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary users:** Unified operations and dispatch managers (`LOGISTICS_MANAGER`, `FLEET_MANAGER`, `WAREHOUSE_MANAGER`, and `ADMIN`) overseeing daily supply chain and fleet execution from desktop operations consoles.
- **Secondary operational actors (supported by backend roles and endpoints):** Drivers (`DRIVER`) executing assigned routes, updating delivery statuses, and reporting delivery incidents; Customers (`CUSTOMER`) associated with shipment orders and order tracking.

## Product Purpose

FleetFlow unifies supply chain operations (shipment orders, package barcoding, warehouse & bay capacity management) with fleet operations (vehicle registry, maintenance tracking, driver assignments, and multi-stop route delivery) into one connected operations platform backed by Spring Boot microservices (`Backend/`) and an Angular 21 web application (`Frontend/`). Success means operators can trace and advance work cleanly from order creation through warehouse allocation, driver/vehicle assignment, and final delivery without switching disconnected tools.

## Positioning

Role-tailored operational workspaces connected end-to-end across real distributed microservices: each operational role sees its dedicated workflows without clutter from unrelated modules, while every screen maps strictly to live backend capabilities through the API Gateway (`APIGateway` on `:9000`) rather than mock placeholders.

## Operating Context

- **Architecture:** Angular 21 SPA (`Frontend/`, served at `http://localhost:4200` in dev) communicating over REST + CORS with `APIGateway` (`:9000`), backed by Eureka (`:8761`), `ConfigServer` (`:8888`), and 6 active microservices:
  - `orders-packages-service` (`:8081`, PostgreSQL `orders_db`)
  - `Storage` (`:8082`, MySQL `Storage`)
  - `Vehicles` (`:8083`, MongoDB `vehicles_maintenance`)
  - `Drivers` (`:8084`, MySQL `Drivers`)
  - `Deliveries` (`:8085`, MySQL `Deliveries`, RabbitMQ events)
  - `Users` (`:8086`, PostgreSQL `users_db`, RabbitMQ events)
- **Key operational workflows:**
  - Account & role lifecycle (`Users` + unfinished-delivery safety checks).
  - Order intake, package generation (`PKG-...` barcodes), and tracking.
  - Warehouse/bay capacity planning, package allocation/release, and audit logging.
  - Fleet inventory, maintenance scheduling, and readiness validation.
  - Validated driver-to-vehicle assignments, hiccups, and status histories.
  - Multi-stop route planning, nearest-neighbor stop optimization, driver dispatch, live progress tracking, delivery status transitions, and incident reporting.

## Capabilities and Constraints

- **Strict backend fidelity:** Every UI route, form, and action must bind strictly to existing implemented microservice endpoints. Do not invent unimplemented backend features (such as authentication/JWT login flows, real-time GPS map streaming, or notification inbox UI while `Backend/Notifications/` is still an empty placeholder).
- **Cross-service rules to respect in UI flows:**
  - `Users` blocks deleting, deactivating, or changing a `DRIVER` role if `Deliveries` reports unfinished (`PENDING` / `IN_PROGRESS`) deliveries.
  - `Drivers` assignment validation requires an active `DRIVER`, an `Available` vehicle with no `IN_PROGRESS` maintenance, and flips the vehicle status to `inUse`.
  - `Deliveries` route start requires at least one delivery stop, an assigned driver with an `Active` assignment, and an `Available` vehicle; delivery status transitions are forward-only (`PENDING` -> `IN_PROGRESS` -> `DELIVERED` or `FAILED` -> `RESCHEDULED`) and require the `X-User-Id` header matching the route's assigned driver.
- **Undecided / future scope:** Authentication/SSO integration (current `X-User-Id` header is a temporary stand-in until gateway auth exists) and `Notifications` microservice UI are not yet implemented.

## Brand Commitments

- **Product name:** FleetFlow.
- **Language:** English UI copy throughout (even where backend validation messages are in French).
- **Assets:** No binding logo, custom icon set, or locked brand palette exists yet.

## Evidence on Hand

- `README.md`: Project overview, stack, and contributor list (LockIn / Esprit academic project).
- `Frontend/src/app/`: Working Angular 21 application (`dashboard`, `users`, `orders`, `storage`, `vehicles`, `drivers`, `deliveries` pages) wired to `http://localhost:9000`.
- `Backend/`: Verified Spring Boot controllers, DTOs, Feign clients, and domain rules across all 6 business services + `Eureka`, `ConfigServer`, and `APIGateway`.
- `Documentation/`: Contains empty `.gitkeep` folders (`Diagrams/`, `Presentation/`); no external testimonials, benchmarks, or marketing case studies exist and none should be fabricated.

## Product Principles

1. **Role-scoped clarity over everything-everywhere menus:** Tailor each workspace to the decisions and actions of its specific role (`LOGISTICS_MANAGER`, `FLEET_MANAGER`, `WAREHOUSE_MANAGER`, `DRIVER`, `ADMIN`, `CUSTOMER`) instead of exposing every table to every user.
2. **Truthful API surface:** Only expose controls backed by real microservice endpoints, and surface backend business-rule constraints clearly before or when an action fails.
3. **End-to-end operational traceability:** Keep cross-service identifiers and status transitions (order -> storage allocation -> driver/vehicle assignment -> route stop -> incident) legible and easy to follow across modules.
4. **Resilience to partial service availability:** Microservices fail independently; degrade gracefully and communicate service availability clearly when an individual backend service is offline.
