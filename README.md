# Claude Code Moria Mod

A look for the Claude desktop app (Code tab): the gloom of a deep dwarven hall, drawn as dense directional ASCII, with gold accents.

![The backdrop: a cavern hall in ASCII strokes, gold runes on the pillars, a wizard and four small travellers on a far bridge](docs/screenshot.png)

The backdrop at the start of the walk. In the app it sits behind the chat under a dark veil, and it moves: the company crosses the bridge, the runes and the embers pulse.

- **Theme.** Near-black blue stone surfaces, warm parchment text, a gold accent. Dark mode only.
- **Backdrop.** A cavern hall built from strokes on a tight character grid: edges follow their direction (`| - / \ [ ]`), flat stone is dithered density ramps, the bridge and arches are brickwork. An ember glow rises from the abyss below.
- **Runes.** Gold runes in carved niches on the pillars, slowly brightening and fading. The glyphs are the mod's own.
- **The company.** A grey wizard with a lit staff leads four small travellers in green cloaks across the far bridge, as pixel sprites that step along the grid. They cross the middle of the screen quickly, so they do not sit behind your text.
- **Chat rows.** Gold serif headings, your messages on a dark plate with a gold border, tool calls in gold on stone.

The scene is pure vector SVG with CSS animation, no images and no fonts.

## Install

At the prompt of a terminal session:

```
/plugin install moria-gloom --marketplace Pirog17000/claude-code-moria-mod
```

Answer `y` to add the marketplace, then pick a scope.

From a shell:

```
claude plugin install moria-gloom --marketplace Pirog17000/claude-code-moria-mod
```

In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `Pirog17000/claude-code-moria-mod`, then Add plugin.

## Notes

- The look draws in the desktop and mobile apps. The terminal and editors draw no look.
- If the scene stands still, check that animations are on in your system. On Windows: Settings, Accessibility, Display, "Show animations in Windows". With animations off the app draws every scene as a still frame.

## Files

- `hooks/register.tsx`: colors, message styles and the backdrop hook.
- `hooks/scene.ts`: the cavern, built once as one SVG string.
- `hooks/make-colors.js`: the color helper that ships with Claude Code's mod authoring kit.

Michael Susha aka Pirog, 2026
