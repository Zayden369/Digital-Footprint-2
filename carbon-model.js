(function attachCarbonModel(root) {
  const factors = {
    regionKgPerKwh: {
      us: 0.39,
      eu: 0.25,
      india: 0.71,
      lowCarbon: 0.08
    },
    gasKgPerTherm: 5.3,
    carKgPerMile: 0.36,
    shortFlightTonnes: 0.25,
    longFlightTonnes: 1.1,
    dietTonnes: {
      meatDaily: 2.6,
      mixed: 2.0,
      pescatarian: 1.65,
      vegetarian: 1.35,
      vegan: 1.0
    },
    shoppingTonnes: {
      low: 1.0,
      average: 1.7,
      high: 2.6
    }
  };

  const labels = {
    electricity: "Home power",
    gas: "Heating",
    car: "Driving",
    flights: "Flights",
    diet: "Food",
    shopping: "Purchases"
  };

  const actionCatalog = [
    {
      id: "thermostat",
      category: "gas",
      title: "Tune heating and cooling",
      text: "Set a tighter schedule, seal drafty gaps, and lower heating demand during sleeping hours.",
      estimate: ({ totals }) => Math.min(totals.gas * 0.18, 0.9),
      condition: ({ totals }) => totals.gas > 0.35
    },
    {
      id: "greenPower",
      category: "electricity",
      title: "Switch to cleaner electricity",
      text: "Choose renewable supply where available or prioritize appliances that run when the grid is cleaner.",
      estimate: ({ totals, profile }) => profile.region === "lowCarbon" ? 0.1 : Math.min(totals.electricity * 0.55, 2.2),
      condition: ({ totals }) => totals.electricity > 0.5
    },
    {
      id: "driveLess",
      category: "car",
      title: "Replace two car trips each week",
      text: "Batch errands, carpool, bike, or use transit for the trips that are easiest to repeat.",
      estimate: ({ profile }) => Math.min(profile.carMiles * 52 * factors.carKgPerMile * 0.18 / 1000, 1.4),
      condition: ({ profile }) => profile.carMiles >= 45
    },
    {
      id: "efficientCar",
      category: "car",
      title: "Plan the next vehicle around efficiency",
      text: "If a car change is coming, compare lifetime fuel or charging emissions before purchase.",
      estimate: ({ totals }) => Math.min(totals.car * 0.35, 1.8),
      condition: ({ totals }) => totals.car > 1.4
    },
    {
      id: "flightSwap",
      category: "flights",
      title: "Swap one flight with a lower-carbon option",
      text: "Use rail for regional travel, combine trips, or choose one fewer long-distance flight this year.",
      estimate: ({ profile }) => profile.longFlights > 0 ? 1.1 : 0.25,
      condition: ({ profile }) => profile.shortFlights + profile.longFlights > 0
    },
    {
      id: "plantMeals",
      category: "diet",
      title: "Make three meals plant-forward each week",
      text: "Shift the highest-impact meals first: beef and lamb swaps usually matter more than small tweaks.",
      estimate: ({ profile }) => profile.diet === "vegan" ? 0.05 : profile.diet === "vegetarian" ? 0.15 : 0.45,
      condition: ({ profile }) => profile.diet !== "vegan"
    },
    {
      id: "buyLess",
      category: "shopping",
      title: "Create a 30-day pause list",
      text: "Delay nonessential purchases, buy durable replacements, and repair items that still work.",
      estimate: ({ totals }) => Math.min(totals.shopping * 0.22, 0.75),
      condition: ({ profile }) => profile.shopping !== "low"
    },
    {
      id: "homeAudit",
      category: "electricity",
      title: "Run a weekend home energy audit",
      text: "Find standby loads, improve lighting, clean filters, and target the appliances used every day.",
      estimate: ({ totals }) => Math.min(totals.electricity * 0.12, 0.45),
      condition: ({ totals }) => totals.electricity > 0.25
    }
  ];

  function normalizeProfile(profile) {
    return {
      household: positiveNumber(profile.household, 1),
      region: factors.regionKgPerKwh[profile.region] ? profile.region : "us",
      electricity: positiveNumber(profile.electricity, 0),
      gas: positiveNumber(profile.gas, 0),
      carMiles: positiveNumber(profile.carMiles, 0),
      shortFlights: positiveNumber(profile.shortFlights, 0),
      longFlights: positiveNumber(profile.longFlights, 0),
      diet: factors.dietTonnes[profile.diet] ? profile.diet : "mixed",
      shopping: factors.shoppingTonnes[profile.shopping] ? profile.shopping : "average"
    };
  }

  function positiveNumber(value, fallback) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.max(parsed, 0) : fallback;
  }

  function calculateFootprint(profile) {
    const normalized = normalizeProfile(profile);
    const household = Math.max(normalized.household, 1);
    const electricity = normalized.electricity * 12 * factors.regionKgPerKwh[normalized.region] / 1000 / household;
    const gas = normalized.gas * 12 * factors.gasKgPerTherm / 1000 / household;
    const car = normalized.carMiles * 52 * factors.carKgPerMile / 1000;
    const flights = normalized.shortFlights * factors.shortFlightTonnes + normalized.longFlights * factors.longFlightTonnes;
    const diet = factors.dietTonnes[normalized.diet];
    const shopping = factors.shoppingTonnes[normalized.shopping];
    const totals = { electricity, gas, car, flights, diet, shopping };
    const total = Object.values(totals).reduce((sum, item) => sum + item, 0);
    return { profile: normalized, totals, total };
  }

  function buildContext(profile, result) {
    const sorted = Object.entries(result.totals).sort((a, b) => b[1] - a[1]);
    const largest = sorted[0];
    const tags = [
      `${labels[largest[0]]} is your largest source`,
      profile.household > 1 ? "Home energy is shared per person" : "Single-person household",
      result.total > 12 ? "High-impact profile" : result.total > 6 ? "Moderate-impact profile" : "Low-impact profile"
    ];

    if (profile.longFlights > 0) tags.push("Long-haul travel detected");
    if (profile.carMiles < 40) tags.push("Low driving baseline");
    if (profile.diet === "vegan" || profile.diet === "vegetarian") tags.push("Lower-food footprint");
    return { largest, tags };
  }

  function rankActions(profile, result) {
    return actionCatalog
      .filter((action) => action.condition({ profile, totals: result.totals }))
      .map((action) => ({
        id: action.id,
        category: action.category,
        title: action.title,
        text: action.text,
        impact: Math.max(action.estimate({ profile, totals: result.totals }), 0)
      }))
      .sort((a, b) => b.impact - a.impact)
      .slice(0, 6);
  }

  function scoreFootprint(total) {
    if (total < 4) return { grade: "A", label: "Light footprint" };
    if (total < 7) return { grade: "B", label: "Below average" };
    if (total < 11) return { grade: "C", label: "Room to improve" };
    if (total < 16) return { grade: "D", label: "High footprint" };
    return { grade: "E", label: "Priority profile" };
  }

  function sumImpact(actions) {
    return actions.reduce((sum, action) => sum + action.impact, 0);
  }

  const model = {
    factors,
    labels,
    normalizeProfile,
    calculateFootprint,
    buildContext,
    rankActions,
    scoreFootprint,
    sumImpact
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = model;
  }

  root.CarbonModel = model;
})(typeof globalThis !== "undefined" ? globalThis : window);
