# Landing Page Redesign: From Generic to Brutal

## What Changed

### ❌ BEFORE (Generic Template Problems)

**Visual Issues:**
- Three-card feature grid (every SaaS site has this)
- Soft shadows and rounded corners everywhere
- Centered layout with no tension
- Gradient backgrounds (purple-to-blue cliché)
- Small, timid pixel font trying to be "retro"
- Emoji icons standing in for real visual identity
- Equal weight on everything - flat hierarchy

**Typography:**
- Press Start 2P at tiny sizes (hard to read)
- Everything medium-weight
- Lots of padding, everything "breathing"

**Minecraft Screenshot:**
- Blurred background with fade overlay
- Barely visible, decorative only

### ✅ AFTER (Brutalist/Terminal Aesthetic)

**Visual System:**
- **Asymmetric layout** - content left-aligned, creates visual tension
- **Hard edges** - 3px borders, no soft shadows
- **High contrast** - pure black (#000), white (#fff), amber (#fbbf24)
- **No gradients** - flat color blocks only
- **Raw texture** - Minecraft screenshot at 20% opacity with dither patterns, no blur
- **Scanline effects** - CRT monitor aesthetic

**Typography Hierarchy:**
- **Massive headlines**: `clamp(3rem, 12vw, 10rem)` - takes up space, demands attention
- **Monospace stack**: Courier New for headlines (brutal, raw)
- **Terminal prompts**: `$` and `→` characters for navigation cues
- **Tight leading**: 0.9 line-height on headlines for density
- **ALL CAPS buttons**: with uppercase and tracking-wide

**Layout Patterns:**
1. **Hero**: Full bleed, left-aligned massive text, button stack (not centered)
2. **Values**: Sticky title column + content column (not three cards)
3. **Steps**: Terminal output style with borders (not numbered circles)
4. **FAQ**: Border-left hover states (not rounded boxes)
5. **CTA**: Full-bleed amber section with raw Minecraft texture overlay

**Interactive Elements:**
- Brutal buttons: `transform: translate(-2px, -2px)` on hover (physical feel)
- Border color transitions on hover (amber accent)
- No soft easing - `cubic-bezier(0.4, 0, 0.2, 1)`

## Technical Changes

### CSS Classes Replaced
```
OLD                     → NEW
pixel-font             → mono-stack (for headlines)
pixel-button           → brutal-button
pixel-card             → (removed - no cards)
text-shadow-pixel      → (removed)
pixel-glow animation   → (removed)
```

### New CSS Utilities
```css
.brutal-button          /* Hard-edge buttons, hover lifts up-left */
.brutal-button-primary  /* Amber on black */
.brutal-button-ghost    /* Outline style */
.brutal-button-black    /* Black on amber (for CTA) */
.pixel-sharp            /* Crisp image rendering */
.scanlines              /* CRT effect overlay */
.dither-light/dark      /* 4x4 pixel dither patterns */
.mono-stack             /* Heavy monospace headlines */
```

## Design Principles

1. **No averaging** - Specific direction (brutalist + terminal), not "modern and clean"
2. **Hierarchy through size** - Headlines are HUGE, body text is readable, not everything is medium
3. **Real content focus** - Layout serves the actual copy, not decorating around it
4. **Material honesty** - Raw pixels, hard edges, no trying to look smooth
5. **Asymmetry** - Breaking the centered template creates energy
6. **Contrast** - Black/white/amber only, no grays except text

## Why This Works Better

- **Memorable** - You won't confuse this with another site
- **Fast to scan** - Clear hierarchy, left-aligned reading flow
- **Authentic** - Matches the Minecraft screenshot's raw aesthetic
- **High contrast** - Works great for accessibility
- **Performance** - No gradients, simple shapes, fast paint
- **Distinctive** - Terminal/brutalist is rare in this space

## References
- Current Rheirs landing (before this): Bold serif headlines, amber accent, good hierarchy
- Brutalist web design: Craigslist, Hacker News, early web aesthetic
- Terminal UIs: Unix CLIs, code editors, developer tools
- Minecraft: Blocky, pixelated, high contrast, dithered textures
