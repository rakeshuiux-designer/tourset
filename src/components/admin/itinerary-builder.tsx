"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { ArrowDown, ArrowUp, Car, Plus, ShieldCheck, Trash2, Wallet } from "lucide-react";
import { saveItineraryAction, type ActionState } from "@/app/admin/enquiries/actions";
import { calculatePaxCharges, calculateRoomCost, type PaxRuleLike } from "@/lib/pricing";
import { formatINR } from "@/lib/utils";

export type BuilderDay = {
  dayNumber: number;
  title: string;
  description: string | null;
  breakfast: boolean;
  lunch: boolean;
  dinner: boolean;
  hotelName: string | null;
  hotelCategory: string | null;
  vehicle: string | null;
  guide: string | null;
  places: string | null;
  overnightStay: string | null;
};

export type BuilderItem = {
  type: string;
  description: string;
  quantity: number;
  cost: number;
  unitPrice: number;
  coveredByRoom: boolean;
};

export type BuilderRoom = {
  roomType: string;
  occupancy: string | null;
  rooms: number;
  nights: number;
  ratePerNight: number;
  extraBeds: number;
  extraBedRate: number;
  mealPlan: string | null;
  mealIncluded: boolean;
  notes: string | null;
};

export type ItineraryInput = {
  id: string;
  enquiryId: string;
  title: string;
  versionName: string;
  validUntil: string | null;
  notes: string | null;
  terms: string | null;
  days: BuilderDay[];
  items: BuilderItem[];
  marginType: string;
  marginValue: number;
  discountAmount: number;
  taxPercent: number;
  vehicleType: string | null;
  paxAdults: number;
  paxChildren: number;
  rooms: number;
  adultRate: number;
  childAges: string | null;
  infants: number;
  vehicleCount: number;
  vehicleRate: number;
  roomLines: BuilderRoom[];
};

const initialState: ActionState = {};

const ITEM_TYPES = ["HOTEL", "TRANSPORT", "MEAL", "GUIDE", "ACTIVITY", "TICKET", "OTHER"];

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary" disabled={pending}>
      {pending ? "Saving…" : "Save itinerary"}
    </button>
  );
}

function emptyDay(index: number): BuilderDay {
  return {
    dayNumber: index + 1,
    title: "",
    description: "",
    breakfast: false,
    lunch: false,
    dinner: false,
    hotelName: "",
    hotelCategory: "",
    vehicle: "",
    guide: "",
    places: "",
    overnightStay: "",
  };
}

function SummaryRow({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className={`flex justify-between ${strong ? "font-bold" : ""}`}>
      <span>{label}</span>
      <span>{formatINR(value)}</span>
    </div>
  );
}

export function ItineraryBuilder({
  itinerary,
  vehicleOptions,
  suggestedVehicle,
  seasonSurchargePercent,
  paxRules,
}: {
  itinerary: ItineraryInput;
  vehicleOptions: string[];
  suggestedVehicle: string;
  seasonSurchargePercent: number;
  paxRules: PaxRuleLike[];
}) {
  const [state, formAction] = useActionState(saveItineraryAction, initialState);
  const [days, setDays] = useState<BuilderDay[]>(
    itinerary.days.length ? itinerary.days : [emptyDay(0)],
  );
  const [items, setItems] = useState<BuilderItem[]>(itinerary.items);
  const [marginType, setMarginType] = useState(itinerary.marginType || "PERCENT");
  const [marginValue, setMarginValue] = useState(itinerary.marginValue);
  const [discountAmount, setDiscountAmount] = useState(itinerary.discountAmount);
  const [taxPercent, setTaxPercent] = useState(itinerary.taxPercent);
  const [vehicleType, setVehicleType] = useState(itinerary.vehicleType ?? suggestedVehicle);
  const [vehicleCount, setVehicleCount] = useState(itinerary.vehicleCount);
  const [vehicleRate, setVehicleRate] = useState(itinerary.vehicleRate);
  const [adultRate, setAdultRate] = useState(itinerary.adultRate);
  const [childAges, setChildAges] = useState(itinerary.childAges ?? "");
  const [infants, setInfants] = useState(itinerary.infants);
  const [roomLines, setRoomLines] = useState<BuilderRoom[]>(itinerary.roomLines);

  const childAgeList = childAges
    .split(",")
    .map((value) => Number(value.trim()))
    .filter((value) => Number.isFinite(value) && value >= 0);
  const roomCost = calculateRoomCost(roomLines);
  const paxCharges = calculatePaxCharges({
    adultRate,
    childAges: childAgeList,
    infants,
    rules: paxRules,
  });
  const mealWarning =
    roomLines.some((room) => room.mealIncluded) &&
    items.some((item) => item.type === "MEAL" && !item.coveredByRoom);

  const costableItems = items.filter((item) => !item.coveredByRoom);
  const itemsCost = costableItems.reduce(
    (sum, item) => sum + Math.round((item.quantity || 0) * (item.cost || 0)),
    0,
  );
  const vehicleCost = vehicleCount * vehicleRate;
  const supplierCost = itemsCost + roomCost + paxCharges.total + vehicleCost;
  const marginAmount =
    marginType === "FIXED"
      ? Math.max(0, Math.round(marginValue))
      : Math.round((supplierCost * Math.max(0, marginValue)) / 100);
  const seasonAmount = Math.round(((supplierCost + marginAmount) * seasonSurchargePercent) / 100);
  const discount = Math.max(0, Math.round(discountAmount));
  const taxableBase = Math.max(0, supplierCost + marginAmount + seasonAmount - discount);
  const taxAmount = Math.round((taxableBase * Math.max(0, taxPercent)) / 100);
  const sellingPrice = taxableBase + taxAmount;
  const perPerson = Math.round(sellingPrice / Math.max(1, itinerary.paxAdults + itinerary.paxChildren));

  const vehicleChoices = Array.from(new Set([vehicleType, ...vehicleOptions])).filter(Boolean);

  function updateDay(index: number, patch: Partial<BuilderDay>) {
    setDays((current) => current.map((day, i) => (i === index ? { ...day, ...patch } : day)));
  }

  function moveDay(index: number, direction: -1 | 1) {
    setDays((current) => {
      const next = [...current];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function updateItem(index: number, patch: Partial<BuilderItem>) {
    setItems((current) => current.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function updateRoom(index: number, patch: Partial<BuilderRoom>) {
    setRoomLines((current) => current.map((room, i) => (i === index ? { ...room, ...patch } : room)));
  }

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="id" value={itinerary.id} />
      <input type="hidden" name="enquiryId" value={itinerary.enquiryId} />
      <input type="hidden" name="days" value={JSON.stringify(days)} />
      <input type="hidden" name="items" value={JSON.stringify(items)} />
      <input type="hidden" name="marginType" value={marginType} />
      <input type="hidden" name="marginValue" value={marginValue} />
      <input type="hidden" name="discountAmount" value={discountAmount} />
      <input type="hidden" name="taxPercent" value={taxPercent} />
      <input type="hidden" name="vehicleType" value={vehicleType} />
      <input type="hidden" name="vehicleCount" value={vehicleCount} />
      <input type="hidden" name="vehicleRate" value={vehicleRate} />
      <input type="hidden" name="adultRate" value={adultRate} />
      <input type="hidden" name="childAges" value={childAges} />
      <input type="hidden" name="infants" value={infants} />
      <input type="hidden" name="rooms" value={JSON.stringify(roomLines)} />

      {state.error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700" role="status">
          {state.success}
        </p>
      ) : null}

      <section className="card p-5">
        <h2 className="font-semibold text-slate-900">Quote details</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="title" className="label">
              Itinerary title *
            </label>
            <input id="title" name="title" required defaultValue={itinerary.title} className="input" />
          </div>
          <div>
            <label htmlFor="versionName" className="label">
              Version
            </label>
            <select id="versionName" name="versionName" defaultValue={itinerary.versionName} className="input">
              {["Budget", "Standard", "Premium", "Luxury", "Custom"].map((version) => (
                <option key={version}>{version}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="validUntil" className="label">
              Quote valid until
            </label>
            <input
              id="validUntil"
              name="validUntil"
              type="date"
              defaultValue={itinerary.validUntil ?? ""}
              className="input"
            />
          </div>
        </div>
      </section>

      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-slate-900">Vehicle & costing</h2>
          <span className="text-xs text-slate-500">
            {itinerary.paxAdults} adults
            {itinerary.paxChildren ? `, ${itinerary.paxChildren} children` : ""} · {itinerary.rooms} room
            {itinerary.rooms === 1 ? "" : "s"}
          </span>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="vehicleType" className="label">
              Vehicle allocation
            </label>
            <select
              id="vehicleType"
              value={vehicleType}
              onChange={(event) => setVehicleType(event.target.value)}
              className="input"
            >
              {vehicleChoices.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
              <Car size={12} aria-hidden /> Suggested: {suggestedVehicle}
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="vehicleCount" className="label">Vehicles</label>
                <input
                  id="vehicleCount"
                  type="number"
                  min={1}
                  max={50}
                  value={vehicleCount}
                  onChange={(event) => setVehicleCount(Math.max(1, Number(event.target.value) || 1))}
                  className="input"
                />
              </div>
              <div>
                <label htmlFor="vehicleRate" className="label">Rate / vehicle (₹)</label>
                <input
                  id="vehicleRate"
                  type="number"
                  min={0}
                  value={vehicleRate}
                  onChange={(event) => setVehicleRate(Number(event.target.value) || 0)}
                  className="input"
                />
              </div>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Vehicle cost: <strong>{formatINR(vehicleCost)}</strong> ({vehicleCount} × {formatINR(vehicleRate)})
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="marginType" className="label">
                Margin type
              </label>
              <select
                id="marginType"
                value={marginType}
                onChange={(event) => setMarginType(event.target.value)}
                className="input"
              >
                <option value="PERCENT">Percentage</option>
                <option value="FIXED">Fixed amount</option>
              </select>
            </div>
            <div>
              <label htmlFor="marginValue" className="label">
                Margin {marginType === "PERCENT" ? "(%)" : "(₹)"}
              </label>
              <input
                id="marginValue"
                type="number"
                min={0}
                value={marginValue}
                onChange={(event) => setMarginValue(Number(event.target.value) || 0)}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="discountAmount" className="label">
                Discount (₹)
              </label>
              <input
                id="discountAmount"
                type="number"
                min={0}
                value={discountAmount}
                onChange={(event) => setDiscountAmount(Number(event.target.value) || 0)}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="taxPercent" className="label">
                Tax / GST (%)
              </label>
              <input
                id="taxPercent"
                type="number"
                min={0}
                max={50}
                value={taxPercent}
                onChange={(event) => setTaxPercent(Number(event.target.value) || 0)}
                className="input"
              />
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide">
              <Wallet size={13} aria-hidden /> Internal (not shared)
            </p>
            <div className="mt-2 space-y-1">
              <SummaryRow label="Hotels & services" value={itemsCost} />
              <SummaryRow label="Rooms" value={roomCost} />
              <SummaryRow label="Child / infant charges" value={paxCharges.total} />
              <SummaryRow label={`Vehicles (${vehicleCount} × ${formatINR(vehicleRate)})`} value={vehicleCost} />
              <div className="border-t border-amber-200 pt-1">
                <SummaryRow label="Supplier cost" value={supplierCost} strong />
              </div>
              <SummaryRow label="TourSet margin" value={marginAmount} />
              {seasonSurchargePercent > 0 ? (
                <SummaryRow label={`Season surcharge (${seasonSurchargePercent}%)`} value={seasonAmount} />
              ) : null}
              <div className="border-t border-amber-200 pt-1">
                <SummaryRow label="Cost + margin" value={supplierCost + marginAmount + seasonAmount} strong />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide">
              <ShieldCheck size={13} aria-hidden /> Customer price
            </p>
            <div className="mt-2 space-y-1">
              <SummaryRow label="Discount" value={-discount} />
              <SummaryRow label="Taxable value" value={taxableBase} />
              <SummaryRow label={`Tax (${taxPercent}%)`} value={taxAmount} />
              <div className="border-t border-emerald-200 pt-1">
                <SummaryRow label="Selling price" value={sellingPrice} strong />
              </div>
              <p className="text-xs">
                Per person: <strong>{formatINR(perPerson)}</strong>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="card p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Day-wise plan</h2>
          <button
            type="button"
            onClick={() => setDays((current) => [...current, emptyDay(current.length)])}
            className="btn-outline px-3 py-2 text-xs"
          >
            <Plus size={14} aria-hidden /> Add day
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {days.map((day, index) => (
            <div key={index} className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-800">Day {index + 1}</p>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => moveDay(index, -1)} className="btn-ghost p-1.5" aria-label="Move up">
                    <ArrowUp size={15} aria-hidden />
                  </button>
                  <button type="button" onClick={() => moveDay(index, 1)} className="btn-ghost p-1.5" aria-label="Move down">
                    <ArrowDown size={15} aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDays((current) => current.filter((_, i) => i !== index))}
                    className="btn-ghost p-1.5 text-red-600 hover:bg-red-50"
                    aria-label="Remove day"
                  >
                    <Trash2 size={15} aria-hidden />
                  </button>
                </div>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="label">Day title *</label>
                  <input
                    value={day.title}
                    onChange={(event) => updateDay(index, { title: event.target.value })}
                    className="input"
                    placeholder="Arrival in Srinagar"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Description</label>
                  <textarea
                    value={day.description ?? ""}
                    onChange={(event) => updateDay(index, { description: event.target.value })}
                    rows={2}
                    className="input"
                  />
                </div>
                <div className="sm:col-span-2 flex flex-wrap gap-4 text-sm text-slate-700">
                  {(
                    [
                      ["breakfast", "Breakfast"],
                      ["lunch", "Lunch"],
                      ["dinner", "Dinner"],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={day[key]}
                        onChange={(event) => updateDay(index, { [key]: event.target.checked })}
                        className="h-4 w-4"
                      />
                      {label}
                    </label>
                  ))}
                </div>
                <div>
                  <label className="label">Hotel</label>
                  <input
                    value={day.hotelName ?? ""}
                    onChange={(event) => updateDay(index, { hotelName: event.target.value })}
                    className="input"
                    placeholder="Hotel name"
                  />
                </div>
                <div>
                  <label className="label">Hotel category</label>
                  <input
                    value={day.hotelCategory ?? ""}
                    onChange={(event) => updateDay(index, { hotelCategory: event.target.value })}
                    className="input"
                    placeholder="4 Star or similar"
                  />
                </div>
                <div>
                  <label className="label">Vehicle</label>
                  <input
                    value={day.vehicle ?? ""}
                    onChange={(event) => updateDay(index, { vehicle: event.target.value })}
                    className="input"
                    placeholder="Innova / Tempo Traveller"
                  />
                </div>
                <div>
                  <label className="label">Guide</label>
                  <input
                    value={day.guide ?? ""}
                    onChange={(event) => updateDay(index, { guide: event.target.value })}
                    className="input"
                    placeholder="Local guide"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Places covered</label>
                  <input
                    value={day.places ?? ""}
                    onChange={(event) => updateDay(index, { places: event.target.value })}
                    className="input"
                    placeholder="Dal Lake, Shankaracharya Temple, Mughal gardens"
                  />
                </div>
                <div>
                  <label className="label">Overnight stay at</label>
                  <input
                    value={day.overnightStay ?? ""}
                    onChange={(event) => updateDay(index, { overnightStay: event.target.value })}
                    className="input"
                    placeholder="Srinagar"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card p-5">
        <h2 className="font-semibold text-slate-900">Rooms & travellers</h2>
        <p className="mt-1 text-xs text-slate-500">
          Room charges and age-based child/infant charges are added to the supplier cost. Age bands
          are configured in Pricing rules.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="adultRate" className="label">Adult base rate (₹)</label>
            <input
              id="adultRate"
              type="number"
              min={0}
              value={adultRate}
              onChange={(event) => setAdultRate(Number(event.target.value) || 0)}
              className="input"
            />
            <p className="mt-1 text-[10px] text-slate-500">
              Used to calculate child/infant percentages.
            </p>
          </div>
          <div>
            <label htmlFor="childAges" className="label">Children ages</label>
            <input
              id="childAges"
              value={childAges}
              onChange={(event) => setChildAges(event.target.value)}
              className="input"
              placeholder="4, 8"
            />
          </div>
          <div>
            <label htmlFor="infants" className="label">Infants</label>
            <input
              id="infants"
              type="number"
              min={0}
              value={infants}
              onChange={(event) => setInfants(Number(event.target.value) || 0)}
              className="input"
            />
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {roomLines.map((room, index) => (
            <div key={index} className="rounded-xl border border-slate-200 p-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-800">Room line {index + 1}</p>
                <button
                  type="button"
                  onClick={() => setRoomLines((current) => current.filter((_, i) => i !== index))}
                  className="btn-ghost p-1.5 text-red-600 hover:bg-red-50"
                  aria-label="Remove room line"
                >
                  <Trash2 size={15} aria-hidden />
                </button>
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-4">
                <div>
                  <label className="label">Room type</label>
                  <input
                    value={room.roomType}
                    onChange={(event) => updateRoom(index, { roomType: event.target.value })}
                    className="input"
                    placeholder="Deluxe / Houseboat"
                  />
                </div>
                <div>
                  <label className="label">Occupancy</label>
                  <input
                    value={room.occupancy ?? ""}
                    onChange={(event) => updateRoom(index, { occupancy: event.target.value })}
                    className="input"
                    placeholder="Double / Triple"
                  />
                </div>
                <div>
                  <label className="label">Rooms</label>
                  <input
                    type="number"
                    min={1}
                    value={room.rooms}
                    onChange={(event) => updateRoom(index, { rooms: Number(event.target.value) || 1 })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Nights</label>
                  <input
                    type="number"
                    min={1}
                    value={room.nights}
                    onChange={(event) => updateRoom(index, { nights: Number(event.target.value) || 1 })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Rate / night (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={room.ratePerNight}
                    onChange={(event) => updateRoom(index, { ratePerNight: Number(event.target.value) || 0 })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Extra beds</label>
                  <input
                    type="number"
                    min={0}
                    value={room.extraBeds}
                    onChange={(event) => updateRoom(index, { extraBeds: Number(event.target.value) || 0 })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Extra bed rate (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={room.extraBedRate}
                    onChange={(event) => updateRoom(index, { extraBedRate: Number(event.target.value) || 0 })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Meal plan</label>
                  <select
                    value={room.mealPlan ?? ""}
                    onChange={(event) => updateRoom(index, { mealPlan: event.target.value })}
                    className="input"
                  >
                    <option value="">None</option>
                    {["EP", "CP", "MAP", "AP", "CUSTOM"].map((plan) => (
                      <option key={plan}>{plan}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={room.mealIncluded}
                    onChange={(event) => updateRoom(index, { mealIncluded: event.target.checked })}
                    className="h-4 w-4"
                  />
                  Meals already included in this room rate
                </label>
                <span className="text-xs text-slate-500">
                  Line cost:{" "}
                  <strong>
                    {formatINR(room.rooms * room.nights * room.ratePerNight + room.extraBeds * room.extraBedRate)}
                  </strong>
                </span>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setRoomLines((current) => [
                ...current,
                {
                  roomType: "Deluxe",
                  occupancy: "Double",
                  rooms: 1,
                  nights: 1,
                  ratePerNight: 0,
                  extraBeds: 0,
                  extraBedRate: 0,
                  mealPlan: "",
                  mealIncluded: false,
                  notes: "",
                },
              ])
            }
            className="btn-outline px-3 py-2 text-xs"
          >
            <Plus size={14} aria-hidden /> Add room line
          </button>
        </div>

        <div className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
          <p className="font-semibold">Cost summary (internal)</p>
          <p className="mt-1">Rooms: {formatINR(roomCost)}</p>
          {paxCharges.children.length > 0 ? (
            <p>
              Children:{" "}
              {paxCharges.children
                .map((child) => `age ${child.age} → ${child.ruleName} ${child.chargePercent}% (${formatINR(child.amount)})`)
                .join(" · ")}
            </p>
          ) : null}
          {infants > 0 ? (
            <p>
              Infants ({infants}): {paxCharges.infantPercent}% → {formatINR(paxCharges.infantAmount)}
            </p>
          ) : null}
          <p className="mt-1 font-semibold">
            Total room + pax cost: {formatINR(roomCost + paxCharges.total)}
          </p>
        </div>

        {mealWarning ? (
          <p className="mt-2 rounded-lg bg-amber-100 px-3 py-2 text-xs text-amber-900">
            Meals are marked as included in a room rate, but meal items also exist in the price
            breakdown. Remove one to avoid double charging.
          </p>
        ) : null}
      </section>

      <section className="card p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Price breakdown</h2>
          <span className="text-sm font-bold text-slate-900">Selling: {formatINR(sellingPrice)}</span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Cost is your supplier price (confidential). Selling rate is what the customer is charged.
        </p>

        <div className="mt-4 space-y-2">
          {items.map((item, index) => (
            <div
              key={index}
              className="grid gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-[110px_1fr_60px_90px_90px_80px_36px]"
            >
              <select
                value={item.type}
                onChange={(event) => updateItem(index, { type: event.target.value })}
                className="input py-1.5 text-xs"
                aria-label="Item type"
              >
                {ITEM_TYPES.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
              <div className="flex flex-col gap-1">
                <input
                  value={item.description}
                  onChange={(event) => updateItem(index, { description: event.target.value })}
                  className="input py-1.5 text-xs"
                  placeholder="Hotel 4★ deluxe room, 3 nights"
                  aria-label="Item description"
                />
                {item.type === "MEAL" ? (
                  <label className="flex items-center gap-1 text-[10px] text-slate-500">
                    <input
                      type="checkbox"
                      checked={item.coveredByRoom}
                      onChange={(event) => updateItem(index, { coveredByRoom: event.target.checked })}
                      className="h-3 w-3"
                    />
                    Included in room rate (excluded from costing)
                  </label>
                ) : null}
              </div>
              <input
                type="number"
                min={1}
                value={item.quantity}
                onChange={(event) => updateItem(index, { quantity: Number(event.target.value) || 1 })}
                className="input py-1.5 text-xs"
                aria-label="Quantity"
              />
              <input
                type="number"
                min={0}
                value={item.cost}
                onChange={(event) => updateItem(index, { cost: Number(event.target.value) || 0 })}
                className="input py-1.5 text-xs"
                placeholder="Cost"
                aria-label="Supplier cost"
              />
              <input
                type="number"
                min={0}
                value={item.unitPrice}
                onChange={(event) => updateItem(index, { unitPrice: Number(event.target.value) || 0 })}
                className="input py-1.5 text-xs"
                placeholder="Sell rate"
                aria-label="Selling rate"
              />
              <span className="self-center text-xs font-semibold text-slate-700">
                {formatINR((item.quantity || 0) * (item.unitPrice || 0))}
              </span>
              <button
                type="button"
                onClick={() => setItems((current) => current.filter((_, i) => i !== index))}
                className="btn-ghost self-center p-1.5 text-red-600 hover:bg-red-50"
                aria-label="Remove item"
              >
                <Trash2 size={14} aria-hidden />
              </button>
            </div>
          ))}
          {items.length === 0 ? (
            <p className="text-sm text-slate-500">
              No price items yet. Add hotels, transport, meals and guide charges.
            </p>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() =>
            setItems((current) => [
              ...current,
              { type: "HOTEL", description: "", quantity: 1, cost: 0, unitPrice: 0, coveredByRoom: false },
            ])
          }
          className="btn-outline mt-3 px-3 py-2 text-xs"
        >
          <Plus size={14} aria-hidden /> Add price item
        </button>
      </section>

      <section className="card p-5">
        <h2 className="font-semibold text-slate-900">Notes & terms</h2>
        <div className="mt-4 grid gap-4">
          <div>
            <label htmlFor="notes" className="label">
              Internal notes (not printed)
            </label>
            <textarea id="notes" name="notes" rows={2} defaultValue={itinerary.notes ?? ""} className="input" />
          </div>
          <div>
            <label htmlFor="terms" className="label">
              Terms & conditions (printed on PDF)
            </label>
            <textarea id="terms" name="terms" rows={4} defaultValue={itinerary.terms ?? ""} className="input" />
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <SubmitButton />
      </div>
    </form>
  );
}
