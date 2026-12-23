// Fleet configurator content: vehicles, modules, needs and install points.
// Change content here; the components read everything from this file.

/**
 * Install points are fractions (0–1) of the vehicle drawing's width and height.
 * @typedef {'unit'|'port'|'cab'|'screen'|'engine'|'fuel'|'battery'|'cargo'} PointKey
 * @typedef {{
 *   id: string, name: string, line: string, drawing: string, unitWhere: string,
 *   points: Partial<Record<PointKey, [number, number]>>
 * }} Vehicle
 * @typedef {{
 *   id: string, name: string, line: string, icon: string, tags: string[], needs: string[],
 *   point: PointKey, hardware: string, where?: string, outcome: string, only?: string[]
 * }} Module
 * @typedef {{ id: string, label: string }} Need
 */

/** @type {Need[]} */
export const needs = [
  { id: 'location', label: 'Location' },
  { id: 'energy', label: 'Fuel or charge' },
  { id: 'engine', label: 'Engine health' },
  { id: 'driver', label: 'Driver behaviour' },
  { id: 'cargo', label: 'Cargo and temperature' },
  { id: 'video', label: 'Video' },
  { id: 'maintenance', label: 'Maintenance' },
  { id: 'dispatch', label: 'Dispatch' },
]

/** @type {Vehicle[]} */
export const vehicles = [
  { id: 'car', name: 'Cars', line: 'Pool and sales cars, petrol, hybrid or electric.', drawing: 'car', unitWhere: 'behind the dashboard',
    points: { unit: [0.716, 0.461], port: [0.724, 0.622], cab: [0.652, 0.417], screen: [0.592, 0.2], engine: [0.85, 0.489], fuel: [0.15, 0.544], battery: [0.5, 0.75] } },
  { id: 'van', name: 'Vans', line: 'Delivery and service vans on daily rounds.', drawing: 'van', unitWhere: 'behind the dashboard',
    points: { unit: [0.79, 0.472], port: [0.772, 0.606], cab: [0.716, 0.426], screen: [0.706, 0.194], engine: [0.884, 0.537], fuel: [0.47, 0.801], battery: [0.39, 0.801], cargo: [0.25, 0.324] } },
  { id: 'pickup', name: 'Pickup trucks', line: 'Site and utility pickups with an open bed.', drawing: 'pickup', unitWhere: 'behind the dashboard',
    points: { unit: [0.716, 0.453], port: [0.7, 0.611], cab: [0.652, 0.379], screen: [0.63, 0.163], engine: [0.85, 0.463], fuel: [0.48, 0.711], cargo: [0.2, 0.374] } },
  { id: 'minibus', name: 'Minibuses', line: 'Staff shuttles and school runs.', drawing: 'minibus', unitWhere: 'behind the dashboard',
    points: { unit: [0.79, 0.472], port: [0.772, 0.606], cab: [0.716, 0.426], screen: [0.706, 0.194], engine: [0.884, 0.537], fuel: [0.33, 0.764] } },
  { id: 'bus', name: 'Buses', line: 'Diesel buses on scheduled routes.', drawing: 'bus', unitWhere: 'in the driver’s cab panel',
    points: { unit: [0.906, 0.683], port: [0.956, 0.804], cab: [0.93, 0.463], screen: [0.964, 0.263], engine: [0.082, 0.719], fuel: [0.6, 0.733] } },
  { id: 'ebus', name: 'Electric buses', line: 'Battery buses charged at the depot.', drawing: 'ebus', unitWhere: 'in the driver’s cab panel',
    points: { unit: [0.906, 0.683], port: [0.956, 0.804], cab: [0.93, 0.463], screen: [0.964, 0.263], engine: [0.082, 0.719], battery: [0.584, 0.733] } },
  { id: 'truck', name: 'Freight trucks', line: 'Rigid and tipper trucks moving loads between sites.', drawing: 'tipper', unitWhere: 'behind the dashboard',
    points: { unit: [0.8, 0.47], port: [0.83, 0.53], cab: [0.86, 0.4], screen: [0.93, 0.3], engine: [0.82, 0.72], fuel: [0.62, 0.68], cargo: [0.35, 0.35] } },
  { id: 'tanker', name: 'Tankers', line: 'Fuel, water and chemical tankers.', drawing: 'tanker', unitWhere: 'behind the dashboard',
    points: { unit: [0.875, 0.561], port: [0.93, 0.651], cab: [0.91, 0.419], screen: [0.95, 0.279], engine: [0.883, 0.751], fuel: [0.794, 0.757], cargo: [0.3, 0.385] } },
  { id: 'reefer', name: 'Refrigerated vehicles', line: 'Chilled and frozen loads that must stay in range.', drawing: 'reefer', unitWhere: 'behind the dashboard',
    points: { unit: [0.839, 0.574], port: [0.9, 0.66], cab: [0.884, 0.458], screen: [0.938, 0.322], engine: [0.85, 0.736], fuel: [0.458, 0.778], cargo: [0.2, 0.302] } },
  { id: 'trailer', name: 'Trailers', line: 'Unpowered trailers you still need to find.', drawing: 'trailer', unitWhere: 'on the front chassis rail',
    points: { unit: [0.94, 0.725], cargo: [0.488, 0.364] } },
  { id: 'excavator', name: 'Excavators', line: 'Tracked and wheeled excavators on site.', drawing: 'excavator', unitWhere: 'behind the operator’s seat',
    points: { unit: [0.304, 0.611], port: [0.362, 0.66], cab: [0.35, 0.445], screen: [0.37, 0.24], engine: [0.112, 0.577], fuel: [0.21, 0.641] } },
  { id: 'loader', name: 'Loaders and heavy equipment', line: 'Wheel loaders, dozers, graders and rollers.', drawing: 'loader', unitWhere: 'behind the operator’s seat',
    points: { unit: [0.352, 0.582], port: [0.42, 0.594], cab: [0.44, 0.414], screen: [0.452, 0.193], engine: [0.104, 0.542], fuel: [0.25, 0.57] } },
  { id: 'site', name: 'Site vehicles', line: 'Dumpers and utility vehicles that never leave site.', drawing: 'site', unitWhere: 'under the seat',
    points: { unit: [0.28, 0.63], port: [0.35, 0.63], cab: [0.366, 0.465], engine: [0.102, 0.568], fuel: [0.196, 0.63] } },
]

/** @type {Module[]} */
export const modules = [
  { id: 'tracking', name: 'Live tracking and geofences', line: 'Position every few seconds and an alert when a unit leaves its zone.', icon: 'pin',
    tags: ['GNSS', 'Geofences', 'Trip history'], needs: ['location', 'dispatch'], point: 'unit', hardware: 'Telematics unit',
    outcome: 'Know where every unit is, and which one left site after hours.' },
  { id: 'can', name: 'CAN bus data', line: 'All available signals, taken straight from the vehicle’s own network.', icon: 'cpu',
    tags: ['SAE J1939', 'UDS', 'Read-only'], needs: ['engine', 'energy', 'maintenance'], point: 'port', hardware: 'CAN connection', where: 'at the diagnostic port, read-only',
    outcome: 'See engine, hydraulic, fuel and battery readings and fault codes as the machine reports them.' },
  { id: 'maintenance', name: 'Predictive maintenance', line: 'Service planned from hours, fault codes and wear.', icon: 'wrench',
    tags: ['Fault codes', 'Service plans', 'Work orders'], needs: ['maintenance', 'engine'], point: 'engine', hardware: 'Engine data', where: 'fault codes and service hours',
    outcome: 'Know which machines need a service before the shift, not after a breakdown.' },
  { id: 'fuel', name: 'Fuel monitoring', line: 'Fuel level, use per hour and sudden drops.', icon: 'fuel',
    tags: ['Level sensor', 'Use per hour', 'Drop alerts'], needs: ['energy'], point: 'fuel', hardware: 'Fuel level sensor', where: 'in the tank',
    outcome: 'Spot a fuel drop that does not match the work done, on the day it happens.' },
  { id: 'ev', name: 'EV charge monitoring', line: 'State of charge, charging sessions and range left.', icon: 'battery',
    tags: ['State of charge', 'OCPP 2.0.1', 'Range'], needs: ['energy'], point: 'battery', hardware: 'Battery data', where: 'state of charge over CAN',
    outcome: 'Know whether each vehicle is charging or just plugged in, and if it will make its next route.' },
  { id: 'driver', name: 'Driver score', line: 'Harsh braking, cornering, idling and speeding per driver.', icon: 'user',
    tags: ['IMU', 'Driver ID', 'Coaching'], needs: ['driver'], point: 'cab', hardware: 'Driver ID reader', where: 'by the steering column',
    outcome: 'Coach drivers from the same facts, trip by trip.' },
  { id: 'camera', name: 'AI dash camera', line: 'Road and cab video, with clips saved around each event.', icon: 'camera',
    tags: ['Event clips', 'Distraction', 'Road view'], needs: ['video', 'driver'], point: 'screen', hardware: 'AI dash camera', where: 'top of the windscreen',
    outcome: 'Review the twenty seconds around a harsh brake instead of a whole day of footage.' },
  { id: 'cargo', name: 'Cargo temperature', line: 'Load temperature and door openings, logged for audit.', icon: 'thermo',
    tags: ['Probes', 'Door sensor', 'Audit log'], needs: ['cargo'], point: 'cargo', hardware: 'Temperature probe', where: 'inside the load space',
    outcome: 'Prove the load stayed in range from loading bay to delivery.' },
  { id: 'dispatch', name: 'Dispatch planning', line: 'Jobs assigned from the map to the closest unit fit to go.', icon: 'route',
    tags: ['Job list', 'Driver app', 'Arabic and English'], needs: ['dispatch', 'location'], point: 'cab', hardware: 'Driver tablet', where: 'on the dashboard mount',
    outcome: 'Send the job to the closest unit that is fuelled and fit to go.' },
  { id: 'hours', name: 'Equipment hours and utilisation', line: 'Engine and working hours, idle time and use per site.', icon: 'hours',
    tags: ['Engine hours', 'Idle time', 'Per site'], needs: ['maintenance', 'engine'], point: 'engine', hardware: 'Hour meter', where: 'from engine and hydraulic data',
    only: ['excavator', 'loader', 'site', 'truck', 'tanker'],
    outcome: 'See which machines sit idle and which are worked hardest, site by site.' },
  { id: 'ota', name: 'OTA device management', line: 'Firmware and settings updated over the air.', icon: 'ota',
    tags: ['Firmware', 'Remote config', 'Health checks'], needs: [], point: 'unit', hardware: 'Over-the-air updates', where: 'firmware sent over 4G',
    outcome: 'Update every device remotely, without bringing a vehicle in.' },
]

export const plans = {
  essentials: { name: 'Essentials', line: 'Location, trip history and alerts.', modules: ['tracking'] },
  full: { name: 'Full platform', line: 'Adds CAN data, maintenance, driver score and AI alerts.', modules: ['tracking', 'can', 'maintenance', 'driver'] },
}

export const fleetSizes = ['1 to 10', '11 to 50', '51 to 200', '201 to 1,000', 'More than 1,000']
export const regions = ['UK', 'Gulf', 'Other']

export const vehicleById = Object.fromEntries(vehicles.map((v) => [v.id, v]))
export const moduleById = Object.fromEntries(modules.map((m) => [m.id, m]))

/** Whether a module can be fitted to a vehicle: the vehicle has its install point and is not excluded. */
export function fits(moduleId, vehicleId) {
  const m = moduleById[moduleId]
  const v = vehicleById[vehicleId]
  if (!m || !v) return false
  if (m.only && !m.only.includes(v.id)) return false
  return Boolean(v.points[m.point])
}

/** Callout text, for example "Telematics unit: behind the dashboard". */
export function calloutText(moduleId, vehicleId) {
  const m = moduleById[moduleId]
  const where = m.point === 'unit' && !m.where ? vehicleById[vehicleId].unitWhere : m.where
  return { title: m.hardware, where }
}
