/**
 * Energy Monitor module — extracted from EcoApp inline JS.
 * Contains appliance configuration, realistic reading generation,
 * gauge SVG creation, and cost-statistics calculation.
 */

const APPLIANCES = {
  tv:        { name: 'Television',       icon: '📺', minWatts: 8,   maxWatts: 12, avgWatts: 10,  variance: 1.5, color: '#10b981' },
  router:    { name: 'Wi-Fi Router',     icon: '📡', minWatts: 6,   maxWatts: 10, avgWatts: 8,   variance: 1,   color: '#0ea5e9' },
  chargers:  { name: 'Chargers (3x)',    icon: '🔌', minWatts: 1.5, maxWatts: 6,  avgWatts: 4,   variance: 1.2, color: '#fbbf24' },
  ac:        { name: 'Air Conditioner',  icon: '❄️', minWatts: 3,   maxWatts: 5,  avgWatts: 4,   variance: 0.8, color: '#ef4444' },
  microwave: { name: 'Microwave',        icon: '🍳', minWatts: 3,   maxWatts: 4,  avgWatts: 3.5, variance: 0.5, color: '#8b5cf6' },
  washing:   { name: 'Washing Machine',  icon: '🧺', minWatts: 2,   maxWatts: 4,  avgWatts: 3,   variance: 0.7, color: '#ec4899' }
};

const ELECTRICITY_RATE = 7.2; // ₹ per kWh

/**
 * Generate a realistic simulated watt reading for an appliance.
 * @param {object} appliance - Appliance config (avgWatts, variance, minWatts, maxWatts).
 * @param {number} [timeFactor=0] - Fraction of an hour (0–1) for sinusoidal variation.
 * @param {number} [randomValue] - Optional deterministic random (0–1) for testing.
 * @param {number} [spikeRandom] - Optional deterministic random (0–1) for spike probability.
 * @returns {number} Clamped, two-decimal reading in watts.
 */
function generateRealisticReading(appliance, timeFactor = 0, randomValue, spikeRandom) {
  const rand = randomValue !== undefined ? randomValue : Math.random();
  const spikeRand = spikeRandom !== undefined ? spikeRandom : Math.random();

  const base = appliance.avgWatts;
  const variation = Math.sin(timeFactor * 2 * Math.PI) * appliance.variance * 0.3;
  const noise = (rand - 0.5) * appliance.variance * 0.4;
  const spike = spikeRand < 0.05 ? spikeRand * appliance.variance * 2 : 0;

  let reading = base + variation + noise + spike;
  reading = Math.max(appliance.minWatts, Math.min(appliance.maxWatts, reading));
  return Math.round(reading * 100) / 100;
}

/**
 * Create an SVG gauge for a given appliance and reading value.
 * @param {string} id - Appliance key.
 * @param {object} appliance - Appliance config.
 * @param {number} value - Current watt reading.
 * @returns {string} SVG markup string.
 */
function createGaugeSVG(id, appliance, value) {
  const percentage = ((value - appliance.minWatts) / (appliance.maxWatts - appliance.minWatts)) * 100;
  const circumference = 2 * Math.PI * 85;
  const dashOffset = circumference - (circumference * percentage) / 100;

  return `
    <svg viewBox="0 0 200 130" class="gauge-svg">
      <path class="gauge-bg" d="M 30 100 A 70 70 0 0 1 170 100"
            stroke-dasharray="${circumference * 0.75}" stroke-dashoffset="0"/>
      <path class="gauge-fill" d="M 30 100 A 70 70 0 0 1 170 100"
            stroke="${appliance.color}"
            stroke-dasharray="${circumference * 0.75}"
            stroke-dashoffset="${dashOffset * 0.75}"/>
      <circle fill="var(--bg-white)" cx="100" cy="100" r="55"/>
      <text class="gauge-value-text" x="100" y="95" text-anchor="middle">${value.toFixed(1)}</text>
      <text class="gauge-unit-text" x="100" y="115" text-anchor="middle">watts</text>
    </svg>
  `;
}

/**
 * Compute daily / monthly / yearly energy waste and cost from total watts.
 * @param {number} totalWatts - Total idle watts.
 * @param {number} [rate=ELECTRICITY_RATE] - ₹ per kWh.
 * @returns {{ dailyKwh: number, dailyCost: number, monthlyKwh: number, monthlyCost: number, yearlyKwh: number, yearlyCost: number }}
 */
function computeStats(totalWatts, rate = ELECTRICITY_RATE) {
  const dailyKwh = (totalWatts * 24) / 1000;
  const dailyCost = dailyKwh * rate;
  return {
    dailyKwh,
    dailyCost,
    monthlyKwh: dailyKwh * 30,
    monthlyCost: dailyCost * 30,
    yearlyKwh: dailyKwh * 365,
    yearlyCost: dailyCost * 365,
  };
}

/**
 * Create the full HTML card for a gauge.
 * @param {string} id - Appliance key.
 * @param {object} appliance - Appliance config.
 * @param {number} currentReading - Current watt reading.
 * @returns {string} HTML string for the gauge card.
 */
function createGaugeCard(id, appliance, currentReading) {
  return `
    <div class="gauge-card" id="gauge-${id}">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
        <div style="font-size: 1.1rem; font-weight: 600;">
          <span style="font-size: 1.5rem;">${appliance.icon}</span> ${appliance.name}
        </div>
        <div class="status-indicator"></div>
      </div>
      <div style="max-width: 200px; margin: 0 auto 1rem;">
        ${createGaugeSVG(id, appliance, currentReading)}
      </div>
      <div style="text-align: center; font-size: 0.85rem; color: var(--text-gray);">
        Range: ${appliance.minWatts}W - ${appliance.maxWatts}W
      </div>
    </div>
  `;
}

module.exports = {
  APPLIANCES,
  ELECTRICITY_RATE,
  generateRealisticReading,
  createGaugeSVG,
  computeStats,
  createGaugeCard,
};
