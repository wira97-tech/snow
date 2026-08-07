/**
 * The z-index scale. There are exactly nine layers on this page and every one
 * of them is named here. Nothing in this project writes an ad-hoc `z-50`.
 */
export const Z = {
  sky: 0,
  aurora: 10,
  keyVisual: 20,
  grade: 30,
  weather: 40,
  scene: 50,
  chrome: 60,
  cut: 70,
  modal: 80,
  toast: 90,
} as const;
