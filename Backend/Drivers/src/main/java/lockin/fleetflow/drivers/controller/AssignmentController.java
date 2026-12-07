package lockin.fleetflow.drivers.controller;


import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lockin.fleetflow.drivers.domain.AssignmentStatus;
import lockin.fleetflow.drivers.dto.AssignmentDTO;
import lockin.fleetflow.drivers.dto.IMapper;
import lockin.fleetflow.drivers.service.IAssignmentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@Tag(name = "Drivers Assignment", description = "Record of driver-to-vehicle assignments and lifecycle transitions")
@RestController
@RequiredArgsConstructor
@RequestMapping("/Assignments")
public class AssignmentController
{
    private final IAssignmentService assSer;
    private final IMapper map;

    @Operation(summary = "List all Assignment records")
    @GetMapping
    public List<AssignmentDTO> findAll(){return assSer.findAll();}

    @Operation(summary = "List assignments for a specific driver")
    @GetMapping("/driver/{driverId}")
    public List<AssignmentDTO> findByDriver(@PathVariable UUID driverId) {
        return assSer.findByDriverId(driverId);
    }

    @Operation(summary = "List assignments for a specific vehicle")
    @GetMapping("/vehicle/{vehicleId}")
    public List<AssignmentDTO> findByVehicle(@PathVariable String vehicleId) {
        return assSer.findByVehicleId(vehicleId);
    }

    @Operation(summary = "List assignments by status")
    @GetMapping("/status/{status}")
    public List<AssignmentDTO> findByStatus(@PathVariable AssignmentStatus status) {
        return assSer.findByStatus(status);
    }

    @Operation(summary = "Add a Assignment")
    @PostMapping("/add")
    @ResponseStatus(HttpStatus.CREATED)
    public AssignmentDTO addAssignment(@Valid @RequestBody AssignmentDTO adto) {return assSer.create(adto);}

    @Operation(summary = "Add an Assignment with an available Driver and Vehicle")
    @PostMapping("/add/driver")
    @ResponseStatus(HttpStatus.CREATED)
    public AssignmentDTO addWithDriver(@RequestBody AssignmentDTO adto){
        return assSer.createForDriver(adto);
    }

    @Operation(summary = "Assign a validated driver to an available, maintenance-free vehicle")
    @PostMapping("/assign/{driverId}/{vehicleId}")
    @ResponseStatus(HttpStatus.CREATED)
    public AssignmentDTO assignDriverToVehicle(
            @PathVariable UUID driverId,
            @PathVariable String vehicleId,
            @RequestBody(required = false) AssignmentDTO details) {
        return assSer.assignDriverToVehicle(driverId, vehicleId, details);
    }

    @Operation(summary = "Complete an assignment and release the vehicle")
    @PatchMapping("/{id}/complete")
    public AssignmentDTO completeAssignment(
            @PathVariable long id,
            @RequestParam(required = false) Long changedBy,
            @RequestParam(required = false) String reason) {
        return assSer.completeAssignment(id, changedBy, reason);
    }

    @Operation(summary = "Cancel an assignment and release the vehicle")
    @PatchMapping("/{id}/cancel")
    public AssignmentDTO cancelAssignment(
            @PathVariable long id,
            @RequestParam(required = false) Long changedBy,
            @RequestParam(required = false) String reason) {
        return assSer.cancelAssignment(id, changedBy, reason);
    }

    @Operation(summary = "Call for a certain Assignment")
    @GetMapping("/{id}")
    @ApiResponse(responseCode = "200", description = "Assignment found")
    @ApiResponse(responseCode = "404", description= "Assignment not in database")
    public AssignmentDTO getAssignment(@PathVariable long id){return assSer.findById(id);}

    @Operation(summary = "Update a Assignment")
    @PutMapping("/update/{id}")
    public AssignmentDTO updateAssignment(@PathVariable long id, @Valid @RequestBody AssignmentDTO dh){return assSer.update(id, map.toEntity(dh));}

    @Operation(summary = "Delete a Assignment")
    @DeleteMapping("/delete/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAssignment(@PathVariable long id){assSer.deleteById(id);}
}
