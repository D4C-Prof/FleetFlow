package lockin.fleetflow.storage.repository;

import lockin.fleetflow.storage.domain.StorageAllocation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface IStorageAllocationRepository extends JpaRepository<StorageAllocation, Long> {
    List<StorageAllocation> findByStorageBayId(Long storageBayId);
    List<StorageAllocation> findByStorageBayIdAndReleasedAtIsNull(Long storageBayId);
    List<StorageAllocation> findByStorageBayWarehouseId(Long warehouseId);
    List<StorageAllocation> findByStorageBayWarehouseIdAndReleasedAtIsNull(Long warehouseId);
    List<StorageAllocation> findByIdPackage(Long idPackage);
    List<StorageAllocation> findByReleasedAtIsNull();
    Optional<StorageAllocation> findFirstByIdPackageAndReleasedAtIsNull(Long idPackage);
}
