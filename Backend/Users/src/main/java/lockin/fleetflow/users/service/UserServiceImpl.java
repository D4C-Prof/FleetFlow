package lockin.fleetflow.users.service;

import lockin.fleetflow.users.domain.Role;
import lockin.fleetflow.users.domain.User;
import lockin.fleetflow.users.dto.UserDTO;
import lockin.fleetflow.users.dto.UserRequest;
import lockin.fleetflow.users.exception.DuplicateEmailException;
import lockin.fleetflow.users.exception.ResourceNotFoundException;
import lockin.fleetflow.users.repository.IUserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class UserServiceImpl implements IUserService {

    private final IUserRepository userRepository;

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
        return UserDTO.from(userRepository.save(user));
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
        user.setActive(active);
        return UserDTO.from(user);
    }

    @Override
    public void delete(UUID id) {
        userRepository.delete(getUser(id));
    }

    private User getUser(UUID id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable : " + id));
    }
}
