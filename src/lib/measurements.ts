// SPDX-License-Identifier: Apache-2.0
// UK fluid ounces. Preserve counts, spoon measures and free text as entered.
const ounce = 28.349523125;
const fluidOunce = 28.4130625;
const imperial: Record<string, [number, string]> = {
  g: [1 / ounce, "oz"],
  kg: [1000 / (16 * ounce), "lb"],
  mg: [1 / (1000 * ounce), "oz"],
  ml: [1 / fluidOunce, "fl oz"],
  l: [1000 / fluidOunce, "fl oz"],
};
const metric: Record<string, [number, string]> = {
  oz: [ounce, "g"],
  lb: [16 * ounce, "g"],
  "fl oz": [fluidOunce, "ml"],
};
export function measurement(
  quantity: string | null,
  unit: string | null,
  system: "metric" | "imperial" | null,
) {
  const original = [quantity, unit].filter(Boolean).join(" ");
  if (!system || !quantity || !unit) return original;
  const table = system === "imperial" ? imperial : metric;
  const key = unit.toLowerCase();
  if (!Object.hasOwn(table, key)) return original;
  const [factor, label] = table[key];
  const fraction = /^(?:(\d+) )?(\d+)\/(\d+)$/.exec(quantity);
  const amount = fraction
    ? Number(fraction[1] ?? 0) + Number(fraction[2]) / Number(fraction[3])
    : Number(quantity.replace(",", "."));
  if (!Number.isFinite(amount) || amount <= 0) return original;
  const converted = amount * factor;
  return (
    Number(converted < 0.1 ? converted.toPrecision(3) : converted.toFixed(2)) +
    " " +
    label
  );
}
