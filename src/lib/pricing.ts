/**
 * Pricing engine for TourSet.
 * All final numbers must be recomputed on the server with this module -
 * the browser preview is indicative only.
 */

export type CostingItemInput = {
  quantity: number;
  cost: number;
  unitPrice: number;
};

export type CostingConfig = {
  marginType: string; // PERCENT | FIXED
  marginValue: number;
  discountAmount: number;
  taxPercent: number;
  seasonSurchargePercent?: number;
  extraSupplierCost?: number; // rooms, child/infant charges, vehicle blocks…
};

export type CostingResult = {
  supplierCost: number;
  marginAmount: number;
  seasonSurcharge: number;
  discountAmount: number;
  taxableBase: number;
  taxAmount: number;
  sellingPrice: number;
  itemSellingTotal: number;
  marginPercentOfCost: number;
};

function toInt(value: number) {
  return Math.round(Number.isFinite(value) ? value : 0);
}

export function calculateCosting(
  items: CostingItemInput[],
  config: CostingConfig,
): CostingResult {
  const supplierCost =
    items.reduce((sum, item) => sum + toInt(item.quantity * item.cost), 0) +
    Math.max(0, toInt(config.extraSupplierCost ?? 0));
  const itemSellingTotal = items.reduce((sum, item) => sum + toInt(item.quantity * item.unitPrice), 0);

  const marginAmount =
    config.marginType === "FIXED"
      ? Math.max(0, toInt(config.marginValue))
      : toInt((supplierCost * Math.max(0, config.marginValue)) / 100);

  const seasonSurcharge = toInt(
    ((supplierCost + marginAmount) * Math.max(0, config.seasonSurchargePercent ?? 0)) / 100,
  );

  const discountAmount = Math.max(0, toInt(config.discountAmount));
  const taxableBase = Math.max(
    0,
    supplierCost + marginAmount + seasonSurcharge - discountAmount,
  );
  const taxAmount = toInt((taxableBase * Math.max(0, config.taxPercent)) / 100);
  const sellingPrice = taxableBase + taxAmount;

  return {
    supplierCost,
    marginAmount,
    seasonSurcharge,
    discountAmount,
    taxableBase,
    taxAmount,
    sellingPrice,
    itemSellingTotal,
    marginPercentOfCost: supplierCost > 0 ? toInt((marginAmount / supplierCost) * 100) : 0,
  };
}

export function perPersonPrice(sellingPrice: number, adults: number, children: number) {
  const chargeable = Math.max(1, adults + children);
  return toInt(sellingPrice / chargeable);
}

export type VehicleRuleLike = {
  id?: string;
  minPax: number;
  maxPax: number;
  vehicleName: string;
  capacity: number;
  luggage?: string | null;
  active: boolean;
  sortOrder: number;
};

export const DEFAULT_VEHICLE_RULES: VehicleRuleLike[] = [
  { minPax: 1, maxPax: 3, vehicleName: "Sedan (4 seater)", capacity: 4, luggage: "2 bags", active: true, sortOrder: 1 },
  { minPax: 4, maxPax: 4, vehicleName: "Sedan / SUV", capacity: 4, luggage: "2-3 bags", active: true, sortOrder: 2 },
  { minPax: 5, maxPax: 7, vehicleName: "7-seater SUV", capacity: 7, luggage: "4 bags", active: true, sortOrder: 3 },
  { minPax: 8, maxPax: 12, vehicleName: "Tempo Traveller", capacity: 12, luggage: "10 bags", active: true, sortOrder: 4 },
  { minPax: 13, maxPax: 17, vehicleName: "Large Tempo Traveller", capacity: 17, luggage: "14 bags", active: true, sortOrder: 5 },
  { minPax: 18, maxPax: 99, vehicleName: "Multiple vehicles / Bus", capacity: 45, luggage: "As needed", active: true, sortOrder: 6 },
];

export function suggestVehicle(pax: number, rules: VehicleRuleLike[]) {
  const active = [...rules]
    .filter((rule) => rule.active)
    .sort((a, b) => a.minPax - b.minPax || a.sortOrder - b.sortOrder);

  const exact = active.find((rule) => pax >= rule.minPax && pax <= rule.maxPax);
  if (exact) {
    return { vehicles: [exact.vehicleName], label: exact.vehicleName, count: 1 };
  }

  const largest = [...active].sort((a, b) => b.capacity - a.capacity)[0];
  if (!largest) {
    return { vehicles: [], label: "No vehicle rule configured", count: 0 };
  }

  const count = Math.max(1, Math.ceil(pax / Math.max(1, largest.capacity)));
  return {
    vehicles: Array(count).fill(largest.vehicleName),
    label: `${count} × ${largest.vehicleName}`,
    count,
  };
}

export type SeasonLike = {
  startDate: Date;
  endDate: Date;
  surchargePercent: number;
  active: boolean;
};

export function seasonSurchargePercentFor(date: Date | null | undefined, seasons: SeasonLike[]) {
  if (!date) return 0;
  return seasons
    .filter((season) => season.active && date >= season.startDate && date <= season.endDate)
    .reduce((sum, season) => sum + Math.max(0, season.surchargePercent), 0);
}

export type RoomLineInput = {
  rooms: number;
  nights: number;
  ratePerNight: number;
  extraBeds?: number;
  extraBedRate?: number;
};

/** Room rate × rooms × nights + extra beds. All values come from admin input. */
export function calculateRoomCost(lines: RoomLineInput[]) {
  return lines.reduce(
    (sum, line) =>
      sum +
      Math.max(0, toInt(line.rooms)) *
        Math.max(0, toInt(line.nights)) *
        Math.max(0, toInt(line.ratePerNight)) +
      Math.max(0, toInt(line.extraBeds ?? 0)) * Math.max(0, toInt(line.extraBedRate ?? 0)),
    0,
  );
}

export type PaxRuleLike = {
  id?: string;
  name: string;
  minAge: number;
  maxAge: number;
  chargePercent: number;
  active: boolean;
  sortOrder: number;
};

export const DEFAULT_PAX_RULES: PaxRuleLike[] = [
  { name: "Adult", minAge: 12, maxAge: 99, chargePercent: 100, active: true, sortOrder: 1 },
  { name: "Child", minAge: 2, maxAge: 11, chargePercent: 50, active: true, sortOrder: 2 },
  { name: "Infant", minAge: 0, maxAge: 1, chargePercent: 10, active: true, sortOrder: 3 },
];

export function resolvePaxRule(age: number, rules: PaxRuleLike[]) {
  return (
    [...rules]
      .filter((rule) => rule.active)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.minAge - b.minAge)
      .find((rule) => age >= rule.minAge && age <= rule.maxAge) ?? null
  );
}

/**
 * Child and infant charges as a percentage of the adult rate.
 * Age bands and percentages are configured by the admin (PaxRule).
 */
export function calculatePaxCharges({
  adultRate,
  childAges,
  infants,
  rules,
}: {
  adultRate: number;
  childAges: number[];
  infants: number;
  rules: PaxRuleLike[];
}) {
  const base = Math.max(0, toInt(adultRate));

  const children = childAges.map((age) => {
    const rule = resolvePaxRule(age, rules);
    const percent = rule ? Math.max(0, rule.chargePercent) : 100;
    return {
      age,
      ruleName: rule?.name ?? "Unmatched",
      chargePercent: percent,
      amount: toInt((base * percent) / 100),
    };
  });

  const infantRule = resolvePaxRule(0, rules);
  const infantPercent = infantRule ? Math.max(0, infantRule.chargePercent) : 0;
  const infantAmount = toInt((base * infantPercent) / 100) * Math.max(0, infants);
  const childTotal = children.reduce((sum, child) => sum + child.amount, 0);

  return {
    children,
    infantPercent,
    infantAmount,
    childTotal,
    total: childTotal + infantAmount,
  };
}

/** How many vehicles are needed for the group given a vehicle capacity. */
export function vehicleCount(pax: number, capacity: number) {
  if (capacity <= 0) return 1;
  return Math.max(1, Math.ceil(Math.max(1, pax) / capacity));
}
