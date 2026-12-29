export type Role =
  | 'ADMIN'
  | 'WAREHOUSE_MANAGER'
  | 'FLEET_MANAGER'
  | 'LOGISTICS_MANAGER'
  | 'DRIVER'
  | 'CUSTOMER';

export interface UserDTO {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: Role;
  active: boolean;
  createdAt: string;
}

export interface UserRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role: Role;
}

export type AssignmentStatus = 'Planned' | 'Active' | 'Completed' | 'Cancelled';
export type HiccupType = 'OnLeave' | 'SickLeave' | 'Unavailable';

export interface AssignmentHistoryDTO {
  idAssHis?: number;
  changeDate: string;
  previousStatus: AssignmentStatus;
  newStatus: AssignmentStatus;
  changedBy: number;
  reason?: string;
  assignment?: { idDriAss: number };
}

export interface DriverAssignmentDTO {
  idDriAss?: number;
  idDriver: string;
  idVehicle: string;
  startDate: string;
  endDate: string;
  status: AssignmentStatus;
  assHis?: AssignmentHistoryDTO[];
}

export interface DriverHiccupDTO {
  idDriHic?: number;
  hiccup: HiccupType;
  idDriver: number;
  startDate: string;
  endDate: string;
  reason?: string;
}

export type VehicleStatus = 'Available' | 'inUse' | 'OutOfService' | 'UnderMaintenancence';
export type MaintenanceType = 'PREVENTIVE' | 'CURATIVE' | 'INSPECTION';
export type MaintenanceStatus = 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface VehicleDTO {
  id?: string;
  registration: string;
  brand: string;
  model: string;
  year: number;
  mileage: number;
  status: VehicleStatus;
}

export interface MaintenanceDTO {
  id?: string;
  vehicleId: string;
  type: MaintenanceType;
  description?: string;
  maintenanceDate: string;
  cost: number;
  status: MaintenanceStatus;
}

export interface VehicleReadinessDTO {
  vehicle: VehicleDTO;
  maintenances: MaintenanceDTO[];
  hasOngoingMaintenance: boolean;
  readyForAssignment: boolean;
}

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'IN_TRANSIT' | 'DELIVERED' | 'CANCELLED';
export type PackageStatus = 'REGISTERED' | 'IN_STORAGE' | 'IN_TRANSIT' | 'DELIVERED';

export interface PackageDTO {
  id: number;
  barcode: string;
  weight: number;
  length: number;
  width: number;
  height: number;
  status: PackageStatus;
}

export interface ShipmentOrderDTO {
  id: number;
  customerId: number;
  orderDate: string;
  origin: string;
  destination: string;
  status: OrderStatus;
  totalWeight: number;
  packages: PackageDTO[];
}

export interface PackageRequest {
  weight: number;
  length: number;
  width: number;
  height: number;
}

export interface OrderRequest {
  customerId: number;
  origin: string;
  destination: string;
  packages: PackageRequest[];
}

export interface OrderTrackingDTO {
  orderId: number;
  orderStatus: OrderStatus;
  origin: string;
  destination: string;
  totalWeight: number;
  packages: PackageDTO[];
}

export interface OrderStatisticsDTO {
  totalOrders: number;
  ordersByStatus: Record<string, number>;
  ordersLast30Days: number;
}

export type WarehouseStatus = 'Active' | 'Inactive' | 'Full';
export type BayStatus = 'Available' | 'Occupied' | 'Full' | 'Unavailable';
export type AuditAction =
  | 'WAREHOUSE_CREATED'
  | 'WAREHOUSE_UPDATED'
  | 'WAREHOUSE_DELETED'
  | 'BAY_CREATED'
  | 'BAY_UPDATED'
  | 'BAY_DELETED'
  | 'PACKAGE_ALLOCATED'
  | 'PACKAGE_RELEASED';

export interface WarehouseDTO {
  id?: number;
  name: string;
  address: string;
  city: string;
  capacity: number;
  status?: WarehouseStatus;
  occupiedCapacity?: number;
  availableCapacity?: number;
  bayCount?: number;
  performedBy?: number;
}

export interface StorageBayDTO {
  id?: number;
  bayCode: string;
  capacity: number;
  occupiedCapacity?: number;
  availableCapacity?: number;
  status?: BayStatus;
  warehouseId: number;
  warehouseName?: string;
  performedBy?: number;
}

export interface StorageAllocationDTO {
  id: number;
  idPackage: number;
  packageBarcode?: string;
  allocatedAt: string;
  releasedAt?: string;
  occupiedVolume: number;
  storageBayId: number;
  bayCode?: string;
  warehouseId?: number;
  warehouseName?: string;
  active: boolean;
}

export interface AllocatePackageRequest {
  idPackage: number;
  packageBarcode?: string;
  storageBayId: number;
  occupiedVolume: number;
  performedBy?: number;
}

export interface CapacityCheckDTO {
  warehouseId: number;
  warehouseName: string;
  warehouseStatus: WarehouseStatus;
  totalCapacity: number;
  allocatedBayCapacity: number;
  occupiedCapacity: number;
  availableCapacity: number;
  occupancyRatePercent: number;
  totalBays: number;
  availableBays: number;
  occupiedBays: number;
  fullBays: number;
  unavailableBays: number;
}

export interface AuditLogDTO {
  id: number;
  timestamp: string;
  action: AuditAction;
  entityType: string;
  entityId: number;
  warehouseId?: number;
  previousState?: string;
  newState?: string;
  performedBy: number;
  details?: string;
}

export type RouteStatus = 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type DeliveryStatus = 'PENDING' | 'IN_PROGRESS' | 'DELIVERED' | 'FAILED' | 'RESCHEDULED';
export type IncidentType = 'DELAY' | 'CUSTOMER_ABSENT' | 'ADDRESS_NOT_FOUND' | 'VEHICLE_ISSUE' | 'OTHER';

export interface AddressDTO {
  street: string;
  city: string;
  postalCode?: string;
  latitude: number;
  longitude: number;
}

export interface DeliveryDTO {
  id: string;
  routeId: string;
  orderId: number;
  deliveryAddress: AddressDTO;
  sequenceNumber: number;
  status: DeliveryStatus;
  arrivalTime?: string;
  deliveredAt?: string;
}

export interface RouteDTO {
  id?: string;
  driverId?: string;
  vehicleId?: string;
  origin: AddressDTO;
  scheduledDate: string;
  estimatedDistance?: number;
  status?: RouteStatus;
  deliveries?: DeliveryDTO[];
}

export interface AddDeliveryRequest {
  orderId: number;
  deliveryAddress: AddressDTO;
}

export interface AssignRequest {
  driverId: string;
  vehicleId: string;
}

export interface IncidentDTO {
  type: IncidentType;
  description: string;
  reportedAt: string;
  reportedBy: string;
}

export interface RouteProgressDTO {
  routeId: string;
  routeStatus: RouteStatus;
  totalDeliveries: number;
  countByStatus: Record<DeliveryStatus, number>;
  percentComplete: number;
}

export interface DeliveryStatisticsDTO {
  completedDeliveries: number;
  delayedDeliveries: number;
  incidentsCount: number;
}

export interface DriverProfileDTO {
  user: UserDTO;
  assignments: DriverAssignmentDTO[];
}

export interface DriverDeliveryDashboardDTO {
  driverId: string;
  deliveries: DeliveryDTO[];
  routes: RouteDTO[];
  statistics: DeliveryStatisticsDTO;
}

export type ReturnStatus =
  | 'REQUESTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'PICKUP_SCHEDULED'
  | 'IN_TRANSIT_BACK'
  | 'RECEIVED_AT_WAREHOUSE'
  | 'INSPECTED'
  | 'RESTOCKED'
  | 'REFUNDED'
  | 'CLOSED'
  | 'CANCELLED';

export type ReturnType = 'CLIENT_RETURN' | 'UNSOLD_RETURN' | 'FAILED_DELIVERY_RETURN';

export type ReturnReason =
  | 'DEFECTIVE'
  | 'DAMAGED_IN_TRANSIT'
  | 'WRONG_ITEM'
  | 'UNSOLD'
  | 'CUSTOMER_ABSENT_OR_REFUSED'
  | 'EXPIRED'
  | 'OTHER';

export type ItemCondition = 'INTACT' | 'OPENED' | 'DAMAGED' | 'DEFECTIVE' | 'UNSELLABLE';

export type ReturnDisposition = 'PENDING' | 'RESTOCK' | 'REPAIR' | 'QUARANTINE' | 'DISPOSE' | 'SUPPLIER_RETURN';

export type RefundStatus = 'NOT_APPLICABLE' | 'PENDING' | 'APPROVED' | 'REFUNDED' | 'REJECTED';

export interface ReturnItemDTO {
  id: number;
  productSku: string;
  productName: string;
  quantity: number;
  unitPrice: number | null;
  occupiedVolume: number | null;
  itemCondition: ItemCondition;
  problemDetails: string | null;
}

export interface ReturnRequestDTO {
  id: string;
  rmaNumber: string;
  orderId: number | null;
  packageId: number | null;
  packageBarcode: string | null;
  customerId: string | null;
  deliveryId: string | null;
  assignedDriverId: string | null;
  targetWarehouseId: number | null;
  targetStorageBayId: number | null;
  returnType: ReturnType;
  reason: ReturnReason;
  description: string | null;
  status: ReturnStatus;
  disposition: ReturnDisposition;
  refundStatus: RefundStatus;
  refundAmount: number | null;
  inspectionNotes: string | null;
  inspectedBy: string | null;
  inspectedAt: string | null;
  requestedAt: string;
  receivedAt: string | null;
  updatedAt: string | null;
  items: ReturnItemDTO[];
}

export interface ReturnItemRequest {
  productSku: string;
  productName: string;
  quantity: number;
  unitPrice?: number;
  occupiedVolume?: number;
  itemCondition?: ItemCondition;
  problemDetails?: string;
}

export interface CreateReturnRequest {
  orderId?: number;
  packageId?: number;
  packageBarcode?: string;
  customerId?: string;
  deliveryId?: string;
  targetWarehouseId?: number;
  targetStorageBayId?: number;
  returnType: ReturnType;
  reason: ReturnReason;
  description?: string;
  items: ReturnItemRequest[];
}

export interface SchedulePickupRequest {
  driverId: string;
  targetWarehouseId?: number;
  targetStorageBayId?: number;
}

export interface InspectReturnRequest {
  inspectedBy: string;
  disposition: ReturnDisposition;
  refundStatus?: RefundStatus;
  refundAmount?: number;
  targetStorageBayId?: number;
  inspectionNotes?: string;
}

export interface StatusUpdateRequest {
  status: ReturnStatus;
}

export interface ReturnStatisticsDTO {
  totalReturns: number;
  byStatus: Record<string, number>;
  byType: Record<string, number>;
  byReason: Record<string, number>;
}

export interface ReturnEventLog {
  id: string;
  returnId: string;
  rmaNumber: string;
  eventType: string;
  transport: string;
  payload: string | null;
  processingStatus: string;
  createdAt: string;
  processedAt: string | null;
}
