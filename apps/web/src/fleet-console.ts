export type Phase8PageId =
  | 'VEHICLE_FLEET_DIRECTORY'
  | 'SIMULATOR_INVENTORY'
  | 'VEHICLE_DOCUMENTS_AND_EXPIRY'
  | 'INSPECTIONS_AND_CLEARANCE'
  | 'BREAKDOWNS_AND_MAINTENANCE'
  | 'TRAFFIC_FINES_AND_ATTRIBUTION'
  | 'FLEET_COST_AND_REPEAT_BREAKDOWNS';

export const PHASE8_UI_PAGES: readonly { id: Phase8PageId; label: string }[] = [
  { id: 'VEHICLE_FLEET_DIRECTORY', label: 'Vehicles & Dual Control' },
  { id: 'SIMULATOR_INVENTORY', label: 'Simulator Resources' },
  { id: 'VEHICLE_DOCUMENTS_AND_EXPIRY', label: 'Vehicle Documents & Enforcement' },
  { id: 'INSPECTIONS_AND_CLEARANCE', label: 'Inspections & Service Clearance' },
  { id: 'BREAKDOWNS_AND_MAINTENANCE', label: 'Breakdowns & Maintenance' },
  { id: 'TRAFFIC_FINES_AND_ATTRIBUTION', label: 'Traffic Fines & Driver Lookup' },
  { id: 'FLEET_COST_AND_REPEAT_BREAKDOWNS', label: 'Repeat Breakdowns & Running Costs' },
];
