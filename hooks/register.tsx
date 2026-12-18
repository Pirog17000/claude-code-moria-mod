// Michael Susha aka Pirog, 2026
import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene'

// Deep cavern dark with gold. Made for dark mode alone.
const { theme, problems } = makeColors({
  label: 'Moria gloom',
  only: 'dark',
  roles: { accent: '#d4a83a', danger: '#c8452f', success: '#6f9a55', warning: '#e07b1a', pro: '#8a7fc0' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0a0b10',
        'surface-1': '#10121a',
        'surface-2': '#151823',
        'surface-3': '#191c28',
        'text-primary': '#ece3cc',
        'text-secondary': '#c9bea3',
        'text-muted': '#a3987e',
      },
    },
  },
})

const BASE: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: 'moria', glass: { blur: 3, tint: '#07080c', opacity: 0.5 } },
}

const LOOK: ThemeSetArgs = {
  ...BASE,
  style: {
    Heading: { fontFamily: ['serif'], color: '#e3bc5a', letterSpacing: 0.6 },
    UserMessage: {
      color: '#ece3cc',
      backgroundColor: '#161924',
      borderColor: '#8a6a1e',
      borderWidth: 1,
      radius: 4,
    },
    ToolUse: {
      color: '#d9b65a',
      backgroundColor: '#0d0f16',
      borderColor: '#3a2f14',
      borderWidth: 1,
      radius: 3,
      paddingX: 8,
    },
  },
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }

    try {
      await $.theme.set(LOOK)
    } catch (error) {
      $.ui.log(String(error))
      await $.theme.set(BASE)
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)

    return <Svg source={SCENE} alt="A dark cavern hall with gold runes; a wizard with a lit staff leads four small travellers across a far bridge" />
  })
}
