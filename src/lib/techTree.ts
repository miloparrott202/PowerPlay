export type TechCategory = "fossil" | "renewable" | "nuclear";
export type NodeStatus = "locked" | "available" | "purchased";

export interface TechNode {
  id: string;
  name: string;
  category: TechCategory;
  description: string;
  /** Cost in billions USD (before LCOE multipliers) */
  cost: number;
  /** MW of capacity this node adds to the grid when purchased */
  capacityGain: number;
  /** Environmental score modifier (positive = improvement) */
  envImpact: number;
  /** IDs of nodes that must be purchased before this one unlocks */
  prerequisites: string[];
  /** Earliest year this node becomes researchable */
  minYear: number;
}

/**
 * 40-node tech tree across three branches. Costs are in billions USD
 * before LCOE multipliers from the CSV lookup table are applied.
 *
 * Capacity values are calibrated so that the full tech tree covers
 * roughly 60% of end-game demand; the remainder must come from
 * grid expansion spending and workforce bonuses.
 */
export const TECH_TREE: TechNode[] = [
  // ═══════════════════════════════════════════════════════════
  //  FOSSIL FUELS (12 nodes)
  // ═══════════════════════════════════════════════════════════

  {
    id: "coal_basic",
    name: "Coal Power Plants",
    category: "fossil",
    description:
      "Pulverized coal boilers providing cheap baseload. The backbone of mid-century grids worldwide.",
    cost: 2.5,
    capacityGain: 8000,
    envImpact: -8,
    prerequisites: [],
    minYear: 1950,
  },
  {
    id: "coal_expansion",
    name: "Coal Mine Modernization",
    category: "fossil",
    description:
      "Longwall mining and rail logistics upgrades increase fuel throughput for existing plants.",
    cost: 1.8,
    capacityGain: 4000,
    envImpact: -5,
    prerequisites: ["coal_basic"],
    minYear: 1955,
  },
  {
    id: "oil_power",
    name: "Oil-Fired Generation",
    category: "fossil",
    description:
      "Flexible peaker plants burning petroleum distillates. Fast to build, volatile fuel costs.",
    cost: 3.0,
    capacityGain: 6000,
    envImpact: -6,
    prerequisites: ["coal_basic"],
    minYear: 1955,
  },
  {
    id: "petroleum_refinery",
    name: "Petroleum Refinery Upgrades",
    category: "fossil",
    description:
      "Catalytic cracking and desulfurization improve fuel quality and reduce particulate emissions.",
    cost: 2.2,
    capacityGain: 3000,
    envImpact: -3,
    prerequisites: ["oil_power"],
    minYear: 1960,
  },
  {
    id: "gas_turbine",
    name: "Natural Gas Turbines",
    category: "fossil",
    description:
      "Simple-cycle gas turbines for peaking demand. Half the CO2 of coal per MWh.",
    cost: 3.5,
    capacityGain: 7000,
    envImpact: -4,
    prerequisites: ["oil_power"],
    minYear: 1965,
  },
  {
    id: "supercritical_coal",
    name: "Supercritical Coal Boilers",
    category: "fossil",
    description:
      "Higher steam pressures increase thermal efficiency from 33% to 40%, cutting fuel use per MWh.",
    cost: 3.0,
    capacityGain: 6000,
    envImpact: -3,
    prerequisites: ["coal_expansion"],
    minYear: 1975,
  },
  {
    id: "natural_gas_cc",
    name: "Combined Cycle Gas Turbines",
    category: "fossil",
    description:
      "Waste heat from gas turbines drives a steam cycle. 60% thermal efficiency, fast ramp rates.",
    cost: 4.5,
    capacityGain: 10000,
    envImpact: -3,
    prerequisites: ["gas_turbine"],
    minYear: 1980,
  },
  {
    id: "ultra_supercritical",
    name: "Ultra-Supercritical Coal",
    category: "fossil",
    description:
      "700C steam temperatures push efficiency past 45%. Requires nickel superalloy boiler tubes.",
    cost: 4.0,
    capacityGain: 7000,
    envImpact: -2,
    prerequisites: ["supercritical_coal"],
    minYear: 1995,
  },
  {
    id: "lng_infrastructure",
    name: "LNG Import/Export Terminals",
    category: "fossil",
    description:
      "Liquefied natural gas shipping enables global gas trade, stabilizing domestic fuel prices.",
    cost: 5.0,
    capacityGain: 4000,
    envImpact: -2,
    prerequisites: ["natural_gas_cc"],
    minYear: 2000,
  },
  {
    id: "ccs_retrofit",
    name: "Carbon Capture & Storage",
    category: "fossil",
    description:
      "Post-combustion amine scrubbers capture 90% of CO2 from flue gas. Geological sequestration.",
    cost: 8.0,
    capacityGain: 0,
    envImpact: 12,
    prerequisites: ["natural_gas_cc", "ultra_supercritical"],
    minYear: 2005,
  },
  {
    id: "synfuel",
    name: "Synthetic Fuels (Fischer-Tropsch)",
    category: "fossil",
    description:
      "Captured CO2 + green hydrogen yields drop-in liquid fuels for aviation and shipping.",
    cost: 15.0,
    capacityGain: 3000,
    envImpact: 5,
    prerequisites: ["ccs_retrofit"],
    minYear: 2025,
  },
  {
    id: "direct_air_capture",
    name: "Direct Air Capture Plants",
    category: "fossil",
    description:
      "Industrial-scale atmospheric CO2 removal. Expensive but enables net-negative emissions.",
    cost: 18.0,
    capacityGain: 0,
    envImpact: 15,
    prerequisites: ["ccs_retrofit"],
    minYear: 2030,
  },

  // ═══════════════════════════════════════════════════════════
  //  RENEWABLES (14 nodes)
  // ═══════════════════════════════════════════════════════════

  {
    id: "hydro_basic",
    name: "Hydroelectric Dams",
    category: "renewable",
    description:
      "Large-scale impoundment dams on major rivers. Reliable baseload with reservoir storage.",
    cost: 4.0,
    capacityGain: 10000,
    envImpact: 3,
    prerequisites: [],
    minYear: 1950,
  },
  {
    id: "pumped_hydro",
    name: "Pumped Hydro Storage",
    category: "renewable",
    description:
      "Reversible turbines pump water uphill at night, release it during peak demand. Grid-scale storage.",
    cost: 3.5,
    capacityGain: 4000,
    envImpact: 2,
    prerequisites: ["hydro_basic"],
    minYear: 1960,
  },
  {
    id: "geothermal",
    name: "Geothermal Power Exploration",
    category: "renewable",
    description:
      "Deep drilling taps subterranean heat for 24/7 baseload. Limited to tectonically active regions.",
    cost: 3.0,
    capacityGain: 3000,
    envImpact: 4,
    prerequisites: ["hydro_basic"],
    minYear: 1970,
  },
  {
    id: "wind_onshore",
    name: "Onshore Wind Farms",
    category: "renewable",
    description:
      "Horizontal-axis turbine arrays on ridgelines and plains. Intermittent but increasingly cheap.",
    cost: 3.5,
    capacityGain: 6000,
    envImpact: 5,
    prerequisites: ["hydro_basic"],
    minYear: 1985,
  },
  {
    id: "solar_pv",
    name: "Solar Photovoltaic Arrays",
    category: "renewable",
    description:
      "Crystalline silicon panels in utility-scale farms. Capacity factor limited by daylight hours.",
    cost: 4.0,
    capacityGain: 5000,
    envImpact: 6,
    prerequisites: ["hydro_basic"],
    minYear: 1990,
  },
  {
    id: "csp",
    name: "Concentrated Solar Power",
    category: "renewable",
    description:
      "Parabolic troughs or tower receivers focus sunlight to generate steam. Molten salt stores heat.",
    cost: 5.0,
    capacityGain: 4000,
    envImpact: 5,
    prerequisites: ["solar_pv"],
    minYear: 1995,
  },
  {
    id: "wind_offshore",
    name: "Offshore Wind Installations",
    category: "renewable",
    description:
      "Fixed-bottom turbines in shallow coastal waters. Higher capacity factors than onshore sites.",
    cost: 6.0,
    capacityGain: 8000,
    envImpact: 6,
    prerequisites: ["wind_onshore"],
    minYear: 2005,
  },
  {
    id: "thin_film_solar",
    name: "Thin-Film Solar Cells",
    category: "renewable",
    description:
      "CdTe and CIGS films deposited on flexible substrates. Lower efficiency but far cheaper per watt.",
    cost: 4.5,
    capacityGain: 5000,
    envImpact: 5,
    prerequisites: ["solar_pv"],
    minYear: 2005,
  },
  {
    id: "grid_storage",
    name: "Grid-Scale Battery Storage",
    category: "renewable",
    description:
      "Lithium-ion and vanadium flow batteries smooth intermittent renewable output across hours.",
    cost: 5.5,
    capacityGain: 3000,
    envImpact: 4,
    prerequisites: ["solar_pv", "wind_onshore"],
    minYear: 2010,
  },
  {
    id: "floating_wind",
    name: "Floating Offshore Wind",
    category: "renewable",
    description:
      "Semi-submersible platforms deploy turbines in deep water far from shore. Vast untapped resource.",
    cost: 7.0,
    capacityGain: 10000,
    envImpact: 6,
    prerequisites: ["wind_offshore"],
    minYear: 2015,
  },
  {
    id: "perovskite_solar",
    name: "Perovskite Solar Cells",
    category: "renewable",
    description:
      "Tandem perovskite-silicon cells exceed 30% efficiency. Printable on roll-to-roll lines.",
    cost: 4.0,
    capacityGain: 8000,
    envImpact: 7,
    prerequisites: ["thin_film_solar"],
    minYear: 2020,
  },
  {
    id: "ocean_tidal",
    name: "Ocean Wave & Tidal Energy",
    category: "renewable",
    description:
      "Oscillating water columns and tidal stream turbines harvest predictable marine energy.",
    cost: 6.5,
    capacityGain: 4000,
    envImpact: 5,
    prerequisites: ["wind_offshore"],
    minYear: 2020,
  },
  {
    id: "solid_state_battery",
    name: "Solid-State Batteries",
    category: "renewable",
    description:
      "Ceramic electrolytes enable 2x energy density and non-flammable grid storage at scale.",
    cost: 11.0,
    capacityGain: 6000,
    envImpact: 5,
    prerequisites: ["grid_storage"],
    minYear: 2025,
  },
  {
    id: "green_hydrogen",
    name: "Green Hydrogen Electrolysis",
    category: "renewable",
    description:
      "PEM and alkaline electrolyzers convert surplus renewable electricity into storable hydrogen.",
    cost: 13.0,
    capacityGain: 7000,
    envImpact: 7,
    prerequisites: ["grid_storage"],
    minYear: 2025,
  },

  // ═══════════════════════════════════════════════════════════
  //  ADVANCED NUCLEAR (14 nodes)
  // ═══════════════════════════════════════════════════════════

  {
    id: "fission_gen2",
    name: "Gen II Fission Reactors",
    category: "nuclear",
    description:
      "Pressurized water reactors (PWR) and boiling water reactors (BWR). The workhorses of the nuclear era.",
    cost: 8.0,
    capacityGain: 15000,
    envImpact: 2,
    prerequisites: [],
    minYear: 1960,
  },
  {
    id: "uranium_enrichment",
    name: "Uranium Enrichment Facilities",
    category: "nuclear",
    description:
      "Gas centrifuge cascades enrich U-235 from 0.7% to reactor-grade 3-5%. Dual-use technology.",
    cost: 5.0,
    capacityGain: 0,
    envImpact: 1,
    prerequisites: ["fission_gen2"],
    minYear: 1960,
  },
  {
    id: "radiation_detection",
    name: "Advanced Radiation Detection",
    category: "nuclear",
    description:
      "High-purity germanium detectors and real-time dosimetry networks improve plant safety margins.",
    cost: 2.5,
    capacityGain: 0,
    envImpact: 3,
    prerequisites: ["fission_gen2"],
    minYear: 1975,
  },
  {
    id: "breeder_reactor",
    name: "Breeder Reactor Research",
    category: "nuclear",
    description:
      "Fast-neutron reactors breed Pu-239 from U-238, multiplying fuel reserves 60x. Sodium-cooled designs.",
    cost: 7.0,
    capacityGain: 6000,
    envImpact: 2,
    prerequisites: ["uranium_enrichment"],
    minYear: 1970,
  },
  {
    id: "waste_processing",
    name: "Nuclear Waste Reprocessing",
    category: "nuclear",
    description:
      "PUREX process separates fission products from spent fuel, recovering reusable uranium and plutonium.",
    cost: 6.0,
    capacityGain: 0,
    envImpact: 5,
    prerequisites: ["uranium_enrichment"],
    minYear: 1985,
  },
  {
    id: "fission_gen3",
    name: "Gen III Reactor Designs",
    category: "nuclear",
    description:
      "Standardized designs (AP600, EPR) with improved fuel utilization and 60-year operational lifetimes.",
    cost: 9.0,
    capacityGain: 18000,
    envImpact: 4,
    prerequisites: ["radiation_detection"],
    minYear: 1990,
  },
  {
    id: "gen3_plus",
    name: "Gen III+ Passive Safety Systems",
    category: "nuclear",
    description:
      "Gravity-driven cooling and core catchers eliminate active safety systems. Walk-away safe designs.",
    cost: 10.0,
    capacityGain: 20000,
    envImpact: 5,
    prerequisites: ["fission_gen3", "waste_processing"],
    minYear: 2000,
  },
  {
    id: "smr",
    name: "Small Modular Reactors",
    category: "nuclear",
    description:
      "Factory-fabricated 50-300 MWe units shipped by rail. Modular deployment cuts financing risk.",
    cost: 7.0,
    capacityGain: 8000,
    envImpact: 5,
    prerequisites: ["gen3_plus"],
    minYear: 2015,
  },
  {
    id: "thorium_cycle",
    name: "Thorium Fuel Cycle Reactors",
    category: "nuclear",
    description:
      "Molten salt reactors bred on Th-232/U-233 cycle. Abundant fuel, minimal long-lived waste.",
    cost: 9.0,
    capacityGain: 12000,
    envImpact: 6,
    prerequisites: ["breeder_reactor", "gen3_plus"],
    minYear: 2020,
  },
  {
    id: "advanced_fuel",
    name: "Advanced Fuel Fabrication",
    category: "nuclear",
    description:
      "TRISO particle fuels and accident-tolerant cladding survive 1800C without melting.",
    cost: 8.0,
    capacityGain: 4000,
    envImpact: 4,
    prerequisites: ["thorium_cycle", "smr"],
    minYear: 2025,
  },
  {
    id: "mhd_gen",
    name: "Magnetohydrodynamic Generator",
    category: "nuclear",
    description:
      "Ionized plasma flows through a magnetic field, generating electricity with no moving parts. 60%+ efficiency.",
    cost: 17.0,
    capacityGain: 14000,
    envImpact: 6,
    prerequisites: ["advanced_fuel"],
    minYear: 2030,
  },
  {
    id: "tokamak_research",
    name: "Tokamak Plasma Research",
    category: "nuclear",
    description:
      "Superconducting magnet tokamaks achieve sustained plasma confinement. Q>10 demonstrated.",
    cost: 22.0,
    capacityGain: 0,
    envImpact: 3,
    prerequisites: ["smr"],
    minYear: 2025,
  },
  {
    id: "stellarator",
    name: "Stellarator Reactor Design",
    category: "nuclear",
    description:
      "Twisted magnetic geometry eliminates plasma disruptions. Steady-state operation without current drive.",
    cost: 26.0,
    capacityGain: 10000,
    envImpact: 8,
    prerequisites: ["tokamak_research"],
    minYear: 2035,
  },
  {
    id: "fusion_commercial",
    name: "Commercial Fusion Power",
    category: "nuclear",
    description:
      "Deuterium-tritium burning power plants deliver gigawatts of clean baseload. The endgame of energy.",
    cost: 75.0,
    capacityGain: 30000,
    envImpact: 10,
    prerequisites: ["stellarator", "mhd_gen"],
    minYear: 2042,
  },
];

/**
 * Determine the display status of a tech node given the current game state.
 */
export function getNodeStatus(
  node: TechNode,
  purchasedIds: Set<string>,
  currentYear: number,
  lockedCategories: Set<TechCategory>
): NodeStatus {
  if (purchasedIds.has(node.id)) return "purchased";

  if (lockedCategories.has(node.category)) return "locked";
  if (currentYear < node.minYear) return "locked";
  if (!node.prerequisites.every((p) => purchasedIds.has(p))) return "locked";

  return "available";
}

/**
 * Grid reliability factor based on tech category diversity.
 * Monoculture grids are less reliable: intermittency, fuel supply risk,
 * or regulatory concentration all reduce effective capacity.
 *   3 categories → 1.0 (full reliability)
 *   2 categories → 0.90
 *   1 category  → 0.75
 */
export function getGridDiversityFactor(purchasedTechIds: string[]): number {
  const categories = new Set<TechCategory>();
  for (const id of purchasedTechIds) {
    const node = TECH_TREE.find((n) => n.id === id);
    if (node) categories.add(node.category);
  }
  if (categories.size >= 3) return 1.0;
  if (categories.size === 2) return 0.85;
  if (categories.size === 1) return 0.65;
  return 0.5;
}

/**
 * Apply the LCOE cost multiplier to a node's base cost (in $B).
 * Returns cost rounded to one decimal place.
 */
export function getEffectiveCost(
  node: TechNode,
  costMultiplier: number
): number {
  return Math.round(node.cost * costMultiplier * 10) / 10;
}
