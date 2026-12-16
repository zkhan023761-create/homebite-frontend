export const COST_DISCLAIMER = "Deposit, electricity, transport and personal expenses may be extra.";

export function monthlyTotal({
  rent,
  mealPrice,
  mealsPerDay,
  days,
}: {
  rent: number;
  mealPrice: number;
  mealsPerDay: number;
  days: number;
}): number {
  return Math.round(Number(rent || 0) + Number(mealPrice || 0) * Number(mealsPerDay || 0) * Number(days || 0));
}

export function formatRupees(amount: number | string | undefined | null): string {
  const num = Number(amount || 0);
  return `₹${new Intl.NumberFormat("en-IN").format(Math.round(num))}`;
}
