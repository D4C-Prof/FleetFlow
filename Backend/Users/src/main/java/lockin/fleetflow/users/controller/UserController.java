package lockin.fleetflow.users.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lockin.fleetflow.users.domain.Role;
import lockin.fleetflow.users.dto.UserDTO;
import lockin.fleetflow.users.dto.UserRequest;
import lockin.fleetflow.users.service.IUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@Tag(name = "Users", description = "Users and roles management")
@RestController
@RequiredArgsConstructor
@RequestMapping("/users")
public class UserController {

    private final IUserService userService;

    @Operation(summary = "Create a user")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserDTO create(@Valid @RequestBody UserRequest request) {
        return userService.create(request);
    }

    @Operation(summary = "List users, optionally filtered by role")
    @GetMapping
    public List<UserDTO> findAll(@RequestParam(required = false) Role role) {
        return userService.findAll(role);
    }

    @Operation(summary = "Get a user by id")
    @GetMapping("/{id}")
    public UserDTO findById(@PathVariable UUID id) {
        return userService.findById(id);
    }

    @Operation(summary = "Update a user, including the role")
    @PutMapping("/{id}")
    public UserDTO update(@PathVariable UUID id, @Valid @RequestBody UserRequest request) {
        return userService.update(id, request);
    }

    @Operation(summary = "Activate a user")
    @PatchMapping("/{id}/activate")
    public UserDTO activate(@PathVariable UUID id) {
        return userService.setActive(id, true);
    }

    @Operation(summary = "Deactivate a user")
    @PatchMapping("/{id}/deactivate")
    public UserDTO deactivate(@PathVariable UUID id) {
        return userService.setActive(id, false);
    }

    @Operation(summary = "Delete a user")
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        userService.delete(id);
    }
}
