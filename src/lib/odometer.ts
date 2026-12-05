/**
 * Resolves the next vehicle odometer value without regressing when backdated logs are added.
 */
export function resolveNextVehicleOdometer(
  currentVehicleKm: number | null,
  newReadingKm: number | null
): number | null {
  if (newReadingKm === null || !Number.isFinite(newReadingKm) || newReadingKm < 0) {
    return currentVehicleKm;
  }
  const rounded = Math.round(newReadingKm);
  if (currentVehicleKm === null || rounded > currentVehicleKm) {
    return rounded;
  }
  return currentVehicleKm;
}
