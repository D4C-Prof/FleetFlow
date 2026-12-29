package lockin.fleetflow.storage.service;

import feign.FeignException;
import feign.Request;
import feign.RequestTemplate;
import lockin.fleetflow.storage.client.PackageClient;
import lockin.fleetflow.storage.domain.*;
import lockin.fleetflow.storage.dto.AllocatePackageRequest;
import lockin.fleetflow.storage.dto.IMapper;
import lockin.fleetflow.storage.dto.PackageResponse;
import lockin.fleetflow.storage.dto.StorageAllocationDTO;
import lockin.fleetflow.storage.exception.BusinessRuleException;
import lockin.fleetflow.storage.messaging.PackageAllocatedEvent;
import lockin.fleetflow.storage.repository.IStorageAllocationRepository;
import lockin.fleetflow.storage.repository.IStorageBayRepository;
import lockin.fleetflow.storage.repository.IWarehouseRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mapstruct.factory.Mappers;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class StorageAllocationServiceTest {

    @Mock
    private IStorageAllocationRepository allocationRepo;
    @Mock
    private IStorageBayRepository bayRepo;
    @Mock
    private IWarehouseRepository warehouseRepo;
    @Mock
    private IAuditLogService auditService;
    @Mock
    private PackageClient packageClient;
    @Mock
    private ApplicationEventPublisher eventPublisher;

    private final IMapper mapper = Mappers.getMapper(IMapper.class);
    private StorageAllocationServiceImpl service;

    private Warehouse warehouse;
    private StorageBay bay;

    @BeforeEach
    void setUp() {
        service = new StorageAllocationServiceImpl(
                allocationRepo, bayRepo, warehouseRepo, auditService, mapper, packageClient, eventPublisher);

        warehouse = new Warehouse();
        warehouse.setId(1L);
        warehouse.setName("Tunis Warehouse");
        warehouse.setAddress("Zone Industrielle");
        warehouse.setCity("Tunis");
        warehouse.setCapacity(new BigDecimal("100.00"));
        warehouse.setStatus(WarehouseStatus.Active);

        bay = new StorageBay();
        bay.setId(10L);
        bay.setBayCode("A-01");
        bay.setCapacity(new BigDecimal("50.00"));
        bay.setOccupiedCapacity(BigDecimal.ZERO);
        bay.setStatus(BayStatus.Available);
        bay.setWarehouse(warehouse);
        warehouse.getStorageBays().add(bay);
    }

    @Test
    void allocatePackageUpdatesBayAndRecordsAuditLog() {
        AllocatePackageRequest req = new AllocatePackageRequest(
                1001L, "PKG-1001", 10L, new BigDecimal("50.00"), 7L);

        when(packageClient.getByBarcode("PKG-1001")).thenReturn(
                new PackageResponse(1001L, "PKG-1001", 2.5, 10.0, 10.0, 10.0, "REGISTERED"));
        when(bayRepo.findById(10L)).thenReturn(Optional.of(bay));
        when(allocationRepo.findFirstByIdPackageAndReleasedAtIsNull(1001L)).thenReturn(Optional.empty());
        when(allocationRepo.save(any(StorageAllocation.class))).thenAnswer(inv -> {
            StorageAllocation a = inv.getArgument(0);
            a.setId(55L);
            return a;
        });

        StorageAllocationDTO result = service.allocatePackage(req);

        assertEquals(55L, result.getId());
        assertEquals(1001L, result.getIdPackage());
        assertTrue(result.isActive());
        assertEquals(BayStatus.Full, bay.getStatus());
        assertEquals(WarehouseStatus.Full, warehouse.getStatus());
        verify(auditService).record(
                eq(AuditAction.PACKAGE_ALLOCATED),
                eq("StorageAllocation"),
                eq(55L),
                eq(1L),
                eq("Available"),
                eq("Full"),
                eq(7L),
                anyString());

        ArgumentCaptor<PackageAllocatedEvent> eventCaptor = ArgumentCaptor.forClass(PackageAllocatedEvent.class);
        verify(eventPublisher).publishEvent(eventCaptor.capture());
        PackageAllocatedEvent event = eventCaptor.getValue();
        assertEquals(1001L, event.idPackage());
        assertEquals("PKG-1001", event.packageBarcode());
        assertEquals(1L, event.warehouseId());
        assertEquals("Tunis Warehouse", event.warehouseName());
        assertEquals("A-01", event.bayCode());
        assertNotNull(event.allocatedAt());
    }

    @Test
    void allocatePackageAutoFillsPackageIdFromBarcode() {
        AllocatePackageRequest req = new AllocatePackageRequest(
                null, "PKG-AUTO", 10L, new BigDecimal("10.00"), 7L);

        when(packageClient.getByBarcode("PKG-AUTO")).thenReturn(
                new PackageResponse(2042L, "PKG-AUTO", 1.0, 5.0, 5.0, 5.0, "REGISTERED"));
        when(bayRepo.findById(10L)).thenReturn(Optional.of(bay));
        when(allocationRepo.findFirstByIdPackageAndReleasedAtIsNull(2042L)).thenReturn(Optional.empty());
        when(allocationRepo.save(any(StorageAllocation.class))).thenAnswer(inv -> {
            StorageAllocation a = inv.getArgument(0);
            a.setId(77L);
            return a;
        });

        StorageAllocationDTO result = service.allocatePackage(req);

        assertEquals(2042L, result.getIdPackage());
        assertEquals("PKG-AUTO", result.getPackageBarcode());
        verify(eventPublisher).publishEvent(any(PackageAllocatedEvent.class));
    }

    @Test
    void allocatePackageRejectsUnknownBarcodeImmediately() {
        AllocatePackageRequest req = new AllocatePackageRequest(
                null, "FAKE-999", 10L, new BigDecimal("10.00"), 7L);
        Request feignRequest = Request.create(
                Request.HttpMethod.GET, "/api/packages/FAKE-999", Map.of(), null, StandardCharsets.UTF_8, new RequestTemplate());
        when(packageClient.getByBarcode("FAKE-999"))
                .thenThrow(new FeignException.NotFound("Not found", feignRequest, null, Map.of()));

        BusinessRuleException ex = assertThrows(BusinessRuleException.class, () -> service.allocatePackage(req));
        assertTrue(ex.getMessage().contains("Invalid package barcode 'FAKE-999'"));
        verify(bayRepo, never()).findById(any());
        verify(allocationRepo, never()).save(any());
        verify(eventPublisher, never()).publishEvent(any());
    }

    @Test
    void allocatePackageRejectsWhenOrdersServiceUnavailable() {
        AllocatePackageRequest req = new AllocatePackageRequest(
                null, "PKG-1001", 10L, new BigDecimal("10.00"), 7L);
        Request feignRequest = Request.create(
                Request.HttpMethod.GET, "/api/packages/PKG-1001", Map.of(), null, StandardCharsets.UTF_8, new RequestTemplate());
        when(packageClient.getByBarcode("PKG-1001"))
                .thenThrow(new FeignException.ServiceUnavailable("Unavailable", feignRequest, null, Map.of()));

        assertThrows(BusinessRuleException.class, () -> service.allocatePackage(req));
        verify(bayRepo, never()).findById(any());
        verify(allocationRepo, never()).save(any());
        verify(eventPublisher, never()).publishEvent(any());
    }

    @Test
    void allocatePackageRejectsDuplicateActivePackage() {
        AllocatePackageRequest req = new AllocatePackageRequest(
                1001L, "PKG-1001", 10L, new BigDecimal("10.00"), 7L);
        when(packageClient.getByBarcode("PKG-1001")).thenReturn(
                new PackageResponse(1001L, "PKG-1001", 2.5, 10.0, 10.0, 10.0, "REGISTERED"));
        when(bayRepo.findById(10L)).thenReturn(Optional.of(bay));
        when(allocationRepo.findFirstByIdPackageAndReleasedAtIsNull(1001L))
                .thenReturn(Optional.of(new StorageAllocation()));

        assertThrows(BusinessRuleException.class, () -> service.allocatePackage(req));
        verify(allocationRepo, never()).save(any());
        verify(eventPublisher, never()).publishEvent(any());
    }

    @Test
    void releasePackageFreesSpaceAndRecordsAuditLog() {
        bay.allocate(new BigDecimal("50.00"));
        warehouse.refreshStatus();

        StorageAllocation existing = new StorageAllocation(
                55L, 1001L, "PKG-1001", LocalDateTime.now().minusHours(2),
                null, new BigDecimal("50.00"), bay);

        when(allocationRepo.findById(55L)).thenReturn(Optional.of(existing));
        when(allocationRepo.save(any(StorageAllocation.class))).thenAnswer(inv -> inv.getArgument(0));

        StorageAllocationDTO released = service.releasePackage(55L, 7L);

        assertFalse(released.isActive());
        assertNotNull(released.getReleasedAt());
        assertEquals(BayStatus.Available, bay.getStatus());
        assertEquals(WarehouseStatus.Active, warehouse.getStatus());
        verify(auditService).record(
                eq(AuditAction.PACKAGE_RELEASED),
                eq("StorageAllocation"),
                eq(55L),
                eq(1L),
                eq("Full"),
                eq("Available"),
                eq(7L),
                anyString());
    }
}
