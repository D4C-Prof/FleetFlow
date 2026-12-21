package lockin.fleetflow.users.service;

import lockin.fleetflow.users.domain.Role;
import lockin.fleetflow.users.dto.UserDTO;
import lockin.fleetflow.users.dto.UserRequest;

import java.util.List;
import java.util.UUID;

public interface IUserService {

    UserDTO create(UserRequest request);

    List<UserDTO> findAll(Role role);

    UserDTO findById(UUID id);

    UserDTO update(UUID id, UserRequest request);

    UserDTO setActive(UUID id, boolean active);

    void delete(UUID id);

    void registerCompletedRoute(UUID driverId);
}
