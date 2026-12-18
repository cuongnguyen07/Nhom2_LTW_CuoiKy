export const ELECTRICITY_TIER_LIMITS = [50, 100, 200, 400, 700, Infinity];

const DEFAULT_TIER_RATES = [1678, 1734, 2014, 2536, 2834, 2927];

const parseTierRates = () => {
  if (!process.env.ELECTRICITY_TIER_RATES) {
    return DEFAULT_TIER_RATES;
  }

  try {
    const rates = JSON.parse(process.env.ELECTRICITY_TIER_RATES);
    if (
      Array.isArray(rates) &&
      rates.length === 6 &&
      rates.every((rate) => Number.isFinite(Number(rate)) && Number(rate) >= 0)
    ) {
      return rates.map(Number);
    }
  } catch {
    // Fall back to the default tariff when the environment value is invalid.
  }

  return DEFAULT_TIER_RATES;
};

export const ELECTRICITY_TIER_RATES = parseTierRates();

export const ELECTRICITY_TIERS = ELECTRICITY_TIER_LIMITS.map((limit, index) => ({
  tier: index + 1,
  limit,
  rate: ELECTRICITY_TIER_RATES[index],
}));

export const calculateTieredElectricityFee = (usage) => {
  const consumption = Number(usage);
  if (!Number.isFinite(consumption) || consumption < 0) {
    return { total: 0, breakdown: [] };
  }

  let remaining = consumption;
  let previousLimit = 0;
  let total = 0;
  const breakdown = [];

  ELECTRICITY_TIERS.forEach((item) => {
    if (remaining <= 0) return;

    const tierCapacity =
      item.limit === Infinity ? remaining : item.limit - previousLimit;
    const quantity = Math.min(remaining, tierCapacity);
    const amount = quantity * item.rate;

    if (quantity > 0) {
      breakdown.push({
        tier: item.tier,
        quantity,
        rate: item.rate,
        amount: Math.round(amount * 100) / 100,
      });
      total += amount;
      remaining -= quantity;
    }

    previousLimit = item.limit === Infinity ? previousLimit : item.limit;
  });

  return {
    total: Math.round(total * 100) / 100,
    breakdown,
  };
};
