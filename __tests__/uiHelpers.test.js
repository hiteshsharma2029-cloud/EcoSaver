/**
 * @jest-environment jsdom
 */
const {
  themeIcon,
  toggleTheme,
  easeOutCubic,
  detectSwipe,
  counterValue,
  scrollPercent,
  roundRect,
  keyboardNavigate,
} = require('../src/uiHelpers');

// ---------------------------------------------------------------------------
// themeIcon
// ---------------------------------------------------------------------------
describe('themeIcon', () => {
  test('returns moon for light theme', () => {
    expect(themeIcon('light')).toBe('🌙');
  });

  test('returns sun for dark theme', () => {
    expect(themeIcon('dark')).toBe('☀️');
  });

  test('returns sun for any non-light value', () => {
    expect(themeIcon('anything')).toBe('☀️');
  });
});

// ---------------------------------------------------------------------------
// toggleTheme
// ---------------------------------------------------------------------------
describe('toggleTheme', () => {
  test('light → dark', () => {
    expect(toggleTheme('light')).toBe('dark');
  });

  test('dark → light', () => {
    expect(toggleTheme('dark')).toBe('light');
  });
});

// ---------------------------------------------------------------------------
// easeOutCubic
// ---------------------------------------------------------------------------
describe('easeOutCubic', () => {
  test('returns 0 at t=0', () => {
    expect(easeOutCubic(0)).toBe(0);
  });

  test('returns 1 at t=1', () => {
    expect(easeOutCubic(1)).toBe(1);
  });

  test('returns 0.5 at t ≈ 0.2063 (exact cubic root)', () => {
    // 1 - (1-t)^3 = 0.5 → (1-t)^3 = 0.5 → t = 1 - 0.5^(1/3)
    const t = 1 - Math.pow(0.5, 1 / 3);
    expect(easeOutCubic(t)).toBeCloseTo(0.5, 5);
  });

  test('is monotonically increasing', () => {
    let prev = 0;
    for (let t = 0; t <= 1; t += 0.05) {
      const val = easeOutCubic(t);
      expect(val).toBeGreaterThanOrEqual(prev);
      prev = val;
    }
  });

  test('midpoint value is > 0.5 (ease-out characteristic)', () => {
    expect(easeOutCubic(0.5)).toBeGreaterThan(0.5);
  });
});

// ---------------------------------------------------------------------------
// detectSwipe
// ---------------------------------------------------------------------------
describe('detectSwipe', () => {
  test('left swipe when startX > endX by more than threshold', () => {
    expect(detectSwipe(300, 100)).toBe('left');
  });

  test('right swipe when endX > startX by more than threshold', () => {
    expect(detectSwipe(100, 300)).toBe('right');
  });

  test('returns null when difference is within threshold', () => {
    expect(detectSwipe(200, 150)).toBeNull();
  });

  test('returns null when difference is exactly at threshold', () => {
    expect(detectSwipe(200, 100, 100)).toBeNull();
  });

  test('respects custom threshold', () => {
    expect(detectSwipe(200, 150, 40)).toBe('left');
    expect(detectSwipe(150, 200, 40)).toBe('right');
  });

  test('zero-length swipe returns null', () => {
    expect(detectSwipe(200, 200)).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// counterValue
// ---------------------------------------------------------------------------
describe('counterValue', () => {
  test('returns 0 at progress 0', () => {
    expect(counterValue(350, 0)).toBe(0);
  });

  test('returns target at progress 1', () => {
    expect(counterValue(350, 1)).toBe(350);
  });

  test('returns rounded intermediate value', () => {
    const val = counterValue(350, 0.5);
    expect(Number.isInteger(val)).toBe(true);
    expect(val).toBeGreaterThan(0);
    expect(val).toBeLessThanOrEqual(350);
  });

  test('clamps progress below 0 to 0', () => {
    expect(counterValue(100, -0.5)).toBe(0);
  });

  test('clamps progress above 1 to target', () => {
    expect(counterValue(100, 1.5)).toBe(100);
  });

  test('works with zero target', () => {
    expect(counterValue(0, 0.5)).toBe(0);
  });

  test('midpoint progress yields > 50% of target (ease-out)', () => {
    const val = counterValue(1000, 0.5);
    expect(val).toBeGreaterThan(500);
  });
});

// ---------------------------------------------------------------------------
// scrollPercent
// ---------------------------------------------------------------------------
describe('scrollPercent', () => {
  test('returns 0 at top of page', () => {
    expect(scrollPercent(0, 2000, 800)).toBe(0);
  });

  test('returns 100 when scrolled to bottom', () => {
    expect(scrollPercent(1200, 2000, 800)).toBe(100);
  });

  test('returns 50 at midpoint', () => {
    expect(scrollPercent(600, 2000, 800)).toBe(50);
  });

  test('returns 100 when section fits in viewport', () => {
    expect(scrollPercent(0, 500, 800)).toBe(100);
  });

  test('clamps negative scroll to 0', () => {
    expect(scrollPercent(-100, 2000, 800)).toBe(0);
  });

  test('clamps over-scroll to 100', () => {
    expect(scrollPercent(5000, 2000, 800)).toBe(100);
  });
});

// ---------------------------------------------------------------------------
// roundRect (canvas helper)
// ---------------------------------------------------------------------------
describe('roundRect', () => {
  let ctx;

  beforeEach(() => {
    ctx = {
      beginPath: jest.fn(),
      moveTo: jest.fn(),
      lineTo: jest.fn(),
      quadraticCurveTo: jest.fn(),
      closePath: jest.fn(),
      fill: jest.fn(),
    };
  });

  test('calls beginPath, closePath, and fill', () => {
    roundRect(ctx, 10, 10, 100, 50, 8);
    expect(ctx.beginPath).toHaveBeenCalledTimes(1);
    expect(ctx.closePath).toHaveBeenCalledTimes(1);
    expect(ctx.fill).toHaveBeenCalledTimes(1);
  });

  test('draws 4 lines (top, right, bottom, left)', () => {
    roundRect(ctx, 10, 10, 100, 50, 8);
    expect(ctx.lineTo).toHaveBeenCalledTimes(4);
  });

  test('draws 4 quadratic curves for corners', () => {
    roundRect(ctx, 10, 10, 100, 50, 8);
    expect(ctx.quadraticCurveTo).toHaveBeenCalledTimes(4);
  });

  test('first moveTo starts at (x+radius, y)', () => {
    roundRect(ctx, 20, 30, 100, 50, 10);
    expect(ctx.moveTo).toHaveBeenCalledWith(30, 30); // x+radius, y
  });
});

// ---------------------------------------------------------------------------
// keyboardNavigate
// ---------------------------------------------------------------------------
describe('keyboardNavigate', () => {
  const total = 5;

  test('ArrowRight moves to next page', () => {
    expect(keyboardNavigate('ArrowRight', 0, total)).toBe(1);
    expect(keyboardNavigate('ArrowRight', 3, total)).toBe(4);
  });

  test('ArrowLeft moves to previous page', () => {
    expect(keyboardNavigate('ArrowLeft', 4, total)).toBe(3);
    expect(keyboardNavigate('ArrowLeft', 1, total)).toBe(0);
  });

  test('ArrowRight at last page returns null', () => {
    expect(keyboardNavigate('ArrowRight', 4, total)).toBeNull();
  });

  test('ArrowLeft at first page returns null', () => {
    expect(keyboardNavigate('ArrowLeft', 0, total)).toBeNull();
  });

  test('unrecognized key returns null', () => {
    expect(keyboardNavigate('Enter', 2, total)).toBeNull();
    expect(keyboardNavigate('ArrowUp', 2, total)).toBeNull();
  });

  test('single-page app always returns null', () => {
    expect(keyboardNavigate('ArrowRight', 0, 1)).toBeNull();
    expect(keyboardNavigate('ArrowLeft', 0, 1)).toBeNull();
  });
});
