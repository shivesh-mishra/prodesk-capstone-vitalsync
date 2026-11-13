# Figma Build Guide (30-45 min)

The PNGs in `docs/wireframes/` are the layout reference. Figma link is mandatory, so rebuild them there.

1. Go to figma.com, create a Design file named **VitalSync Wireframes**.
2. Create 2 frame types: **Desktop 1280x800** and **Mobile 375x812**. Make one page per screen (6 pages).
3. Drag each PNG from `docs/wireframes/` onto the canvas and use it as a trace layer (lock it, 40% opacity).
4. Draw real frames/rectangles over it. Use Auto Layout for sidebar, cards, and lists.
5. Optional: install a free community kit (Shadcn UI kit / Material 3) from Resources -> Community. Customize the layout, as the brief requires.
6. Styles: Primary `#2563EB`, background `#F8FAFC`, text `#0F172A`, font Inter, radius 8px.
7. Each screen needs BOTH desktop and mobile frames.
8. Click **Share** -> set **Anyone with the link can view** -> copy link.
9. Paste the link in README.md (2 places: top and Section 7).

## Quick UX checks (frontend evaluators look for these)
- One primary action per screen
- Status colors: confirmed = green, pending = amber, cancelled = red
- Touch targets 44px+ on mobile
- Empty states (no appointments yet) and error states on auth
