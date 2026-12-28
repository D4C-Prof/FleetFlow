package tn.esprit.fleetflow.orderspackagesservice.service;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.fleetflow.orderspackagesservice.domain.OrderStatus;
import tn.esprit.fleetflow.orderspackagesservice.domain.Package;
import tn.esprit.fleetflow.orderspackagesservice.domain.PackageStatus;
import tn.esprit.fleetflow.orderspackagesservice.domain.ShipmentOrder;
import tn.esprit.fleetflow.orderspackagesservice.dto.OrderRequest;
import tn.esprit.fleetflow.orderspackagesservice.dto.OrderStatisticsResponse;
import tn.esprit.fleetflow.orderspackagesservice.dto.PackageRequest;
import tn.esprit.fleetflow.orderspackagesservice.repository.PackageRepository;
import tn.esprit.fleetflow.orderspackagesservice.repository.ShipmentOrderRepository;
import feign.FeignException;
import tn.esprit.fleetflow.orderspackagesservice.client.UserClient;
import tn.esprit.fleetflow.orderspackagesservice.dto.UserResponse;

@Service
@RequiredArgsConstructor
@Transactional
public class OrderService {

    private final ShipmentOrderRepository orderRepository;
    private final PackageRepository packageRepository;
    private final UserClient userClient;

    public ShipmentOrder createOrder(OrderRequest request) {

        if (request.getPackages() == null
                || request.getPackages().isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Une commande doit contenir au moins un colis"
            );
        }

        // Vérification du client via OpenFeign
        validateCustomer(request.getCustomerId());

        ShipmentOrder order = ShipmentOrder.builder()
                .customerId(request.getCustomerId())
                .orderDate(LocalDateTime.now())
                .origin(request.getOrigin())
                .destination(request.getDestination())
                .status(OrderStatus.PENDING)
                .build();

        for (PackageRequest pkgReq : request.getPackages()) {
            order.addPackage(buildPackageFromRequest(pkgReq));
        }

        return orderRepository.save(order);
    }

    @Transactional(readOnly = true)
    public List<ShipmentOrder> getAllOrders(UUID customerId) {
        if (customerId != null) {
            return orderRepository.findByCustomerId(customerId);
        }
        return orderRepository.findAll();
    }

    @Transactional(readOnly = true)
    public ShipmentOrder getOrderById(Long id) {
        return orderRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Commande introuvable : " + id));
    }

    public ShipmentOrder updateOrder(Long id, OrderRequest request) {
        ShipmentOrder order = getOrderById(id);

        if (order.getStatus() != OrderStatus.PENDING && order.getStatus() != OrderStatus.CONFIRMED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Impossible de modifier une commande au statut " + order.getStatus());
        }

        validateCustomer(request.getCustomerId());
        order.setCustomerId(request.getCustomerId());
        order.setOrigin(request.getOrigin());
        order.setDestination(request.getDestination());

        return orderRepository.save(order);
    }

    public ShipmentOrder cancelOrder(Long id) {
        ShipmentOrder order = getOrderById(id);

        if (order.getStatus() != OrderStatus.PENDING && order.getStatus() != OrderStatus.CONFIRMED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "L'annulation n'est autorisée que pour les commandes PENDING ou CONFIRMED"
            );
        }

        order.setStatus(OrderStatus.CANCELLED);
        return orderRepository.save(order);
    }

    public ShipmentOrder confirmOrder(Long id) {
        return transitionOrder(getOrderById(id), OrderStatus.CONFIRMED);
    }

    private ShipmentOrder transitionOrder(ShipmentOrder order, OrderStatus next) {
        if (!order.getStatus().canTransitionTo(next)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Impossible order status transition: " + order.getStatus() + " -> " + next);
        }
        order.setStatus(next);
        return orderRepository.save(order);
    }

    public void applyDeliveryStatus(Long orderId, String deliveryStatus) {
        if (orderId == null || deliveryStatus == null) return;
        OrderStatus target = switch (deliveryStatus) {
            case "IN_PROGRESS" -> OrderStatus.IN_TRANSIT;
            case "DELIVERED" -> OrderStatus.DELIVERED;
            default -> null;
        };
        if (target == null) return;
        orderRepository.findById(orderId).ifPresent(order -> {
            if (order.getStatus() == target) return;
            if (!order.getStatus().canTransitionTo(target)) {
                // A stale event cannot move a terminal order backwards or poison the queue.
                return;
            }
            order.setStatus(target);
            order.getPackages().forEach(pkg -> pkg.setStatus(target == OrderStatus.DELIVERED
                    ? PackageStatus.DELIVERED : PackageStatus.IN_TRANSIT));
            orderRepository.save(order);
        });
    }

    public Package addPackageToOrder(Long orderId, PackageRequest request) {
        ShipmentOrder order = getOrderById(orderId);

        if (order.getStatus() != OrderStatus.PENDING && order.getStatus() != OrderStatus.CONFIRMED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Impossible d'ajouter un colis à cette commande");
        }

        Package pkg = buildPackageFromRequest(request);
        order.addPackage(pkg);
        orderRepository.save(order);

        return packageRepository.findByBarcode(pkg.getBarcode()).orElse(pkg);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> trackOrder(Long id) {
        ShipmentOrder order = getOrderById(id);
        Map<String, Object> tracking = new LinkedHashMap<>();
        tracking.put("orderId", order.getId());
        tracking.put("orderStatus", order.getStatus());
        tracking.put("origin", order.getOrigin());
        tracking.put("destination", order.getDestination());
        tracking.put("totalWeight", order.getTotalWeight());
        tracking.put("packages", order.getPackages());
        return tracking;
    }

    @Transactional(readOnly = true)
    public Package getPackageByBarcode(String barcode) {
        return packageRepository.findByBarcode(barcode)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Colis introuvable pour le code-barres : " + barcode));
    }

    @Transactional(readOnly = true)
    public OrderStatisticsResponse getStatistics() {
        Map<String, Long> byStatus = new LinkedHashMap<>();

        for (OrderStatus status : OrderStatus.values()) {
            byStatus.put(status.name(), orderRepository.countByStatus(status));
        }

        LocalDateTime thirtyDaysAgo = LocalDateTime.now().minusDays(30);
        long last30Days = orderRepository.countByOrderDateBetween(thirtyDaysAgo, LocalDateTime.now());

        return OrderStatisticsResponse.builder()
                .totalOrders(orderRepository.count())
                .ordersByStatus(byStatus)
                .ordersLast30Days(last30Days)
                .build();
    }

    private Package buildPackageFromRequest(PackageRequest request) {
        String barcode;
        do {
            barcode = "PKG-" + UUID.randomUUID().toString().toUpperCase(java.util.Locale.ROOT);
        } while (packageRepository.existsByBarcode(barcode));

        return Package.builder()
                .barcode(barcode)
                .weight(request.getWeight())
                .length(request.getLength())
                .width(request.getWidth())
                .height(request.getHeight())
                .status(PackageStatus.REGISTERED)
                .build();
    }

    private void validateCustomer(UUID customerId) {

        UserResponse user;

        try {
            user = userClient.getUserById(customerId);

        } catch (FeignException.NotFound e) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Client introuvable : " + customerId
            );

        } catch (FeignException e) {

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Impossible de vérifier le client auprès du service Users"
            );
        }

        if (user == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Client introuvable"
            );
        }

        if (!"CUSTOMER".equals(user.getRole())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Seuls les clients peuvent créer des commandes"
            );
        }

        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Le compte client est désactivé"
            );
        }
    }
}
