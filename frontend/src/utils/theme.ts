export function applyApplicationTheme(
  darkModeEnabled: boolean,
) {
  document.documentElement.dataset.theme =
    darkModeEnabled
      ? 'dark'
      : 'light'
}