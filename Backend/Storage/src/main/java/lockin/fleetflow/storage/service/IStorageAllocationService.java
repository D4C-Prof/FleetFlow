package lockin.fleetflow.storage.service;

import lockin.fleetflow.storage.dto.AllocatePackageRequest;
import lockin.fleetflow.storage.dto.StorageAllocationDTO;

import java.util.List;

public interface IStorageAllocationService {
    StorageAllocationDTO allocatePackage(AllocatePackageRequest request);
    StorageAllocationDTO releasePackage(Long allocationId, Long performedBy);
    StorageAllocationDTO releaseByPackageId(Long idPackage, Long performedBy);
    StorageAllocationDTO findById(Long id);
    List<StorageAllocationDTO> findAll();
    List<StorageAllocationDTO> findActiveAllocations();
    List<StorageAllocationDTO> findByBayId(Long bayId);
    List<StorageAllocationDTO> findByWarehouseId(Long warehouseId);
    List<StorageAllocationDTO> findByPackageId(Long idPackage);
}
