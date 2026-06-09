const test = require("node:test");
const assert = require("node:assert/strict");
const {
  calculateFootprint,
  buildContext,
  rankActions,
  scoreFootprint,
  normalizeProfile,
  sumImpact
} = require("../carbon-model");

const defaultProfile = {
  household: 2,
  region: "us",
  electricity: 650,
  gas: 42,
  carMiles: 145,
  shortFlights: 2,
  longFlights: 1,
  diet: "mixed",
  shopping: "average"
};

test("calculates yearly footprint by category", () => {
  const result = calculateFootprint(defaultProfile);

  assert.equal(result.totals.electricity.toFixed(3), "1.521");
  assert.equal(result.totals.gas.toFixed(3), "1.336");
  assert.equal(result.totals.car.toFixed(3), "2.714");
  assert.equal(result.totals.flights.toFixed(3), "1.600");
  assert.equal(result.totals.diet.toFixed(3), "2.000");
  assert.equal(result.totals.shopping.toFixed(3), "1.700");
  assert.equal(result.total.toFixed(3), "10.871");
});

test("normalizes invalid input into safe defaults", () => {
  const profile = normalizeProfile({
    household: -4,
    region: "unknown",
    electricity: "bad",
    gas: -1,
    carMiles: 12,
    shortFlights: undefined,
    longFlights: 1,
    diet: "unknown",
    shopping: "unknown"
  });

  assert.equal(profile.household, 0);
  assert.equal(profile.region, "us");
  assert.equal(profile.electricity, 0);
  assert.equal(profile.gas, 0);
  assert.equal(profile.diet, "mixed");
  assert.equal(profile.shopping, "average");
});

test("builds context from the largest emissions category", () => {
  const result = calculateFootprint({
    ...defaultProfile,
    longFlights: 4,
    carMiles: 10
  });
  const context = buildContext(result.profile, result);

  assert.deepEqual(context.largest, ["flights", result.totals.flights]);
  assert.ok(context.tags.includes("Flights is your largest source"));
  assert.ok(context.tags.includes("Long-haul travel detected"));
});

test("ranks actions by estimated impact and user context", () => {
  const result = calculateFootprint({
    ...defaultProfile,
    longFlights: 3,
    electricity: 1100
  });
  const actions = rankActions(result.profile, result);

  assert.equal(actions.length, 6);
  assert.equal(actions[0].id, "greenPower");
  assert.ok(actions.some((action) => action.id === "flightSwap"));
  assert.ok(actions.every((action) => action.impact >= 0));
});

test("does not recommend unavailable flight reductions", () => {
  const result = calculateFootprint({
    ...defaultProfile,
    shortFlights: 0,
    longFlights: 0
  });
  const actions = rankActions(result.profile, result);

  assert.equal(actions.some((action) => action.id === "flightSwap"), false);
});

test("scores footprint levels consistently", () => {
  assert.equal(scoreFootprint(3.9).grade, "A");
  assert.equal(scoreFootprint(6.9).grade, "B");
  assert.equal(scoreFootprint(10.9).grade, "C");
  assert.equal(scoreFootprint(15.9).grade, "D");
  assert.equal(scoreFootprint(16).grade, "E");
});

test("sums selected action impact", () => {
  const impact = sumImpact([
    { impact: 0.25 },
    { impact: 1.1 },
    { impact: 0.45 }
  ]);

  assert.equal(impact.toFixed(2), "1.80");
});
