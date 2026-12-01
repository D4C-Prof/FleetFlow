package lockin.fleetflow.storage.service;

import lockin.fleetflow.storage.domain.*;
import lockin.fleetflow.storage.dto.AllocatePackageRequest;
import lockin.fleetflow.storage.dto.IMapper;
import lockin.fleetflow.storage.dto.StorageAllocationDTO;
import lockin.fleetflow.storage.exception.BusinessRuleException;
import lockin.fleetflow.storage.exception.ResourceNotFoundException;
import lockin.fleetflow.storage.repository.IStorageAllocationRepository;
import lockin.fleetflow.storage.repository.IStorageBayRepository;
import lockin.fleetflow.storage.repository.IWarehouseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class StorageAllocationServiceImpl implements IStorageAllocationService {

    private final IStorageAllocationRepository allocationRepo;
    private final IStorageBayRepository bayRepo;
    private final IWarehouseRepository warehouseRepo;
    private final IAuditLogService auditService;
    private final IMapper map;

    @Override
    @Transactional
    public StorageAllocationDTO allocatePackage(AllocatePackageRequest request) {
        StorageBay bay = bayRepo.findById(request.getStorageBayId())
                .orElseThrow(() -> new ResourceNotFoundException("Storage Bay", request.getStorageBayId()));

        Warehouse warehouse = bay.getWarehouse();
        if (warehouse.getStatus() == WarehouseStatus.Inactive) {
            throw new BusinessRuleException(
                    "Cannot allocate package to inactive warehouse " + warehouse.getId());
        }

        if (allocationRepo.findFirstByIdPackageAndReleasedAtIsNull(request.getIdPackage()).isPresent()) {
            throw new BusinessRuleException(
                    "Package " + request.getIdPackage() + " is already allocated in a storage bay");
        }

        String previousBayStatus = bay.getStatus().name();
        if (!bay.allocate(request.getOccupiedVolume())) {
            throw new BusinessRuleException(
                    "Storage bay '" + bay.getBayCode() + "' cannot accommodate volume "
                            + request.getOccupiedVolume() + " (status=" + bay.getStatus()
                            + ", available=" + bay.getAvailableCapacity() + ")");
        }

        StorageAllocation allocation = new StorageAllocation();
        allocation.setIdPackage(request.getIdPackage());
        allocation.setPackageBarcode(request.getPackageBarcode());
        allocation.setAllocatedAt(LocalDateTime.now());
        allocation.setReleasedAt(null);
        allocation.setOccupiedVolume(request.getOccupiedVolume());
        allocation.setStorageBay(bay);

        bayRepo.save(bay);
        StorageAllocation saved = allocationRepo.save(allocation);
        warehouse.refreshStatus();
        warehouseRepo.save(warehouse);

        auditService.record(
                AuditAction.PACKAGE_ALLOCATED,
                "StorageAllocation",
                saved.getId(),
                warehouse.getId(),
                previousBayStatus,
                bay.getStatus().name(),
                request.getPerformedBy(),
                "Allocated package " + request.getIdPackage() + " (volume=" + request.getOccupiedVolume()
                        + ") to bay '" + bay.getBayCode() + "'");
        return map.toDTO(saved);
    }

    @Override
    @Transactional
    public StorageAllocationDTO releasePackage(Long allocationId, Long performedBy) {
        StorageAllocation allocation = allocationRepo.findById(allocationId)
                .orElseThrow(() -> new ResourceNotFoundException("Storage Allocation", allocationId));
        return releaseAllocation(allocation, performedBy);
    }

    @Override
    @Transactional
    public StorageAllocationDTO releaseByPackageId(Long idPackage, Long performedBy) {
        StorageAllocation allocation = allocationRepo.findFirstByIdPackageAndReleasedAtIsNull(idPackage)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No active storage allocation found for package ID " + idPackage));
        return releaseAllocation(allocation, performedBy);
    }

    @Override
    @Transactional(readOnly = true)
    public StorageAllocationDTO findById(Long id) {
        StorageAllocation allocation = allocationRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Storage Allocation", id));
        return map.toDTO(allocation);
    }

    @Override
    @Transactional(readOnly = true)
    public List<StorageAllocationDTO> findAll() {
        return map.allocationsToDTOList(allocationRepo.findAll());
    }

    @Override
    @Transactional(readOnly = true)
    public List<StorageAllocationDTO> findActiveAllocations() {
        return map.allocationsToDTOList(allocationRepo.findByReleasedAtIsNull());
    }

    @Override
    @Transactional(readOnly = true)
    public List<StorageAllocationDTO> findByBayId(Long bayId) {
        if (!bayRepo.existsById(bayId)) {
            throw new ResourceNotFoundException("Storage Bay", bayId);
        }
        return map.allocationsToDTOList(allocationRepo.findByStorageBayId(bayId));
    }

    @Override
    @Transactional(readOnly = true)
    public List<StorageAllocationDTO> findByWarehouseId(Long warehouseId) {
        if (!warehouseRepo.existsById(warehouseId)) {
            throw new ResourceNotFoundException("Warehouse", warehouseId);
        }
        return map.allocationsToDTOList(allocationRepo.findByStorageBayWarehouseId(warehouseId));
    }

    @Override
    @Transactional(readOnly = true)
    public List<StorageAllocationDTO> findByPackageId(Long idPackage) {
        return map.allocationsToDTOList(allocationRepo.findByIdPackage(idPackage));
    }

    private StorageAllocationDTO releaseAllocation(StorageAllocation allocation, Long performedBy) {
        if (allocation.getReleasedAt() != null) {
            throw new BusinessRuleException(
                    "Storage allocation " + allocation.getId() + " has already been released");
        }

        StorageBay bay = allocation.getStorageBay();
        String previousBayStatus = bay.getStatus().name();

        allocation.setReleasedAt(LocalDateTime.now());
        bay.release(allocation.getOccupiedVolume());

        bayRepo.save(bay);
        StorageAllocation saved = allocationRepo.save(allocation);

        Warehouse warehouse = bay.getWarehouse();
        warehouse.refreshStatus();
        warehouseRepo.save(warehouse);

        auditService.record(
                AuditAction.PACKAGE_RELEASED,
                "StorageAllocation",
                saved.getId(),
                warehouse.getId(),
                previousBayStatus,
                bay.getStatus().name(),
                performedBy,
                "Released package " + saved.getIdPackage() + " (volume=" + saved.getOccupiedVolume()
                        + ") from bay '" + bay.getBayCode() + "'");
        return map.toDTO(saved);
    }
}
