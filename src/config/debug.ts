/**
 * Global studio debug master switch.
 * True by default: shows the quick "Fix" button on selected part descriptions and
 * optional Ollama directory-watch cron debug controls.
 * Set to `false` to disable all debug repair UI controls.
 */
export const DEBUG = true;

export function resolveDebugMode(defaultFlag: boolean = DEBUG): boolean {
  if (!defaultFlag) return false;
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_DEBUG === 'false') {
    return false;
  }
  if (typeof window !== 'undefined') {
    const param = new URLSearchParams(window.location.search).get('debug');
    if (param === '0' || param === 'false') return false;
    if (param === '1' || param === 'true') return true;
  }
  return defaultFlag;
}
