# MURDER MYSTERY GAME
## Application Design System, UI/UX & Animation Direction
**Creative Direction & Implementation Brief for Claude**

# 1. PROJECT VISION

We are creating a sophisticated, immersive murder mystery game with a distinctive visual identity.

The application should feel like a combination of:

- An old-world detective's investigation journal.
- An elegant 1920s–1940s murder mystery film.
- A beautifully animated 3D interactive experience.
- A modern, polished gaming application.

The player should feel as though they are entering a mysterious world, meeting its inhabitants, examining evidence and gradually uncovering a crime.

The design needs to balance historical atmosphere with modern usability.

This is NOT supposed to look like:
- A generic dark-mode SaaS dashboard.
- A traditional point-and-click adventure from the 1990s.
- A children's mystery game.
- A casino or gambling interface.
- A Halloween-themed website.
- A generic mobile game with excessive badges, coins and reward animations.

It should feel sophisticated, cinematic, tactile and immersive.

The application should be modern in usability but historical in atmosphere.

# 2. CORE VISUAL IDENTITY

## The aesthetic

Our visual direction is:

**Cinematic old-world mystery meets sophisticated modern interactive design.**

Think of the interface as an extension of the physical world in which the mystery takes place.

The player should encounter:
- Aged paper.
- Leather-bound journals.
- Antique typography.
- Handwritten notes.
- Dark wooden surfaces.
- Brass details.
- Wax seals.
- Old photographs.
- Vintage illustrations.
- Carefully composed 3D character imagery.

These should be used selectively.

We do not want every screen to be covered in parchment textures and antique decorations.

The interface should have breathing room.

The overall visual hierarchy should feel modern and intentional.

## The key design principle

**The world provides the atmosphere. The interface provides the clarity.**

Do not sacrifice usability to make something look vintage.

The application should remain easy to navigate, readable and intuitive.

# 3. COLOR SYSTEM

The palette should be warm, muted and sophisticated.

### Primary colors

| Color | Hex | Usage |
|---|---|---|
| Deep charcoal | #171513 | Primary dark backgrounds |
| Espresso | #292019 | Panels and surfaces |
| Walnut | #493426 | Secondary surfaces |
| Antique parchment | #D8C6A5 | Main light backgrounds |
| Warm ivory | #EEE5D5 | Primary text on dark surfaces |
| Antique brass | #A88A52 | Small accents and highlights |
| Burgundy | #692F35 | Important emphasis |
| Forest green | #39483A | Secondary accent |
| Muted gray | #91877A | Secondary text |

These are starting colors, not strict limitations.

### Color philosophy

- Dark surfaces should feel rich rather than completely black.
- Light surfaces should feel like aged paper rather than bright white.
- Gold should be restrained.
- Burgundy should provide occasional contrast.
- Avoid bright neon colors.
- Avoid excessive gradients.
- Avoid purple-heavy gaming aesthetics.

The application should feel cohesive across both dark and light environments.

# 4. TYPOGRAPHY

Typography should combine historical personality with modern readability.

Use three complementary typographic roles.

### A. Display typography

For:
- Chapter titles.
- Case names.
- Character names.
- Location names.
- Important narrative moments.

Preferred direction:
- Elegant editorial serif.
- High contrast between thick and thin strokes.
- Slightly historical character.
- Sophisticated rather than decorative.

Possible typefaces:
- Cormorant Garamond.
- Playfair Display.
- Libre Baskerville.

### B. Body typography

For:
- Instructions.
- Dialogue.
- Descriptions.
- Investigation notes.
- Navigation.

Preferred direction:
- Clean, modern sans-serif.
- Excellent readability.
- Neutral personality.

Possible typefaces:
- Inter.
- Manrope.
- DM Sans.

### C. Accent typography

For:
- Handwritten notes.
- Signatures.
- Evidence annotations.
- Personal journal entries.

Use a restrained handwritten font.

Possible options:
- Caveat.
- Allura.

Do not use handwritten typography for normal UI text.

# 5. THE APPLICATION LAYOUT

The application should be designed as an immersive game environment rather than a collection of disconnected pages.

Navigation should be simple.

The player should always understand:
- Where they are.
- What they are investigating.
- What they can interact with.
- What they have already discovered.
- What their next action should be.

### Main application structure

Establish a reusable application shell with:

1. Main navigation.
2. Current case information.
3. Main interactive content area.
4. Supporting investigation panel.
5. Player progress and discovered evidence.

Avoid permanently filling the screen with navigation elements.

The game world should receive the majority of the screen space.

# 6. MAIN GAME DASHBOARD

The dashboard should feel like opening a detective's personal investigation journal.

It should immediately communicate the current mystery.

### Main components

**Case overview**

Display:
- Case name.
- Location.
- Brief introduction.
- Current investigation status.
- Primary character or location artwork.

**Continue investigation**

A prominent action allowing the player to resume where they left off.

**Evidence overview**

A small selection of discovered evidence.

**Suspects**

Character portraits with their names and investigation status.

**Investigation notes**

A small preview of the player's journal.

### Visual hierarchy

The main case artwork should be the dominant visual element.

Supporting information should be organized into clean sections.

Avoid a dashboard made entirely of small cards.

Use large, deliberate compositions and generous spacing.

# 7. THE CHARACTER EXPERIENCE

Characters are central to the application.

Their 3D appearance should be consistent with the Blender asset library.

### Character presentation

When a player encounters a character:

- Give the character visual prominence.
- Use a controlled cinematic camera.
- Allow the character to appear against a relevant environment.
- Display their name clearly.
- Show dialogue in a clean, readable area.
- Keep supporting interface elements minimal.

Character portraits should not look like generic profile pictures.

They should feel like stills from the animated world.

### Dialogue presentation

Dialogue should feel conversational and theatrical.

Use:
- Character name.
- Character portrait or animated character.
- Clear dialogue text.
- Subtle typing or reveal animations.
- Simple interaction choices.

Avoid enormous speech bubbles.

Avoid excessive text boxes.

The character should remain the focus.

### Character interaction

Characters should eventually support:
- Idle animation.
- Blinking.
- Eye movement.
- Subtle head movements.
- Facial expressions.
- Speaking animations.
- Reactions to player choices.

The goal is to make the characters feel present, not like static images.

# 8. EVIDENCE AND INVESTIGATION SYSTEM

Evidence is one of the most important parts of the game.

The interface should make discovering and examining evidence feel rewarding.

### Evidence presentation

Every evidence item should have:

- A visual representation.
- An evidence name.
- A short description.
- Discovery location.
- Optional investigative notes.
- Relevant connections to suspects or other evidence.

### Evidence interaction

When a player selects an object:

1. The object becomes the visual focus.
2. The background becomes secondary.
3. The object is presented at a larger scale.
4. A description or investigation prompt appears.
5. The player can examine relevant details.
6. The player can save notes or connect it to other discoveries.

Use smooth transitions between the environment and evidence inspection.

### Evidence board

Create an investigation board inspired by physical detective caseboards.

Possible components:
- Character photographs.
- Evidence photographs.
- Handwritten notes.
- Document excerpts.
- Connecting lines.
- Suspect relationships.
- Timeline information.

However, avoid making the entire interface look like a cluttered conspiracy board.

The board should be organized, readable and expandable.

# 9. ANIMATION STYLE

This is a particularly important component.

We want the application to feel alive, but not constantly animated.

**Animation should add personality, atmosphere and feedback. It should never become visual noise.**

The animation direction should be cinematic, fluid and restrained.

## A. Character animation

Characters should have subtle, believable movements.

Examples:

- Natural blinking.
- Slight head movements.
- Gentle breathing.
- Eye tracking.
- Small posture adjustments.
- Subtle changes in expression.
- Controlled speaking animations.

Avoid exaggerated cartoon movements.

Characters should feel like actors in an animated mystery film.

Their expressions should communicate suspicion, discomfort, confidence, nervousness and deception.

## B. Environmental animation

Environmental movement should be subtle.

Examples:

- Candle flames gently flickering.
- Fireplace flames moving naturally.
- Slight movement in curtains.
- Dust particles in warm light.
- Subtle reflections.
- Gentle atmospheric movement.

Do not animate everything.

The world should feel alive without distracting from the investigation.

## C. Interface animation

UI interactions should be quick, polished and intentional.

Suggested animation timings:

| Interaction | Duration |
|---|---:|
| Button hover | 120–180ms |
| Button press | 100–150ms |
| Panel transition | 250–350ms |
| Page transition | 350–500ms |
| Evidence reveal | 400–650ms |
| Character introduction | 500–800ms |
| Dialogue reveal | 20–35ms per character |
| Background ambient movement | Continuous, very subtle |

Use natural easing curves.

Avoid excessive bouncing, elastic transitions and spring effects.

## D. Animation characteristics

Prefer:
- Smooth ease-in-out.
- Subtle opacity transitions.
- Gentle scale changes.
- Small positional movements.
- Natural camera movement.
- Cinematic fades.
- Controlled depth transitions.

Avoid:
- Constant pulsing.
- Large bouncing buttons.
- Excessive particle effects.
- Overly dramatic transitions between every screen.
- Unnecessary loading animations.

# 10. THE 3D VISUAL INTEGRATION

The 3D world is a defining component of the application.

Blender assets should be integrated directly into the interface wherever practical.

We need to preserve the visual relationship between:
- Character models.
- Environment renders.
- Evidence objects.
- Character portraits.
- Background imagery.

### Important distinction

Not every application screen needs a live 3D scene.

Use the right approach for the experience.

**Rendered images:**
- Character portraits.
- Case artwork.
- Environment backgrounds.
- Evidence thumbnails.
- Decorative scene imagery.

**Interactive 3D:**
- Characters where animation is required.
- Objects that players can rotate or inspect.
- Interactive environments.
- Special cinematic sequences.

This allows us to achieve high visual quality without making the entire application unnecessarily expensive to render.

### Image presentation

Character imagery should:
- Have consistent framing.
- Use consistent lighting.
- Maintain visual proportions.
- Preserve the original color grading.
- Avoid awkward cropping.

Where appropriate, use transparent character renders to place characters directly into UI compositions.

# 11. SCENE COMPOSITION

This is one of the most important rules throughout the entire application.

**One scene = one hero subject.**

Every screen and major visual composition needs a clear focal point.

Examples:

- One character.
- One piece of evidence.
- One important location.
- One central narrative moment.

Do not fill the screen with competing imagery.

The background should support the subject.

The UI should support the user's next action.

The primary visual should always be immediately recognizable.

Use:
- Large visual subjects.
- Clean compositions.
- Restrained supporting elements.
- Intentional negative space.
- Cinematic framing.
- Depth and lighting.

# 12. BUTTONS, PANELS AND COMPONENTS

Components should feel like part of the same visual system.

### Buttons

Primary buttons:
- Dark walnut or burgundy surfaces.
- Warm ivory text.
- Subtle border treatment.
- Slight hover brightness.
- Small movement on interaction.

Secondary buttons:
- Transparent or muted surfaces.
- Restrained borders.
- Clear text hierarchy.

Avoid:
- Bright gradients.
- Oversized pill buttons everywhere.
- Excessive gold borders.
- Generic SaaS styling.

### Panels

Panels can use:
- Deep charcoal.
- Dark walnut.
- Aged parchment.
- Subtle surface textures.

Avoid putting everything inside a card.

Use cards only when they create meaningful grouping.

### Borders and decoration

Use:
- Thin dividers.
- Subtle brass details.
- Restrained corner treatments.
- Occasional decorative rules.
- Small historical motifs.

Avoid excessive ornamentation.

# 13. RESPONSIVE DESIGN

The application should work across desktop, tablet and mobile.

Desktop:
- Immersive visual compositions.
- Larger environment imagery.
- Side investigation panels.
- Spacious layouts.

Tablet:
- Simplified side panels.
- More compact navigation.
- Maintain visual hierarchy.

Mobile:
- Focus on one primary action.
- Vertical character and evidence presentation.
- Collapsible investigation details.
- Touch-friendly controls.
- Minimal persistent navigation.

The mobile experience should feel intentionally designed rather than a compressed desktop layout.

# 14. SOUND AND ATMOSPHERE

Although this brief focuses on visual design, the application should eventually support an atmospheric audio system.

Potential elements:
- Soft fireplace ambience.
- Clock ticking.
- Rain against windows.
- Distant thunder.
- Subtle orchestral tension.
- Paper movement.
- Typewriter sounds.
- Footsteps.
- Character dialogue.

Audio should be optional and adjustable.

Sound should reinforce the world without becoming intrusive.

# 15. TECHNICAL IMPLEMENTATION

Claude should inspect the existing application before making changes.

Do not unnecessarily replace existing architecture.

Preserve existing functionality and integrate the design system into the current project.

### Recommended approach

If the existing application uses React/Next.js:

- Use reusable React components.
- Establish centralized design tokens.
- Use CSS variables for colors and typography.
- Use Framer Motion or Motion for interface animation.
- Use optimized image assets.
- Use lazy loading for larger imagery.
- Use reusable character and evidence components.
- Keep animations performant.
- Respect reduced-motion preferences.

For interactive 3D, investigate:
- Three.js.
- React Three Fiber.
- GLB/glTF assets exported from Blender.

Do not introduce real-time 3D where a rendered image would produce a better experience.

### Suggested component architecture

```text
src/
├── components/
│   ├── layout/
│   │   ├── AppShell
│   │   ├── Navigation
│   │   └── PageTransition
│   │
│   ├── characters/
│   │   ├── CharacterPortrait
│   │   ├── CharacterScene
│   │   ├── CharacterDialogue
│   │   └── CharacterCard
│   │
│   ├── investigation/
│   │   ├── EvidenceViewer
│   │   ├── EvidenceCard
│   │   ├── EvidenceBoard
│   │   └── InvestigationJournal
│   │
│   ├── cases/
│   │   ├── CaseOverview
│   │   ├── CaseArtwork
│   │   └── CaseProgress
│   │
│   └── ui/
│       ├── Button
│       ├── Panel
│       ├── Modal
│       └── Typography
│
├── styles/
│   ├── tokens.css
│   ├── typography.css
│   ├── animations.css
│   └── globals.css
│
└── assets/
    ├── characters/
    ├── environments/
    ├── evidence/
    └── textures/
```

Adapt this architecture to the existing project rather than blindly creating duplicate systems.

# 16. IMPLEMENTATION PRIORITIES

Do not redesign every screen simultaneously.

Start by establishing one exceptionally polished application experience.

### Phase 1: Design foundation

Build:
- Color tokens.
- Typography system.
- Button system.
- Panel system.
- Navigation.
- Global spacing.
- Animation primitives.

### Phase 2: Main dashboard

Create the main landing experience.

It should feature:
- One dominant case visual.
- Case name and introduction.
- Continue investigation action.
- Character preview.
- Evidence preview.
- Investigation progress.

### Phase 3: Character experience

Create:
- Character introduction screen.
- Character portrait.
- Dialogue layout.
- Expression transitions.
- Character information panel.

### Phase 4: Investigation experience

Create:
- Evidence inspection.
- Evidence collection.
- Investigation journal.
- Suspect overview.
- Evidence board.

### Phase 5: Environmental integration

Integrate the Blender-created:
- Characters.
- Rooms.
- Buildings.
- Props.
- Evidence objects.

### Phase 6: Polish

Refine:
- Transitions.
- Hover interactions.
- Responsive behavior.
- Loading states.
- Audio.
- Accessibility.
- Performance.

# 17. HOW CLAUDE SHOULD WORK

Act as a senior product designer, creative director and frontend engineer.

Before implementing anything:

1. Inspect the existing application.
2. Understand its current structure.
3. Identify the main screens and user journeys.
4. Review existing assets.
5. Identify what should be preserved.
6. Establish the design system.

Then implement the experience incrementally.

Do not just produce a design proposal.

Build the actual working interface.

Use placeholder imagery only when necessary, and keep it organized so Blender assets can replace it later.

Do not invent complicated game mechanics or remove existing functionality in the name of visual design.

Prioritize visual consistency, usability and performance.

After implementing each major screen, inspect it visually and iterate.

# 18. FINAL CREATIVE DIRECTION

The application should feel like opening an old detective's journal and entering an animated mystery.

A player should be able to open the application and immediately feel the atmosphere.

They should see a beautifully composed character, an intriguing location or an important piece of evidence.

The interface should feel tactile and historical, while remaining modern, clean and intuitive.

The animation should feel like a high-quality animated film: expressive characters, subtle environmental movement and elegant transitions.

Every screen should have a clear purpose.

Every major visual should have a clear focal point.

Every interaction should feel deliberate.

**We are not designing a website that happens to contain a murder mystery. We are designing the interface through which players experience an entire murder mystery world.**