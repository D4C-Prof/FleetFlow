package lockin.fleetflow.drivers.dto;

import java.util.List;

/** Combined view of a driver user account and their vehicle assignments. */
public record DriverProfileDTO(
        UserDTO user,
        List<AssignmentDTO> assignments
) {}

