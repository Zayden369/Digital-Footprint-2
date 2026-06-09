const { labels, calculateFootprint, buildContext, rankActions, scoreFootprint, sumImpact } = window.CarbonModel;

const colors = {
  electricity: "#1f7a4d",
  gas: "#b56b17",
  car: "#356a9a",
  flights: "#0f6f78",
  diet: "#b24b45",
  shopping: "#6a5a93"
};

const state = {
  selectedActions: new Set(JSON.parse(localStorage.getItem("selectedActions") || "[]"))
};

const form = document.querySelector("#profileForm");
const chart = document.querySelector("#footprintChart");
const ctx = chart.getContext("2d");

function readProfile() {
  return {
    household: numberValue("household", 1),
    region: value("region"),
    electricity: numberValue("electricity", 0),
    gas: numberValue("gas", 0),
    carMiles: numberValue("carMiles", 0),
    shortFlights: numberValue("shortFlights", 0),
    longFlights: numberValue("longFlights", 0),
    diet: value("diet"),
    shopping: value("shopping")
  };
}

function value(id) {
  return document.getElementById(id).value;
}

function numberValue(id, fallback) {
  const parsed = Number(document.getElementById(id).value);
  return Number.isFinite(parsed) ? Math.max(parsed, 0) : fallback;
}

function getViewModel() {
  const result = calculateFootprint(readProfile());
  const profile = result.profile;
  const context = buildContext(profile, result);
  const recommended = rankActions(profile, result);
  return { profile, result, context, recommended };
}

function render() {
  const { profile, result, context, recommended } = getViewModel();
  const selectedImpact = recommended
    .filter((action) => state.selectedActions.has(action.id))
    .reduce((sum, action) => sum + action.impact, 0);
  const score = scoreFootprint(result.total);

  document.querySelector("#totalFootprint").textContent = result.total.toFixed(1);
  document.querySelector("#scoreValue").textContent = score.grade;
  document.querySelector("#scoreLabel").textContent = score.label;
  document.querySelector("#assistantTitle").textContent = `${labels[context.largest[0]]} deserves attention`;
  document.querySelector("#assistantMessage").textContent = assistantSummary(profile, result, context, recommended);
  document.querySelector("#potentialReduction").textContent = `${sumImpact(recommended).toFixed(1)} t`;
  document.querySelector("#newEstimate").textContent = `${Math.max(result.total - selectedImpact, 0).toFixed(1)} t`;
  document.querySelector("#activeActions").textContent = recommended.filter((action) => state.selectedActions.has(action.id)).length;
  document.querySelector("#percentReduced").textContent = `${Math.round(selectedImpact / Math.max(result.total, 0.1) * 100)}%`;

  renderTags(context.tags);
  renderActions(recommended);
  drawChart(result.totals);
}

function assistantSummary(profile, result, context, recommended) {
  const largestName = labels[context.largest[0]].toLowerCase();
  const topAction = recommended[0];
  const total = result.total.toFixed(1);

  if (!topAction) {
    return `Your estimate is ${total} tonnes CO2e per year. You are already starting from a low-impact pattern, so the best next move is tracking habits over time and avoiding rebound purchases.`;
  }

  if (context.largest[0] === "flights") {
    return `Your estimate is ${total} tonnes CO2e per year, and flights are doing the most work here. The fastest improvement is usually fewer or combined long-distance trips. Start with "${topAction.title}" for about ${topAction.impact.toFixed(1)} tonnes of possible savings.`;
  }

  if (context.largest[0] === "car") {
    return `Your estimate is ${total} tonnes CO2e per year, with driving as the biggest lever. Because your weekly miles are ${profile.carMiles}, repeatable route changes beat one-time gestures. Start with "${topAction.title}" for about ${topAction.impact.toFixed(1)} tonnes.`;
  }

  return `Your estimate is ${total} tonnes CO2e per year. The largest source is ${largestName}, so I ranked actions that lower that category first while keeping them realistic. Start with "${topAction.title}" for about ${topAction.impact.toFixed(1)} tonnes of possible savings.`;
}

function renderTags(tags) {
  const container = document.querySelector("#contextTags");
  container.innerHTML = "";
  tags.forEach((tag) => {
    const item = document.createElement("span");
    item.className = "tag";
    item.textContent = tag;
    container.appendChild(item);
  });
}

function renderActions(recommended) {
  const container = document.querySelector("#actionList");
  container.innerHTML = "";

  recommended.forEach((action) => {
    const card = document.createElement("article");
    card.className = "action-card";
    card.innerHTML = `
      <div>
        <p class="eyebrow">${labels[action.category]}</p>
        <h4>${action.title}</h4>
      </div>
      <p>${action.text}</p>
      <div class="action-meta">
        <span class="impact">${action.impact.toFixed(1)} t CO2e</span>
        <label class="toggle" title="Track this action">
          <input type="checkbox" ${state.selectedActions.has(action.id) ? "checked" : ""} data-action="${action.id}">
          <span aria-hidden="true"></span>
        </label>
      </div>
    `;
    container.appendChild(card);
  });
}

function drawChart(totals) {
  const width = chart.width;
  const height = chart.height;
  const padding = 42;
  const plotWidth = width - padding * 2;
  const entries = Object.entries(totals);
  const max = Math.max(...entries.map((entry) => entry[1]), 1);

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#fbfdfb";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "#17201c";
  ctx.font = "700 22px system-ui, sans-serif";
  ctx.fillText("Emissions by category", padding, 36);

  entries.forEach(([key, amount], index) => {
    const y = 70 + index * 45;
    const barWidth = amount / max * plotWidth;

    ctx.fillStyle = "#e6eee9";
    roundRect(ctx, padding, y, plotWidth, 22, 8);
    ctx.fill();

    ctx.fillStyle = colors[key];
    roundRect(ctx, padding, y, Math.max(barWidth, 3), 22, 8);
    ctx.fill();

    ctx.fillStyle = "#243129";
    ctx.font = "700 14px system-ui, sans-serif";
    ctx.fillText(labels[key], padding, y - 8);
    ctx.fillStyle = "#56645b";
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.fillText(`${amount.toFixed(1)} t`, padding + plotWidth - 42, y - 8);
  });

  ctx.fillStyle = "#647067";
  ctx.font = "13px system-ui, sans-serif";
  ctx.fillText("Estimates are directional and intended for personal planning.", padding, height - 24);
}

function roundRect(context, x, y, width, height, radius) {
  const safeRadius = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + safeRadius, y);
  context.arcTo(x + width, y, x + width, y + height, safeRadius);
  context.arcTo(x + width, y + height, x, y + height, safeRadius);
  context.arcTo(x, y + height, x, y, safeRadius);
  context.arcTo(x, y, x + width, y, safeRadius);
  context.closePath();
}

function answerQuestion(question) {
  const { result, context, recommended } = getViewModel();
  const lower = question.toLowerCase();

  if (!question.trim()) {
    return "Ask me about a category or a tradeoff and I will use your current profile to answer.";
  }

  if (lower.includes("commute") || lower.includes("car") || lower.includes("drive")) {
    const car = result.totals.car.toFixed(1);
    const action = recommended.find((item) => item.category === "car");
    return action
      ? `Driving is about ${car} tonnes for you. The practical first move is "${action.title}", because it fits your weekly mileage and could save around ${action.impact.toFixed(1)} tonnes.`
      : `Driving is only about ${car} tonnes here, so I would protect that low baseline and focus on ${labels[context.largest[0]].toLowerCase()} first.`;
  }

  if (lower.includes("food") || lower.includes("diet") || lower.includes("meat")) {
    const action = recommended.find((item) => item.category === "diet");
    return action
      ? `Your food estimate is ${result.totals.diet.toFixed(1)} tonnes. A few plant-forward meals can help without requiring an all-or-nothing diet change.`
      : "Your diet is already one of the lower-carbon patterns in this model, so the next best gains are outside food.";
  }

  if (lower.includes("flight") || lower.includes("travel")) {
    const action = recommended.find((item) => item.category === "flights");
    return action
      ? `Travel stands out because flights add emissions quickly. One changed trip could save about ${action.impact.toFixed(1)} tonnes in this profile.`
      : "You do not have flights in the current profile, so there is no flight reduction to chase right now.";
  }

  if (lower.includes("energy") || lower.includes("electric") || lower.includes("home")) {
    const action = recommended.find((item) => item.category === "electricity" || item.category === "gas");
    return action
      ? `Home energy is ${(result.totals.electricity + result.totals.gas).toFixed(1)} tonnes per person. I would start with "${action.title}" because it targets your larger home-energy source.`
      : "Home energy is relatively low in this profile, so keep bills monitored and prioritize the largest category instead.";
  }

  if (lower.includes("why") || lower.includes("priority") || lower.includes("best")) {
    const top = recommended[0];
    return top
      ? `I prioritize by impact first, then by fit with your context. That is why "${top.title}" is first: it targets ${labels[top.category].toLowerCase()} and has the biggest estimated reduction.`
      : "There is no single large lever in this profile. The best strategy is maintenance, tracking, and avoiding new high-emission habits.";
  }

  return `Based on your current profile, ${labels[context.largest[0]].toLowerCase()} is the main lever. Try asking about commuting, food, home energy, or travel for a more specific recommendation.`;
}

form.addEventListener("input", render);

document.querySelector("#actionList").addEventListener("change", (event) => {
  const id = event.target.dataset.action;
  if (!id) return;

  if (event.target.checked) {
    state.selectedActions.add(id);
  } else {
    state.selectedActions.delete(id);
  }

  localStorage.setItem("selectedActions", JSON.stringify([...state.selectedActions]));
  render();
});

document.querySelector("#askButton").addEventListener("click", () => {
  const input = document.querySelector("#assistantInput");
  document.querySelector("#assistantReply").textContent = answerQuestion(input.value);
});

document.querySelector("#assistantInput").addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    document.querySelector("#askButton").click();
  }
});

render();
