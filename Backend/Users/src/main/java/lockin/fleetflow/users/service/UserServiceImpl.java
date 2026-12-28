package lockin.fleetflow.users.service;

import feign.FeignException;
import lockin.fleetflow.users.client.DeliveryClient;
import lockin.fleetflow.users.client.DeliverySummary;
import lockin.fleetflow.users.exception.ActiveDeliveriesException;
import lockin.fleetflow.users.exception.RemoteServiceException;
import lockin.fleetflow.users.domain.Role;
import lockin.fleetflow.users.domain.User;
import lockin.fleetflow.users.dto.UserDTO;
import lockin.fleetflow.users.dto.UserRequest;
import lockin.fleetflow.users.exception.DuplicateEmailException;
import lockin.fleetflow.users.exception.ResourceNotFoundException;
import lockin.fleetflow.users.repository.IUserRepository;
import lockin.fleetflow.users.messaging.UserCreatedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class UserServiceImpl implements IUserService {

    private final IUserRepository userRepository;
    private final DeliveryClient deliveryClient;
    private final ApplicationEventPublisher eventPublisher;

    @Override
    public UserDTO create(UserRequest request) {
        if (userRepository.existsByEmailIgnoreCase(request.email())) {
            throw new DuplicateEmailException(request.email());
        }
        User user = User.builder()
                .firstName(request.firstName())
                .lastName(request.lastName())
                .email(request.email())
                .phone(request.phone())
                .role(request.role())
                .build();
        User saved = userRepository.save(user);
        eventPublisher.publishEvent(new UserCreatedEvent(
                saved.getId(), saved.getFirstName(), saved.getEmail(), saved.getRole()));
        return UserDTO.from(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserDTO> findAll(Role role) {
        List<User> users = (role == null) ? userRepository.findAll() : userRepository.findByRole(role);
        return users.stream().map(UserDTO::from).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public UserDTO findById(UUID id) {
        return UserDTO.from(getUser(id));
    }

    @Override
    public UserDTO update(UUID id, UserRequest request) {
        User user = getUser(id);
        if (userRepository.existsByEmailIgnoreCaseAndIdNot(request.email(), id)) {
            throw new DuplicateEmailException(request.email());
        }
        // Un chauffeur ne peut pas changer de rôle s'il a encore des livraisons
        if (request.role() != Role.DRIVER) {
            checkNoUnfinishedDeliveries(user);
        }
        user.setFirstName(request.firstName());
        user.setLastName(request.lastName());
        user.setEmail(request.email());
        user.setPhone(request.phone());
        user.setRole(request.role());
        return UserDTO.from(user);
    }

    @Override
    public UserDTO setActive(UUID id, boolean active) {
        User user = getUser(id);
        if (!active) {
            checkNoUnfinishedDeliveries(user);
        }
        user.setActive(active);
        return UserDTO.from(user);
    }

    @Override
    public void delete(UUID id) {
        User user = getUser(id);
        checkNoUnfinishedDeliveries(user);
        userRepository.delete(user);
    }

    // Appelé par le consommateur RabbitMQ : une tournée du chauffeur est terminée
    @Override
    public void registerCompletedRoute(UUID driverId) {
        userRepository.findById(driverId).ifPresentOrElse(
                user -> user.setCompletedRoutes(user.getCompletedRoutes() + 1),
                () -> log.warn("Tournée terminée ignorée : chauffeur {} introuvable", driverId));
    }

    // Appel synchrone vers Deliveries : seuls les chauffeurs sont concernés
    private void checkNoUnfinishedDeliveries(User user) {
        if (user.getRole() != Role.DRIVER) {
            return;
        }
        List<DeliverySummary> deliveries;
        try {
            deliveries = deliveryClient.findByDriver(user.getId());
        } catch (FeignException ex) {
            // Sans réponse de Deliveries, on refuse l'opération par prudence
            throw new RemoteServiceException(
                    "Impossible de vérifier les livraisons : le service Deliveries ne répond pas correctement", ex);
        }
        if (deliveries.stream().anyMatch(DeliverySummary::isUnfinished)) {
            throw new ActiveDeliveriesException();
        }
    }

    private User getUser(UUID id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable : " + id));
    }
}
