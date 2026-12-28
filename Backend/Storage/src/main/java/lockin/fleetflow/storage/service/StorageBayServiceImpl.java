package lockin.fleetflow.storage.service;

import lockin.fleetflow.storage.domain.AuditAction;
import lockin.fleetflow.storage.domain.BayStatus;
import lockin.fleetflow.storage.domain.StorageBay;
import lockin.fleetflow.storage.domain.Warehouse;
import lockin.fleetflow.storage.dto.IMapper;
import lockin.fleetflow.storage.dto.StorageBayDTO;
import lockin.fleetflow.storage.exception.BusinessRuleException;
import lockin.fleetflow.storage.exception.ResourceNotFoundException;
import lockin.fleetflow.storage.repository.IStorageAllocationRepository;
import lockin.fleetflow.storage.repository.IStorageBayRepository;
import lockin.fleetflow.storage.repository.IWarehouseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
public class StorageBayServiceImpl implements IStorageBayService {

    private final IStorageBayRepository bayRepo;
    private final IWarehouseRepository warehouseRepo;
    private final IStorageAllocationRepository allocationRepo;
    private final IAuditLogService auditService;
    private final IMapper map;

    @Override
    @Transactional
    public StorageBayDTO create(StorageBayDTO dto) {
        Warehouse warehouse = warehouseRepo.findById(dto.getWarehouseId())
                .orElseThrow(() -> new ResourceNotFoundException("Warehouse", dto.getWarehouseId()));

        if (bayRepo.existsByWarehouseIdAndBayCodeIgnoreCase(warehouse.getId(), dto.getBayCode())) {
            throw new BusinessRuleException(
                    "Bay code '" + dto.getBayCode() + "' already exists in warehouse " + warehouse.getId());
        }

        validateWarehouseCapacityForBay(warehouse, dto.getCapacity(), null);

        StorageBay bay = map.toEntity(dto);
        bay.setId(null);
        bay.setWarehouse(warehouse);
        bay.setOccupiedCapacity(BigDecimal.ZERO);
        bay.setStatus(dto.getStatus() == BayStatus.Unavailable ? BayStatus.Unavailable : BayStatus.Available);

        StorageBay saved = bayRepo.save(bay);
        warehouse.getStorageBays().add(saved);
        warehouse.refreshStatus();
        warehouseRepo.save(warehouse);

        auditService.record(
                AuditAction.BAY_CREATED,
                "StorageBay",
                saved.getId(),
                warehouse.getId(),
                null,
                saved.getStatus().name(),
                dto.getPerformedBy(),
                "Created storage bay '" + saved.getBayCode() + "' (capacity=" + saved.getCapacity() + ")");
        return map.toDTO(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public StorageBayDTO findById(Long id) {
        StorageBay bay = bayRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Storage Bay", id));
        return map.toDTO(bay);
    }

    @Override
    @Transactional(readOnly = true)
    public List<StorageBayDTO> findAll() {
        return map.baysToDTOList(bayRepo.findAll());
    }

    @Override
    @Transactional(readOnly = true)
    public List<StorageBayDTO> findByWarehouseId(Long warehouseId) {
        if (!warehouseRepo.existsById(warehouseId)) {
            throw new ResourceNotFoundException("Warehouse", warehouseId);
        }
        return map.baysToDTOList(bayRepo.findByWarehouseId(warehouseId));
    }

    @Override
    @Transactional(readOnly = true)
    public List<StorageBayDTO> findAvailableBays(Long warehouseId) {
        if (!warehouseRepo.existsById(warehouseId)) {
            throw new ResourceNotFoundException("Warehouse", warehouseId);
        }
        List<StorageBay> available = bayRepo.findByWarehouseId(warehouseId).stream()
                .filter(StorageBay::checkAvailability)
                .toList();
        return map.baysToDTOList(available);
    }

    @Override
    @Transactional
    public StorageBayDTO update(Long id, StorageBayDTO dto) {
        StorageBay existing = bayRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Storage Bay", id));
        Warehouse targetWarehouse = warehouseRepo.findById(dto.getWarehouseId())
                .orElseThrow(() -> new ResourceNotFoundException("Warehouse", dto.getWarehouseId()));

        boolean warehouseChanged = !existing.getWarehouse().getId().equals(targetWarehouse.getId());
        boolean codeChanged = !existing.getBayCode().equalsIgnoreCase(dto.getBayCode());
        if ((warehouseChanged || codeChanged)
                && bayRepo.existsByWarehouseIdAndBayCodeIgnoreCase(targetWarehouse.getId(), dto.getBayCode())) {
            throw new BusinessRuleException(
                    "Bay code '" + dto.getBayCode() + "' already exists in warehouse " + targetWarehouse.getId());
        }

        if (dto.getCapacity().compareTo(existing.getOccupiedCapacity()) < 0) {
            throw new BusinessRuleException(
                    "New bay capacity (" + dto.getCapacity()
                            + ") cannot be less than occupied capacity (" + existing.getOccupiedCapacity() + ")");
        }

        validateWarehouseCapacityForBay(targetWarehouse, dto.getCapacity(), existing.getId());

        String previousState = existing.getStatus().name();
        Warehouse previousWarehouse = existing.getWarehouse();

        existing.setBayCode(dto.getBayCode());
        existing.setCapacity(dto.getCapacity());
        existing.setWarehouse(targetWarehouse);
        if (dto.getStatus() == BayStatus.Unavailable) {
            existing.setStatus(BayStatus.Unavailable);
        } else {
            existing.setStatus(resolveStatusFromOccupancy(existing.getOccupiedCapacity(), dto.getCapacity()));
        }

        StorageBay saved = bayRepo.save(existing);
        targetWarehouse.refreshStatus();
        warehouseRepo.save(targetWarehouse);
        if (warehouseChanged) {
            previousWarehouse.getStorageBays().remove(existing);
            previousWarehouse.refreshStatus();
            warehouseRepo.save(previousWarehouse);
        }

        auditService.record(
                AuditAction.BAY_UPDATED,
                "StorageBay",
                saved.getId(),
                targetWarehouse.getId(),
                previousState,
                saved.getStatus().name(),
                dto.getPerformedBy(),
                "Updated storage bay '" + saved.getBayCode() + "' (capacity=" + saved.getCapacity() + ")");
        return map.toDTO(saved);
    }

    @Override
    @Transactional
    public StorageBayDTO updateStatus(Long id, BayStatus status, Long performedBy) {
        StorageBay existing = bayRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Storage Bay", id));
        String previousState = existing.getStatus().name();

        if (status == BayStatus.Unavailable) {
            existing.setStatus(BayStatus.Unavailable);
        } else {
            existing.setStatus(resolveStatusFromOccupancy(existing.getOccupiedCapacity(), existing.getCapacity()));
        }

        StorageBay saved = bayRepo.save(existing);
        Warehouse warehouse = saved.getWarehouse();
        warehouse.refreshStatus();
        warehouseRepo.save(warehouse);

        auditService.record(
                AuditAction.BAY_UPDATED,
                "StorageBay",
                saved.getId(),
                warehouse.getId(),
                previousState,
                saved.getStatus().name(),
                performedBy,
                "Changed bay '" + saved.getBayCode() + "' status from " + previousState + " to " + saved.getStatus());
        return map.toDTO(saved);
    }

    @Override
    @Transactional
    public void deleteById(Long id) {
        StorageBay existing = bayRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Storage Bay", id));
        if (!allocationRepo.findByStorageBayIdAndReleasedAtIsNull(id).isEmpty()) {
            throw new BusinessRuleException(
                    "Cannot delete storage bay " + id + " while packages are currently allocated to it");
        }
        Warehouse warehouse = existing.getWarehouse();
        String previousState = existing.getStatus().name();
        warehouse.getStorageBays().remove(existing);
        bayRepo.delete(existing);
        warehouse.refreshStatus();
        warehouseRepo.save(warehouse);

        auditService.record(
                AuditAction.BAY_DELETED,
                "StorageBay",
                id,
                warehouse.getId(),
                previousState,
                null,
                0L,
                "Deleted storage bay '" + existing.getBayCode() + "'");
    }

    private void validateWarehouseCapacityForBay(Warehouse warehouse, BigDecimal bayCapacity, Long excludeBayId) {
        BigDecimal otherBaysCapacity = bayRepo.findByWarehouseId(warehouse.getId()).stream()
                .filter(b -> excludeBayId == null || !b.getId().equals(excludeBayId))
                .map(StorageBay::getCapacity)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        if (otherBaysCapacity.add(bayCapacity).compareTo(warehouse.getCapacity()) > 0) {
            throw new BusinessRuleException(
                    "Total bay capacities (" + otherBaysCapacity.add(bayCapacity)
                            + ") exceed warehouse capacity (" + warehouse.getCapacity() + ")");
        }
    }

    private BayStatus resolveStatusFromOccupancy(BigDecimal occupied, BigDecimal capacity) {
        if (occupied == null || occupied.compareTo(BigDecimal.ZERO) == 0) {
            return BayStatus.Available;
        }
        if (occupied.compareTo(capacity) >= 0) {
            return BayStatus.Full;
        }
        return BayStatus.Occupied;
    }
}
