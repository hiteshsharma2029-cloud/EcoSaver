/**
 * UI Helpers module — extracted from index.html inline JS.
 * Contains theme toggling, swipe handling, counter animation,
 * rounded-rectangle drawing, and scroll-progress computation.
 */

/**
 * Return the icon for the given theme.
 * @param {'light'|'dark'} theme
 * @returns {string} Emoji icon.
 */
function themeIcon(theme) {
  return theme === 'light' ? '🌙' : '☀️';
}

/**
 * Toggle a theme string.
 * @param {'light'|'dark'} current
 * @returns {'light'|'dark'}
 */
function toggleTheme(current) {
  return current === 'light' ? 'dark' : 'light';
}

/**
 * Cubic ease-out function.
 * @param {number} t - Progress 0–1.
 * @returns {number} Eased progress.
 */
function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Determine swipe direction given start / end X coordinates.
 * @param {number} startX
 * @param {number} endX
 * @param {number} [threshold=100]
 * @returns {'left'|'right'|null}
 */
function detectSwipe(startX, endX, threshold = 100) {
  const diff = startX - endX;
  if (Math.abs(diff) <= threshold) return null;
  return diff > 0 ? 'left' : 'right';
}

/**
 * Compute the animated counter value given progress (0–1) and target.
 * Uses cubic ease-out identical to the original code.
 * @param {number} target - Final counter value.
 * @param {number} progress - 0–1 animation progress.
 * @returns {number} Current rounded counter value.
 */
function counterValue(target, progress) {
  const eased = easeOutCubic(Math.min(Math.max(progress, 0), 1));
  return Math.round(target * eased);
}

/**
 * Compute scroll percentage of a page section.
 * @param {number} scrollTop - Current scroll offset.
 * @param {number} sectionHeight - Total section height.
 * @param {number} viewportHeight - Viewport height.
 * @returns {number} 0–100 clamped percentage.
 */
function scrollPercent(scrollTop, sectionHeight, viewportHeight) {
  if (sectionHeight <= viewportHeight) return 100;
  const pct = (scrollTop / (sectionHeight - viewportHeight)) * 100;
  return Math.min(Math.max(pct, 0), 100);
}

/**
 * Draw a filled rounded rectangle on a 2D canvas context.
 * Mirrors the helper from index.html.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} width
 * @param {number} height
 * @param {number} radius
 */
function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  ctx.fill();
}

/**
 * Determine the target page index after a keyboard event.
 * @param {string} key - 'ArrowLeft' | 'ArrowRight'.
 * @param {number} currentIndex - Current page index.
 * @param {number} totalPages - Total number of pages.
 * @returns {number|null} New index or null if no change.
 */
function keyboardNavigate(key, currentIndex, totalPages) {
  if (key === 'ArrowRight' && currentIndex < totalPages - 1) {
    return currentIndex + 1;
  }
  if (key === 'ArrowLeft' && currentIndex > 0) {
    return currentIndex - 1;
  }
  return null;
}

module.exports = {
  themeIcon,
  toggleTheme,
  easeOutCubic,
  detectSwipe,
  counterValue,
  scrollPercent,
  roundRect,
  keyboardNavigate,
};
