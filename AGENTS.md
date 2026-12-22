# Working on Everchime

Read [the art direction](docs/art/MODELING.md) before touching character, creature, environment, animation or icon assets.

## Item art

**Every distinct item ID must have a unique painted icon.** This includes poor-quality vendor junk, profession ingredients and intermediates, quest finds, starter gear, variants and rewards. Use the same icon for that item everywhere it appears, from the bag to the loot window. Reserve every class variant of a dyed item. Never reuse another item's tile, paste a duplicate onto a different sheet, or rely on recolouring, a rarity border, a count or a badge to make it look different.

**The approved style reference is [harvest.png](client/assets/icons/harvest.png).** Open that file before making icons. Use it as the primary visual reference when generating new sheets. Keep the low-detail painted fantasy style. Paint one large recognizable silhouette on a dark ink-blue brushy background with firm contours, chunky matte gouache facets and three to five broad value shapes. A small nick, tilt or fold gives the object its own character. Avoid glossy HD rendering, small decorative noise, white rim lights, text, gradients and VFX. Check each crop at 32 pixels alongside the harvest icons.

Use the grid and [recorded prompts](docs/art/ICON-SHEETS.md) to plan item art. Identify each item by sheet and zero-based tile. Register each atlas with the art compiler, run the item icon checks and verify the actual item in the native client. Missing cells, duplicate art, out-of-bounds indices, misaligned grids and placeholder icons are release bugs.

## Models and animation

Sculpt an original continuous silhouette and use weighted deformation across moving joints. Model changes of plane, thickness, asymmetric details, fabric tension and wear. Keep equipment removable. Avoid assemblies of default shapes for anatomy, buildings, foliage and furniture. Test the game camera, portrait and equipment view, then check contact and clipping through a complete movement cycle. Use the repo's original designs and assets.

## Build and verification

Follow the current Rust workspace and shared simulation structure in [the architecture guide](docs/ARCHITECTURE.md). Keep server authority, native prediction, collision and art in agreement. Run local tests with `EVERCHIME_TEST_SILENT=1`. Gallery scenes run offscreen. Keep local account saves, signing material and build outputs out of Git.

The owner's Windows desktop is in active use. Prefer the existing GitHub Actions runners for full builds, multi-client tests and packaging. Keep local verification lightweight, silent and sequential. Avoid running multiple builds, game sessions or world compilers on this machine while it is being used.
