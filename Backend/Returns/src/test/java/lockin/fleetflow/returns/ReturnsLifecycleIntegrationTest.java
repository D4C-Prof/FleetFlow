package lockin.fleetflow.returns;

import lockin.fleetflow.returns.client.DeliveryClient;
import lockin.fleetflow.returns.client.ExternalServices;
import lockin.fleetflow.returns.client.OrderClient;
import lockin.fleetflow.returns.client.StorageClient;
import lockin.fleetflow.returns.client.UserClient;
import lockin.fleetflow.returns.client.dto.OrderSummaryDTO;
import lockin.fleetflow.returns.client.dto.WarehouseSummaryDTO;
import lockin.fleetflow.returns.domain.*;
import lockin.fleetflow.returns.dto.*;
import lockin.fleetflow.returns.exception.BusinessRuleException;
import lockin.fleetflow.returns.repository.IReturnEventLogRepository;
import lockin.fleetflow.returns.service.IReturnService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@SpringBootTest
@ActiveProfiles("test")
class ReturnsLifecycleIntegrationTest {

    @Autowired
    private IReturnService returnService;

    @Autowired
    private IReturnEventLogRepository eventLogRepo;

    @Test
    void clientDefectiveReturnLifecycleAndAsyncEvents() throws InterruptedException {
        CreateReturnRequest createReq = new CreateReturnRequest(
                101L,
                201L,
                "PKG-AABBCC11",
                "42",
                UUID.randomUUID(),
                1L,
                2L,
                ReturnType.CLIENT_RETURN,
                ReturnReason.DEFECTIVE,
                "Device screen does not turn on",
                List.of(new ReturnItemRequest(
                        "SKU-MON-27",
                        "27-inch Monitor",
                        1,
                        new BigDecimal("299.99"),
                        new BigDecimal("2.50"),
                        ItemCondition.DEFECTIVE,
                        "Dead on arrival"
                ))
        );

        ReturnRequestDTO created = returnService.createReturn(createReq);
        assertNotNull(created.id());
        assertTrue(created.rmaNumber().startsWith("RET-"));
        assertEquals(ReturnStatus.REQUESTED, created.status());
        assertEquals(RefundStatus.PENDING, created.refundStatus());
        assertEquals(new BigDecimal("299.99"), created.refundAmount());

        ReturnRequestDTO approved = returnService.approveReturn(created.id());
        assertEquals(ReturnStatus.APPROVED, approved.status());

        ReturnRequestDTO scheduled = returnService.schedulePickup(
                created.id(), new SchedulePickupRequest(UUID.randomUUID(), 1L, 2L));
        assertEquals(ReturnStatus.PICKUP_SCHEDULED, scheduled.status());

        ReturnRequestDTO received = returnService.markReceivedAtWarehouse(created.id());
        assertEquals(ReturnStatus.RECEIVED_AT_WAREHOUSE, received.status());
        assertNotNull(received.receivedAt());

        ReturnRequestDTO inspected = returnService.inspectReturn(
                created.id(),
                new InspectReturnRequest(
                        "warehouse-mgr-1",
                        ReturnDisposition.REPAIR,
                        RefundStatus.APPROVED,
                        new BigDecimal("299.99"),
                        null,
                        "Confirmed power board defect"
                )
        );
        assertEquals(ReturnStatus.INSPECTED, inspected.status());
        assertEquals(ReturnDisposition.REPAIR, inspected.disposition());

        ReturnRequestDTO refunded = returnService.markRefunded(created.id());
        assertEquals(ReturnStatus.REFUNDED, refunded.status());
        assertEquals(RefundStatus.REFUNDED, refunded.refundStatus());

        // Cannot cancel an already refunded return
        assertThrows(BusinessRuleException.class, () -> returnService.cancelReturn(created.id()));

        // Verify async event listener processed the emitted events
        Thread.sleep(250);
        List<ReturnEventLog> logs = eventLogRepo.findByReturnIdOrderByCreatedAtDesc(created.id());
        assertEquals(6, logs.size());
        assertTrue(logs.stream().allMatch(l -> "PROCESSED".equals(l.getProcessingStatus())));
    }

    @Test
    void unsoldReturnRestocksCleanly() {
        CreateReturnRequest unsoldReq = new CreateReturnRequest(
                null,
                305L,
                "PKG-UNSOLD01",
                "STORE-04",
                null,
                1L,
                5L,
                ReturnType.UNSOLD_RETURN,
                ReturnReason.UNSOLD,
                "End-of-season unsold stock returning to central warehouse",
                List.of(new ReturnItemRequest(
                        "SKU-JACKET-L",
                        "Winter Jacket L",
                        10,
                        new BigDecimal("80.00"),
                        new BigDecimal("4.00"),
                        ItemCondition.INTACT,
                        null
                ))
        );

        ReturnRequestDTO created = returnService.createReturn(unsoldReq);
        assertEquals(RefundStatus.NOT_APPLICABLE, created.refundStatus());

        returnService.approveReturn(created.id());
        returnService.markReceivedAtWarehouse(created.id());

        ReturnRequestDTO inspected = returnService.inspectReturn(
                created.id(),
                new InspectReturnRequest(
                        "warehouse-mgr-2",
                        ReturnDisposition.RESTOCK,
                        RefundStatus.NOT_APPLICABLE,
                        null,
                        5L,
                        "All 10 units intact and sealed"
                )
        );
        assertEquals(ReturnStatus.RESTOCKED, inspected.status());
        assertEquals(ReturnDisposition.RESTOCK, inspected.disposition());
    }

    @Test
    void synchronousExternalServicesCallsOrderAndStorageClients() {
        OrderClient orderClient = mock(OrderClient.class);
        StorageClient storageClient = mock(StorageClient.class);
        DeliveryClient deliveryClient = mock(DeliveryClient.class);
        UserClient userClient = mock(UserClient.class);

        when(orderClient.getOrder(10L)).thenReturn(
                new OrderSummaryDTO(10L, 1L, "Tunis", "Sfax", "CANCELLED", 5.0));
        when(storageClient.getWarehouse(1L)).thenReturn(
                new WarehouseSummaryDTO(1L, "Central", "Tunis", new BigDecimal("1000"), "Active"));
        when(storageClient.allocatePackage(any())).thenReturn(java.util.Map.of("id", 1L));

        ExternalServices services = new ExternalServices(
                orderClient, storageClient, deliveryClient, userClient,
                true, true, true, true, true);

        assertThrows(BusinessRuleException.class,
                () -> services.assertOrderAllowsReturn(10L, ReturnType.CLIENT_RETURN));

        services.assertWarehouseActive(1L);
        services.restockPackage(5L, 305L, "PKG-UNSOLD01", new BigDecimal("4.00"));
        verify(storageClient, times(1)).allocatePackage(any());
    }
}
