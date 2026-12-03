import type { PillarId } from '../../lib/content';

export type EquipmentCategory =
  | 'Power' | 'Drives' | 'Motors' | 'Pumps' | 'Transmission' | 'Rotating'
  | 'Automation' | 'Instrument' | 'Valve' | 'Process' | 'Utilities' | 'Logistics';

export interface Equipment {
  id: string;
  tag: string;
  name: string;
  type: string;
  /** Identification / duty note. */
  shortId: string;
  category: EquipmentCategory;
  /** RFQ category it maps to, where the form has one. */
  rfq?: PillarId;
}

type Row = readonly [tag: string, name: string, type: string, shortId: string, rfq?: PillarId];

const SOURCE = {
  Power: [
    ['TR-001', 'Power Transformer', 'Distribution Transformer', 'Oil-filled • ONAN radiator cooling'],
    ['TR-002', 'Power Transformer', 'Power Transformer', 'Oil-filled • Bunded concrete pad'],
    ['MV-SWG-01', 'MV Switchgear', 'Medium-Voltage Switchgear', '13.8kV metal-clad lineup'],
    ['CB-101', 'Circuit Breaker', 'Vacuum Circuit Breaker', 'Withdrawable • MV feeder'],
    ['PR-101', 'Protection Relay', 'Feeder Protection Relay', 'Numerical relay panel'],
    ['LV-SWG-01', 'LV Switchgear', 'Low-Voltage Switchgear', '415V distribution board', 'lv'],
    ['MCC-01', 'MCC', 'Motor Control Centre', 'Withdrawable starter modules', 'lv'],
    ['EDP-01', 'Distribution Panel', 'Electrical Distribution Panel', 'Final distribution', 'lv'],
    ['BUS-01', 'Busbar System', 'Overhead Busbar', 'MV to LV interconnection', 'lv'],
    ['ICP-01', 'Control Panel', 'Industrial Control Panel', 'Local control station', 'lv'],
    ['JB-104', 'Junction Box', 'Field Junction Box', 'Cable marshalling', 'lv'],
    ['CTR-01', 'Cable Tray', 'Multi-Tier Power Cable Tray', 'Switchgear to drives and motors'],
  ],
  Drives: [
    ['VFD-001', 'VFD', 'Motor Speed Control Drive', 'Variable frequency drive • Duty', 'vfd'],
    ['VFD-002', 'VFD', 'Motor Speed Control Drive', 'Variable frequency drive • Standby', 'vfd'],
    ['SS-001', 'Soft Starter', 'Motor Starter', 'Reduced-voltage start', 'lv'],
  ],
  Motors: [
    ['EM-001', 'Electric Motor', 'Industrial Drive Motor', '6.6kV Squirrel-Cage • Active Duty', 'motors'],
    ['EM-002', 'Electric Motor', 'TEFC Horizontal Motor', '415V TEFC Squirrel-Cage • Active Duty', 'motors'],
    ['EM-003', 'Electric Motor', 'Explosion-Proof Motor', 'Ex d enclosure • Conveyor drive', 'motors'],
  ],
  Transmission: [
    ['CPL-001', 'Coupling', 'Flexible Shaft Coupling', 'Guarded • Motor to gearbox', 'mpt'],
    ['GB-001', 'Gearbox', 'Heavy-Duty Drive Gearbox', 'Speed reducer', 'mpt'],
    ['BRG-101', 'Bearing Housing', 'Pump Bearing Housing', 'Plummer block', 'mpt'],
    ['BPD-001', 'Belt Drive', 'Belt & Pulley Drive System', 'V-belt • Guarded', 'mpt'],
    ['CHD-001', 'Chain Drive', 'Chain Drive Assembly', 'Conveyor head drive', 'mpt'],
    ['CNV-001', 'Conveyor', 'Industrial Belt Conveyor', 'Continuous duty', 'mpt'],
  ],
  Pumps: [
    ['P-101', 'Centrifugal Pump', 'Process Water Pump', 'Horizontal end-suction'],
    ['P-102', 'Centrifugal Pump', 'Multistage Centrifugal Pump', 'High-pressure service'],
    ['MS-101', 'Mechanical Seal', 'Pump Shaft Seal', 'Single cartridge seal'],
    ['P-103', 'Inline Pump', 'Vertical Inline Pump', 'Pipe-mounted'],
    ['P-104', 'Turbine Pump', 'Vertical Turbine Pump', 'Sump deck mounted'],
    ['P-105', 'PD Pump', 'Positive Displacement Pump', 'Metered flow'],
    ['P-106', 'Dosing Pump', 'Chemical Dosing Pump Skid', 'Twin-head skid with tank'],
    ['P-107', 'Submersible Pump', 'Submersible Sump Pump', 'Cutaway pit'],
    ['P-108', 'Transfer Pump', 'Industrial Transfer Pump', 'General service'],
  ],
  Rotating: [
    ['GT-001', 'Gas Turbine', 'Turbine Drive Package', 'Intake house • Exhaust diffuser'],
    ['LUB-001', 'Lube Oil Skid', 'Lubrication System', 'Turbine shaft lube oil'],
    ['C-101', 'Centrifugal Compressor', 'Turbine-Driven Compressor', 'Process gas service'],
    ['AC-001', 'Air Compressor', 'Industrial Compressor', 'Rotary screw • Plant air'],
    ['GC-101', 'Gas Compressor', 'Reciprocating Natural Gas Compressor', 'Opposed cylinders'],
    ['BLW-001', 'Blower', 'Industrial Blower', 'Process air'],
    ['FAN-001', 'Ventilation Fan', 'Heavy-Duty Ventilation Fan', 'Axial • Continuous duty'],
  ],
  Automation: [
    ['PLC-001', 'PLC Cabinet', 'PLC Control Cabinet', 'Plant sequence control'],
    ['DCS-001', 'DCS Panel', 'Distributed Control System', 'Process control'],
    ['SCADA-01', 'SCADA Console', 'SCADA Monitoring Console', 'Live trends • Operator station'],
    ['ROB-001', 'Robotic Arm', 'Articulated Industrial Robot', 'Pick & inspection cycle'],
    ['ECHN-001', 'Energy Chain', 'Flexible Cable Carrier', 'Drag chain • Shuttle axis'],
    ['CMT-001', 'Festoon System', 'Overhead Cable Management Track', 'Guided flexible cables'],
  ],
  Instrument: [
    ['PT-101', 'Pressure Transmitter', 'Process Instrument', 'Header pressure'],
    ['TT-310', 'Temperature Transmitter', 'Process Instrument', 'Header temperature'],
    ['FT-204', 'Flowmeter', 'Industrial Flowmeter', 'Inline flow'],
    ['LT-401', 'Level Transmitter', 'Process Instrument', 'Vessel level'],
    ['PG-102', 'Pressure Gauge', 'Pressure & Temperature Gauge', 'Local indication'],
    ['CMS-001', 'Condition Monitor', 'Industrial Smart Sensor', 'Vibration & temperature', 'cm'],
  ],
  Valve: [
    ['CV-101', 'Control Valve', 'Actuated Control Valve', 'With positioner'],
    ['GV-102', 'Gate Valve', 'Isolation Valve', 'Rising stem'],
    ['GLV-103', 'Globe Valve', 'Throttling Valve', 'Manual'],
    ['BV-104', 'Ball Valve', 'Quarter-Turn Isolation Valve', 'Lever operated'],
    ['BFV-105', 'Butterfly Valve', 'Quarter-Turn Valve', 'Gear operated'],
  ],
  Process: [
    ['PRK-01', 'Pipe Rack', 'Elevated Pipe Rack', 'Two-tier interconnection'],
    ['DC-201', 'Distillation Column', 'Process Column', 'Platforms & caged ladder'],
    ['FR-202', 'Fractionation Tower', 'Process Tower', 'Multi-tray'],
    ['PV-301', 'Pressure Vessel', 'Separator Vessel', 'Vertical'],
    ['RX-301', 'Reactor', 'Process Reactor', 'Skirt supported'],
    ['TK-401', 'Hortonsphere', 'Spherical Storage Tank', 'Pressurised gas storage'],
    ['TK-403', 'Hortonsphere', 'Spherical Storage Tank', 'Pressurised gas storage'],
    ['TK-402', 'Storage Tank', 'Cylindrical Storage Tank', 'Dome roof'],
    ['TK-404', 'Storage Tank', 'Cylindrical Storage Tank', 'Day tank'],
    ['HX-001', 'Heat Exchanger', 'Shell & Tube Heat Exchanger', 'Process cooling'],
    ['GPU-01', 'Gas Processing Unit', 'Separation Skid', 'Gas conditioning'],
    ['FLT-001', 'Filtration System', 'Industrial Filter Skid', 'Duplex vessels'],
    ['WTP-01', 'Water Treatment', 'Water Treatment Skid', 'Media filters'],
    ['FLR-001', 'Flare Stack', 'Gas Flare Derrick', 'Open lattice • Pilot lit'],
  ],
  Utilities: [
    ['N2G-001', 'Nitrogen Generator', 'Industrial N2 Generator', 'Twin-tower PSA'],
    ['AD-001', 'Air Dryer', 'Compressed Air Dryer', 'Instrument air'],
    ['GPS-001', 'Gas Purification', 'Gas Purification Skid', 'Adsorber vessels'],
    ['BLR-001', 'Boiler', 'Industrial Steam Generator', 'Steam header supply'],
    ['CT-001', 'Cooling Tower', 'Multi-Cell Forced-Draft Tower', 'Cooling water circuit'],
    ['CWP-01', 'Cooling Water Pump', 'Circulation Pump', 'Cooling tower return'],
  ],
  Logistics: [
    ['FLT-V01', 'Forklift', 'Plant Logistics Vehicle', 'Service road'],
    ['MV-V02', 'Maintenance Vehicle', 'Plant Service Vehicle', 'Maintenance round'],
  ],
} as const satisfies Record<EquipmentCategory, readonly Row[]>;

export type EquipmentId = (typeof SOURCE)[EquipmentCategory][number][0];

export const EQUIPMENT_REGISTRY = Object.fromEntries(
  (Object.entries(SOURCE) as [EquipmentCategory, readonly Row[]][]).flatMap(([category, rows]) =>
    rows.map(([tag, name, type, shortId, rfq]): [string, Equipment] => [tag, { id: tag, tag, name, type, shortId, category, rfq }]),
  ),
) as Record<EquipmentId, Equipment>;

/** Exact popup line, also used to pre-fill the RFQ form. */
export const describe = (e: Equipment) => `${e.name} – ${e.type} – ${e.tag}`;
