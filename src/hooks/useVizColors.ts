import { useEffect, useState } from 'react'

// Paleta categórica validada (skill dataviz), un paso por modo.
const LIGHT = {
  series: ['#257de0', '#f47230', '#00b894', '#6a4ce2'],
  grid: '#e3e9f1',
  axis: '#c2ccd8',
  tick: '#52627a',
  surface: '#ffffff',
}
const DARK = {
  series: ['#338ced', '#e76624', '#00a888', '#9887ef'],
  grid: '#263a57',
  axis: '#475a75',
  tick: '#9fb0c6',
  surface: '#14233a',
}

const isDark = () => document.documentElement.dataset.theme === 'dark'

/** Colores concretos para Recharts (los atributos SVG no resuelven variables CSS). */
export function useVizColors() {
  const [dark, setDark] = useState(isDark)
  useEffect(() => {
    const obs = new MutationObserver(() => setDark(isDark()))
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => obs.disconnect()
  }, [])
  return dark ? DARK : LIGHT
}
