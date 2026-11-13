// Browse Sounds' own page in the app's Settings window.
//
// It exists because this plugin's only real option - the YouTube sign-in
// browser - used to be findable solely in the app's core Settings → Library
// page, which is the wrong place for a plugin's settings (owner feedback,
// 2026-09-20). Everything that shapes a Browse Sounds import now lives here
// and travels with the plugin.
//
// Built from the app's shared settings kit (app.settings.kit), so it looks
// like the rest of Settings. Framework-free: the app hands over an empty element.

import { MAX_MINUTES_OPTIONS, maxMinutesLabel, estimateImportWait } from '../domain/settings.js'

// The same list core's own Library page offers, so the two views of this one
// shared value never disagree about what can be picked.
const COOKIE_BROWSERS = [
  ['none', "Don't sign in"],
  ['chrome', 'Chrome'],
  ['edge', 'Edge'],
  ['firefox', 'Firefox'],
  ['brave', 'Brave']
]

export function createSettingsPage({ api, kit, getSettings, setSettings }) {
  return {
    title: 'Browse Sounds',
    mount: (container) => mountPage(container, { api, kit, getSettings, setSettings }),
    unmount: (container) => container.replaceChildren()
  }
}

function mountPage(container, { api, kit, getSettings, setSettings }) {
  const settings = getSettings()
  const { element, rows } = kit.settingsList([
    {
      type: 'select',
      name: 'How much of a YouTube video to import',
      description: describeLength(settings.maxMinutes),
      options: MAX_MINUTES_OPTIONS.map((minutes) => [minutes, maxMinutesLabel(minutes)]),
      value: settings.maxMinutes,
      onChange: (value) => {
        const maxMinutes = Number(value)
        setSettings({ maxMinutes })
        rows[0].setDescription(describeLength(maxMinutes))
      }
    },
    {
      type: 'select',
      name: 'YouTube: sign in as',
      description:
        "YouTube sometimes refuses anonymous downloads. Picking a browser lets an import use that browser's YouTube sign-in — cookies only, never your password, and you must already be signed in there. The app's own \"Add from link\" uses this same setting.",
      options: COOKIE_BROWSERS,
      value: 'none',
      // The cookie browser is core's setting, shared with "Add from link", so
      // it's written straight back to the app rather than copied.
      onChange: (value) => api.settings.setYtDlpCookiesBrowser(value).catch(() => {})
    },
    { type: 'heading', name: 'Search these sources at start' },
    {
      type: 'toggle',
      name: 'Freesound',
      description: 'You can still turn it on or off above the results.',
      value: settings.freesoundEnabled,
      onChange: (freesoundEnabled) => setSettings({ freesoundEnabled })
    },
    {
      type: 'toggle',
      name: 'YouTube',
      description: 'You can still turn it on or off above the results.',
      value: settings.youtubeEnabled,
      onChange: (youtubeEnabled) => setSettings({ youtubeEnabled })
    }
  ])
  container.append(element)

  api.settings
    .get()
    .then((appSettings) => rows[1].set(appSettings?.ytDlpCookiesBrowser ?? 'none'))
    .catch(() => {
      // Leave it on the first option; changing it still writes through.
    })
}

function describeLength(maxMinutes) {
  return (
    `YouTube limits how fast long videos download — roughly playback speed — so this is what decides how long an import takes. ` +
    `At this setting, expect ${estimateImportWait(maxMinutes)}. Ambience loops in the app, so a short clip is usually plenty.`
  )
}
