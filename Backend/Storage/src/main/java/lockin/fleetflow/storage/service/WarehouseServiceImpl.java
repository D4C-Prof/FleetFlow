package lockin.fleetflow.storage.service;

import lockin.fleetflow.storage.domain.*;
import lockin.fleetflow.storage.dto.CapacityCheckDTO;
import lockin.fleetflow.storage.dto.IMapper;
import lockin.fleetflow.storage.dto.WarehouseDTO;
import lockin.fleetflow.storage.exception.BusinessRuleException;
import lockin.fleetflow.storage.exception.ResourceNotFoundException;
import lockin.fleetflow.storage.repository.IStorageAllocationRepository;
import lockin.fleetflow.storage.repository.IWarehouseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
@RequiredArgsConstructor
public class WarehouseServiceImpl implements IWarehouseService {

    private final IWarehouseRepository warehouseRepo;
    private final IStorageAllocationRepository allocationRepo;
    private final IAuditLogService auditService;
    private final IMapper map;

    @Override
    @Transactional
    public WarehouseDTO createWarehouse(WarehouseDTO dto) {
        if (warehouseRepo.existsByNameIgnoreCaseAndCityIgnoreCase(dto.getName(), dto.getCity())) {
            throw new BusinessRuleException(
                    "Warehouse '" + dto.getName() + "' already exists in city '" + dto.getCity() + "'");
        }
        Warehouse warehouse = map.toEntity(dto);
        warehouse.setId(null);
        warehouse.setStatus(dto.getStatus() != null ? dto.getStatus() : WarehouseStatus.Active);
        Warehouse saved = warehouseRepo.save(warehouse);

        auditService.record(
                AuditAction.WAREHOUSE_CREATED,
                "Warehouse",
                saved.getId(),
                saved.getId(),
                null,
                saved.getStatus().name(),
                dto.getPerformedBy(),
                "Created warehouse '" + saved.getName() + "' in " + saved.getCity()
                        + " with capacity " + saved.getCapacity());
        return map.toDTO(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public WarehouseDTO findById(Long id) {
        Warehouse warehouse = warehouseRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Warehouse", id));
        return map.toDTO(warehouse);
    }

    @Override
    @Transactional(readOnly = true)
    public List<WarehouseDTO> findAll() {
        return map.warehousesToDTOList(warehouseRepo.findAll());
    }

    @Override
    @Transactional(readOnly = true)
    public List<WarehouseDTO> findByCity(String city) {
        return map.warehousesToDTOList(warehouseRepo.findByCityIgnoreCase(city));
    }

    @Override
    @Transactional(readOnly = true)
    public List<WarehouseDTO> findByStatus(WarehouseStatus status) {
        return map.warehousesToDTOList(warehouseRepo.findByStatus(status));
    }

    @Override
    @Transactional
    public WarehouseDTO updateWarehouse(Long id, WarehouseDTO dto) {
        Warehouse existing = warehouseRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Warehouse", id));

        BigDecimal currentOccupied = existing.getOccupiedCapacity();
        if (dto.getCapacity().compareTo(currentOccupied) < 0) {
            throw new BusinessRuleException(
                    "New warehouse capacity (" + dto.getCapacity()
                            + ") cannot be less than occupied capacity (" + currentOccupied + ")");
        }

        String previousState = existing.getStatus().name();
        existing.setName(dto.getName());
        existing.setAddress(dto.getAddress());
        existing.setCity(dto.getCity());
        existing.setCapacity(dto.getCapacity());
        if (dto.getStatus() != null) {
            existing.setStatus(dto.getStatus());
        }
        existing.refreshStatus();

        Warehouse saved = warehouseRepo.save(existing);

        auditService.record(
                AuditAction.WAREHOUSE_UPDATED,
                "Warehouse",
                saved.getId(),
                saved.getId(),
                previousState,
                saved.getStatus().name(),
                dto.getPerformedBy(),
                "Updated warehouse '" + saved.getName() + "' (capacity=" + saved.getCapacity() + ")");
        return map.toDTO(saved);
    }

    @Override
    @Transactional
    public void deleteById(Long id) {
        Warehouse existing = warehouseRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Warehouse", id));
        if (!allocationRepo.findByStorageBayWarehouseIdAndReleasedAtIsNull(id).isEmpty()) {
            throw new BusinessRuleException(
                    "Cannot delete warehouse " + id + " while packages are still allocated inside its bays");
        }
        String previousState = existing.getStatus().name();
        warehouseRepo.delete(existing);
        auditService.record(
                AuditAction.WAREHOUSE_DELETED,
                "Warehouse",
                id,
                id,
                previousState,
                null,
                0L,
                "Deleted warehouse '" + existing.getName() + "'");
    }

    @Override
    @Transactional(readOnly = true)
    public CapacityCheckDTO checkCapacity(Long warehouseId) {
        Warehouse warehouse = warehouseRepo.findById(warehouseId)
                .orElseThrow(() -> new ResourceNotFoundException("Warehouse", warehouseId));
        return buildCapacityCheck(warehouse);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CapacityCheckDTO> checkAllCapacities() {
        return warehouseRepo.findAll().stream()
                .map(this::buildCapacityCheck)
                .toList();
    }

    private CapacityCheckDTO buildCapacityCheck(Warehouse warehouse) {
        List<StorageBay> bays = warehouse.getStorageBays();
        BigDecimal allocatedBayCapacity = bays.stream()
                .map(bay -> bay.getCapacity() != null ? bay.getCapacity() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal occupied = warehouse.getOccupiedCapacity();
        BigDecimal available = warehouse.getAvailableCapacity();
        BigDecimal total = warehouse.getCapacity() != null ? warehouse.getCapacity() : BigDecimal.ZERO;

        BigDecimal occupancyRate = total.compareTo(BigDecimal.ZERO) > 0
                ? occupied.multiply(BigDecimal.valueOf(100)).divide(total, 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        int availableBays = (int) bays.stream().filter(b -> b.getStatus() == BayStatus.Available).count();
        int occupiedBays = (int) bays.stream().filter(b -> b.getStatus() == BayStatus.Occupied).count();
        int fullBays = (int) bays.stream().filter(b -> b.getStatus() == BayStatus.Full).count();
        int unavailableBays = (int) bays.stream().filter(b -> b.getStatus() == BayStatus.Unavailable).count();

        return new CapacityCheckDTO(
                warehouse.getId(),
                warehouse.getName(),
                warehouse.getStatus(),
                total,
                allocatedBayCapacity,
                occupied,
                available,
                occupancyRate,
                bays.size(),
                availableBays,
                occupiedBays,
                fullBays,
                unavailableBays);
    }
}
