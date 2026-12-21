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
    points: { unit: [0.62, 0.48], port: [0.66, 0.56], cab: [0.57, 0.4], screen: [0.66, 0.24], engine: [0.86, 0.58], fuel: [0.22, 0.56], battery: [0.48, 0.8] } },
  { id: 'van', name: 'Vans', line: 'Delivery and service vans on daily rounds.', drawing: 'van', unitWhere: 'behind the dashboard',
    points: { unit: [0.792, 0.492], port: [0.774, 0.627], cab: [0.748, 0.543], screen: [0.799, 0.223], engine: [0.93, 0.627], fuel: [0.458, 0.762], battery: [0.385, 0.786], cargo: [0.24, 0.408] } },
  { id: 'pickup', name: 'Pickup trucks', line: 'Site and utility pickups with an open bed.', drawing: 'pickup', unitWhere: 'behind the dashboard',
    points: { unit: [0.656, 0.331], port: [0.656, 0.485], cab: [0.635, 0.389], screen: [0.621, 0.118], engine: [0.852, 0.389], fuel: [0.53, 0.737], cargo: [0.179, 0.292] } },
  { id: 'minibus', name: 'Minibuses', line: 'Staff shuttles and school runs.', drawing: 'minibus', unitWhere: 'behind the dashboard',
    points: { unit: [0.809, 0.457], port: [0.795, 0.569], cab: [0.773, 0.494], screen: [0.788, 0.215], engine: [0.939, 0.625], fuel: [0.311, 0.644] } },
  { id: 'bus', name: 'Buses', line: 'Diesel buses on scheduled routes.', drawing: 'bus', unitWhere: 'in the driver’s cab panel',
    points: { unit: [0.9, 0.55], port: [0.92, 0.62], cab: [0.93, 0.45], screen: [0.96, 0.25], engine: [0.2, 0.75], fuel: [0.54, 0.74] } },
  { id: 'ebus', name: 'Electric buses', line: 'Battery buses charged at the depot.', drawing: 'bus', unitWhere: 'in the driver’s cab panel',
    points: { unit: [0.9, 0.55], port: [0.92, 0.62], cab: [0.93, 0.45], screen: [0.96, 0.25], engine: [0.2, 0.75], battery: [0.54, 0.74] } },
  { id: 'truck', name: 'Freight trucks', line: 'Rigid and tipper trucks moving loads between sites.', drawing: 'tipper', unitWhere: 'behind the dashboard',
    points: { unit: [0.8, 0.47], port: [0.83, 0.53], cab: [0.86, 0.4], screen: [0.93, 0.3], engine: [0.82, 0.72], fuel: [0.62, 0.68], cargo: [0.35, 0.35] } },
  { id: 'tanker', name: 'Tankers', line: 'Fuel, water and chemical tankers.', drawing: 'tanker', unitWhere: 'behind the dashboard',
    points: { unit: [0.86, 0.52], port: [0.89, 0.56], cab: [0.87, 0.4], screen: [0.95, 0.3], engine: [0.88, 0.72], fuel: [0.7, 0.75], cargo: [0.3, 0.35] } },
  { id: 'reefer', name: 'Refrigerated vehicles', line: 'Chilled and frozen loads that must stay in range.', drawing: 'reefer', unitWhere: 'behind the dashboard',
    points: { unit: [0.878, 0.523], port: [0.864, 0.631], cab: [0.849, 0.559], screen: [0.885, 0.272], engine: [0.935, 0.703], fuel: [0.414, 0.739], cargo: [0.356, 0.326] } },
  { id: 'trailer', name: 'Trailers', line: 'Unpowered trailers you still need to find.', drawing: 'trailer', unitWhere: 'on the front chassis rail',
    points: { unit: [0.924, 0.699], cargo: [0.448, 0.356] } },
  { id: 'excavator', name: 'Excavators', line: 'Tracked and wheeled excavators on site.', drawing: 'excavator', unitWhere: 'behind the operator’s seat',
    points: { unit: [0.36, 0.45], port: [0.33, 0.53], cab: [0.37, 0.38], screen: [0.4, 0.2], engine: [0.12, 0.45], fuel: [0.22, 0.52] } },
  { id: 'loader', name: 'Loaders and heavy equipment', line: 'Wheel loaders, dozers, graders and rollers.', drawing: 'loader', unitWhere: 'behind the operator’s seat',
    points: { unit: [0.384, 0.354], port: [0.369, 0.476], cab: [0.452, 0.369], screen: [0.452, 0.065], engine: [0.179, 0.43], fuel: [0.293, 0.582] } },
  { id: 'site', name: 'Site vehicles', line: 'Dumpers and utility vehicles that never leave site.', drawing: 'site', unitWhere: 'under the seat',
    points: { unit: [0.237, 0.462], port: [0.304, 0.508], cab: [0.32, 0.386], engine: [0.102, 0.508], fuel: [0.295, 0.585] } },
]

/** @type {Module[]} */
export const modules = [
  { id: 'tracking', name: 'Live tracking and geofences', line: 'Position every few seconds and an alert when a unit leaves its zone.', icon: 'pin',
    tags: ['GNSS', 'Geofences', 'Trip history'], needs: ['location', 'dispatch'], point: 'unit', hardware: 'Telematics unit',
    outcome: 'Know where every unit is, and which one left site after hours.' },
  { id: 'can', name: 'CAN engine data', line: 'Engine readings taken straight from the vehicle’s own network.', icon: 'cpu',
    tags: ['SAE J1939', 'UDS', 'Read-only'], needs: ['engine', 'energy', 'maintenance'], point: 'port', hardware: 'CAN connection', where: 'at the diagnostic port, read-only',
    outcome: 'See coolant temperature, fault codes and engine load as the machine reports them.' },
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
