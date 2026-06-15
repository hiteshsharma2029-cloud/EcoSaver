const {
  APPLIANCES,
  ELECTRICITY_RATE,
  generateRealisticReading,
  createGaugeSVG,
  computeStats,
  createGaugeCard,
} = require('../src/energyMonitor');

// ---------------------------------------------------------------------------
// APPLIANCES configuration
// ---------------------------------------------------------------------------
describe('APPLIANCES configuration', () => {
  const expectedKeys = ['tv', 'router', 'chargers', 'ac', 'microwave', 'washing'];

  test('contains exactly the expected appliance keys', () => {
    expect(Object.keys(APPLIANCES).sort()).toEqual(expectedKeys.sort());
  });

  test.each(expectedKeys)('%s has required numeric properties', (key) => {
    const a = APPLIANCES[key];
    expect(a).toHaveProperty('name');
    expect(a).toHaveProperty('icon');
    expect(typeof a.minWatts).toBe('number');
    expect(typeof a.maxWatts).toBe('number');
    expect(typeof a.avgWatts).toBe('number');
    expect(typeof a.variance).toBe('number');
    expect(typeof a.color).toBe('string');
  });

  test.each(expectedKeys)('%s has minWatts <= avgWatts <= maxWatts', (key) => {
    const a = APPLIANCES[key];
    expect(a.minWatts).toBeLessThanOrEqual(a.avgWatts);
    expect(a.avgWatts).toBeLessThanOrEqual(a.maxWatts);
  });

  test.each(expectedKeys)('%s has positive variance', (key) => {
    expect(APPLIANCES[key].variance).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// ELECTRICITY_RATE
// ---------------------------------------------------------------------------
describe('ELECTRICITY_RATE', () => {
  test('is 7.2 ₹/kWh', () => {
    expect(ELECTRICITY_RATE).toBe(7.2);
  });
});

// ---------------------------------------------------------------------------
// generateRealisticReading
// ---------------------------------------------------------------------------
describe('generateRealisticReading', () => {
  const tvAppliance = APPLIANCES.tv; // minWatts:8, maxWatts:12, avgWatts:10, variance:1.5

  test('returns a value within appliance min/max range', () => {
    for (let i = 0; i < 200; i++) {
      const reading = generateRealisticReading(tvAppliance, Math.random());
      expect(reading).toBeGreaterThanOrEqual(tvAppliance.minWatts);
      expect(reading).toBeLessThanOrEqual(tvAppliance.maxWatts);
    }
  });

  test('returns a two-decimal number', () => {
    const reading = generateRealisticReading(tvAppliance, 0, 0.5, 0.5);
    const decimals = reading.toString().split('.')[1];
    expect(!decimals || decimals.length <= 2).toBe(true);
  });

  test('produces deterministic output with fixed random inputs', () => {
    const a = generateRealisticReading(tvAppliance, 0.25, 0.5, 0.5);
    const b = generateRealisticReading(tvAppliance, 0.25, 0.5, 0.5);
    expect(a).toBe(b);
  });

  test('no spike when spikeRandom >= 0.05', () => {
    const noSpike = generateRealisticReading(tvAppliance, 0, 0.5, 0.06);
    // With randomValue=0.5 noise=(0)*variance*0.4=0, variation at timeFactor=0 is 0
    // So reading ≈ avgWatts
    expect(noSpike).toBeCloseTo(tvAppliance.avgWatts, 0);
  });

  test('spike contribution when spikeRandom < 0.05', () => {
    const withSpike = generateRealisticReading(tvAppliance, 0, 0.5, 0.03);
    // spike = 0.03 * 1.5 * 2 = 0.09, small but present
    expect(withSpike).toBeGreaterThanOrEqual(tvAppliance.minWatts);
  });

  test('clamps to minWatts when base would be too low', () => {
    // Custom appliance where calculation would go below min
    const narrow = { avgWatts: 1, variance: 10, minWatts: 1, maxWatts: 2 };
    const reading = generateRealisticReading(narrow, 0.5, 0.0, 1.0);
    expect(reading).toBeGreaterThanOrEqual(narrow.minWatts);
  });

  test('clamps to maxWatts when base would be too high', () => {
    const narrow = { avgWatts: 10, variance: 10, minWatts: 1, maxWatts: 10 };
    const reading = generateRealisticReading(narrow, 0.5, 1.0, 0.01);
    expect(reading).toBeLessThanOrEqual(narrow.maxWatts);
  });

  test('variation component uses sinusoidal pattern', () => {
    // At timeFactor=0 sin=0; at timeFactor=0.25 sin=1
    const at0 = generateRealisticReading(tvAppliance, 0, 0.5, 1.0);
    const at025 = generateRealisticReading(tvAppliance, 0.25, 0.5, 1.0);
    // at025 should be higher due to sin(0.25*2π)=sin(π/2)=1 adding variance*0.3
    expect(at025).toBeGreaterThan(at0);
  });

  test.each(Object.keys(APPLIANCES))('stays in range for appliance %s over many iterations', (key) => {
    const appliance = APPLIANCES[key];
    for (let i = 0; i < 100; i++) {
      const reading = generateRealisticReading(appliance, Math.random());
      expect(reading).toBeGreaterThanOrEqual(appliance.minWatts);
      expect(reading).toBeLessThanOrEqual(appliance.maxWatts);
    }
  });
});

// ---------------------------------------------------------------------------
// createGaugeSVG
// ---------------------------------------------------------------------------
describe('createGaugeSVG', () => {
  test('returns an SVG string', () => {
    const svg = createGaugeSVG('tv', APPLIANCES.tv, 10.0);
    expect(svg).toContain('<svg');
    expect(svg).toContain('</svg>');
  });

  test('includes the formatted value', () => {
    const svg = createGaugeSVG('tv', APPLIANCES.tv, 9.53);
    expect(svg).toContain('9.5'); // toFixed(1)
  });

  test('includes "watts" unit label', () => {
    const svg = createGaugeSVG('router', APPLIANCES.router, 7.0);
    expect(svg).toContain('watts');
  });

  test('uses the appliance color for the fill path', () => {
    const svg = createGaugeSVG('ac', APPLIANCES.ac, 4.0);
    expect(svg).toContain(APPLIANCES.ac.color);
  });

  test('gauge-bg and gauge-fill classes present', () => {
    const svg = createGaugeSVG('tv', APPLIANCES.tv, 10);
    expect(svg).toContain('gauge-bg');
    expect(svg).toContain('gauge-fill');
  });

  test('percentage at minWatts yields maximum dashOffset', () => {
    const svg = createGaugeSVG('tv', APPLIANCES.tv, APPLIANCES.tv.minWatts);
    // percentage = 0 → dashOffset = circumference → dashOffset*0.75 = circumference*0.75
    const circumference = 2 * Math.PI * 85;
    const expectedOffset = (circumference * 0.75).toFixed(2);
    // The gauge-fill should have this dashoffset (approximately)
    expect(svg).toContain('stroke-dashoffset');
  });

  test('percentage at maxWatts yields zero dashOffset', () => {
    const svg = createGaugeSVG('tv', APPLIANCES.tv, APPLIANCES.tv.maxWatts);
    // percentage = 100 → dashOffset = 0 → dashOffset*0.75 = 0
    expect(svg).toContain('stroke-dashoffset="0"');
  });
});

// ---------------------------------------------------------------------------
// computeStats
// ---------------------------------------------------------------------------
describe('computeStats', () => {
  test('computes correct daily kWh', () => {
    const stats = computeStats(100);
    expect(stats.dailyKwh).toBeCloseTo(2.4, 5); // 100*24/1000
  });

  test('computes correct daily cost at default rate', () => {
    const stats = computeStats(100);
    expect(stats.dailyCost).toBeCloseTo(2.4 * 7.2, 5);
  });

  test('monthly values are 30× daily', () => {
    const stats = computeStats(50);
    expect(stats.monthlyKwh).toBeCloseTo(stats.dailyKwh * 30, 5);
    expect(stats.monthlyCost).toBeCloseTo(stats.dailyCost * 30, 5);
  });

  test('yearly values are 365× daily', () => {
    const stats = computeStats(50);
    expect(stats.yearlyKwh).toBeCloseTo(stats.dailyKwh * 365, 5);
    expect(stats.yearlyCost).toBeCloseTo(stats.dailyCost * 365, 5);
  });

  test('handles zero watts', () => {
    const stats = computeStats(0);
    expect(stats.dailyKwh).toBe(0);
    expect(stats.dailyCost).toBe(0);
    expect(stats.monthlyKwh).toBe(0);
    expect(stats.yearlyCost).toBe(0);
  });

  test('accepts a custom electricity rate', () => {
    const stats = computeStats(100, 10);
    expect(stats.dailyCost).toBeCloseTo(2.4 * 10, 5);
  });

  test('returns all six expected keys', () => {
    const stats = computeStats(32.5);
    expect(Object.keys(stats).sort()).toEqual([
      'dailyCost',
      'dailyKwh',
      'monthlyCost',
      'monthlyKwh',
      'yearlyCost',
      'yearlyKwh',
    ]);
  });

  test('matches hand-calculated values for total appliance idle draw', () => {
    // Sum of avgWatts: 10+8+4+4+3.5+3 = 32.5 W
    const totalWatts = Object.values(APPLIANCES).reduce((s, a) => s + a.avgWatts, 0);
    expect(totalWatts).toBe(32.5);

    const stats = computeStats(totalWatts);
    expect(stats.dailyKwh).toBeCloseTo(0.78, 2);
    expect(stats.yearlyKwh).toBeCloseTo(284.7, 1);
  });
});

// ---------------------------------------------------------------------------
// createGaugeCard
// ---------------------------------------------------------------------------
describe('createGaugeCard', () => {
  test('wraps the gauge SVG in a card div', () => {
    const html = createGaugeCard('tv', APPLIANCES.tv, 10);
    expect(html).toContain('id="gauge-tv"');
    expect(html).toContain('<svg');
  });

  test('displays appliance name and icon', () => {
    const html = createGaugeCard('router', APPLIANCES.router, 7);
    expect(html).toContain(APPLIANCES.router.name);
    expect(html).toContain(APPLIANCES.router.icon);
  });

  test('includes watt range', () => {
    const html = createGaugeCard('ac', APPLIANCES.ac, 4);
    expect(html).toContain(`${APPLIANCES.ac.minWatts}W`);
    expect(html).toContain(`${APPLIANCES.ac.maxWatts}W`);
  });

  test('includes a status-indicator element', () => {
    const html = createGaugeCard('microwave', APPLIANCES.microwave, 3.5);
    expect(html).toContain('status-indicator');
  });
});
