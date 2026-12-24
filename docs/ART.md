# Everchime art sources

The native Rust client draws the playable world, character portraits and equipment previews with a real-time wgpu renderer. The authoring tools build the sculpted characters, clothing, structures, props and foliage from original meshes. The map is drawn from the actual heightfield, roads, bridges and buildings during the build. The illustration at login, icons and material sheets are generated art. The same equipped model appears in the world and character frame.

## Interface, surfaces and plants

[The briefs](art/INTERFACE.md) for all of these paintings are kept word for word.

| Folder | What it holds | Made with |
| --- | --- | --- |
| `client/assets/interface` | The painted furniture of every window, the emblems of the menu and the logo | `tools/art/cutout.py kit` |
| `client/assets/interface/paths` | One backdrop behind the talents of each class and path | 768 pixels square |
| `client/assets/textures/surfaces` | 25 surfaces for ground, walls, roofs, cloth and metal | `tools/art/seamless.py` |
| `client/assets/textures/plants` | Four sheets with four plants each | `tools/art/cutout.py plants` |

`client/src/render/atlas.rs` lists the surfaces and puts each in a layer of its own with smaller copies for the distance. The old sheet `tiles.png` stays in the repository as the reference for their style and is not packed into the game.

## v0.11.0 people, places and wildlife

All new models in this release are written in the repository. No new item icons were needed. The new spells and talents use tiles of the existing painted sheets, and no spellbook shows the same picture twice. Follow [the model brief](art/MODELING.md) for clothes, buildings and creatures.

| To review | Gallery scenes |
| --- | --- |
| Player | `hero-<class><style><tier>` with `-back`, `-face`, `-run0`, `-walk0` or `-ride` |
| Residents | `folk-<id>`, `folk-<id>-face`, and `work-<id>` for the people of the yards |
| Enemies | `study-<kind>-side`, `mob-<kind>`, and `home-<boss>` or `home-<boss>-wide` for a boss at its lair |
| Farm animals and pets | `stock-<kind>-side`, `herd-<kind>` and `paddock0` for the horses |
| Towns | `street-<id>` and `sky-<id>`, with 1, 2 or 3 for the other sides |
| Spells | `art-<key>`, with `-begin`, `-early` or `-late` |
| Talents and spellbook | `tree<class><path>`, `book<class>` and `fork<class><path>` |

Name the scenes you need. Without a name, `tools/gallery.mjs` renders all of them.

## v0.5.0 art direction

Use [harvest.png](../client/assets/icons/harvest.png) as the painting reference for new icons. Read [AGENTS.md](../AGENTS.md) and [the model brief](art/MODELING.md) first. The approved treatment is a single bold object, matte gouache facets, a strong outer contour and a few groups of light and dark on a brushy blue ground. Inspect at bag size. Every item has its own painting. A change of colour, badge or border does not make an icon unique.

The new item atlases were painted with the built-in image generation tool. [Recorded art prompts](art/ICON-SHEETS.md) describe their order and visual references. The 405 item IDs occupy 408 distinct cells because the starter tunic has four class dyes. The compiler reserves each cell and the client tests also compare decoded art. [The contact sheet](../snapshots/0.5.0/items.png) shows what the game actually crops at 32 pixels.

| Sheet | Contents |
| --- | --- |
| harvest | Timber, flowers, ore, fish, excavated and hunted materials |
| workbench | Prepared parts for the seven workshop trades |
| provisions | Food, elixirs and treatments for tools |
| stories, heirlooms | Quest objects, rings, charms and bags |
| armory | Nine weapons for each class |
| vestments | Six outfits of six wearable pieces each |
| castoffs | Sellable finds |
| guilds | Permanent tools, materials found with them and commissioned articles |
| company | Twelve companions and four riding looks |

For models, start with a connected control cage and shape the silhouette from all sides. See `tools/art/models/people/body.mjs`, `tools/art/models/destrier.mjs` and `tools/art/models/wild/` for the bodies. The shoulder, wrist, pelvis and ankle use blended joints. Separable clothes follow the underlying surface. The shared mount and rider tests cover seated contacts through the stride. Inspect straps and armour in the moving client as well.

Buildings use a local plan shared with collision. `tools/art/world/homes.mjs` builds the shell, while `woodwork.mjs`, `keepsakes.mjs` and `fireside.mjs` furnish the rooms. Timber thickness, joinery, heraldry and wear should match the owner and place. For in-game checks, run `node tools/gallery.mjs arrival canopy lanterns watch oath reflection inside collection gearlook` with `EVERCHIME_EXE` set to the built game. F10 hides the interface in play and F12 saves the world without chat or labels.

## v0.4.0 passes, wildlife and equipment

`client/assets/icons/passes.png` is a 4 × 4 atlas made with the built-in image generation tool using `items.png` and `outfit.png` as visual references. This records the original sources for that release. Follow the current harvest reference for new work. Use a dark blue painted field, strong contours, a single large silhouette and a few broad planes of colour. Check the result at bag and buff sizes. A glossy surface, white rim or fine decorative texture becomes noise at those sizes.

| Row | Left to right |
| --- | --- |
| Quest finds | Quill, crown, letter, kettle |
| Materials | Wing, amber, claw, horn |
| Supplies | Cloth, pouch, cordial, crab cakes |
| Rewards | Ring, pendant, stew, garnet |

The authoring modules in `tools/art/models` generate separate meshes for the horse, four new wildlife families, the hunting packs and each armed faction. Clothing slots, charms, rings and luggage use the same local joints across outfits. The horse has a saddle pivot, bridle and moving stirrups. The rider's hip and boot targets use those same positions.

Run `node tools/gallery.mjs goods trainer ride road0 party fishers mob-reeve mob-queen highpass` with `EVERCHIME_EXE` set to the current native build to compare a selection of scenes. The gallery renders scripted encounters from a disposable realm to `tmp/gallery`.

## v0.3.0 clothing and spell icons

The authoring modules under `tools/art/models/people` build simple clothes and the four initiate weapons independently of class armor. The equipped slots select the visible pieces. The game uses an unarmed stance for empty weapon slots.

Two square 4 × 4 atlases were created with the built-in image generation tool. They use bold silhouettes and hand-painted highlights so the same symbols work on the bar and in tooltips.

- `client/assets/icons/arts.png` contains four rows of class spells in Sunwarden, Riftweaver, Thornkeeper and Stormstrider order. Each row moves from ground spell to interrupt or cleanse, defense and finisher.
- `client/assets/icons/supplies.png` contains six passive talent icons, cotton trousers, soft shoes, the four starter weapons and four class-dyed homespun tunics.

## `client/assets/art/haven.png`

Mode generate using built-in image generation.

```text
Spectacular ultra-wide 16:9 painted environment backdrop for a high fantasy RPG character selection screen. Polish of a major fantasy game's cinematic illustration. Exquisite intricate painterly fantasy key art, evocative, ethereal golden late afternoon with god rays from the left, orange gold autumn oak trees on near left and right framing scene, deep petrol-blue shadows, teal blue sky with spectacular billowing clouds. View from a high terrace overlooking a deep misty forest valley. A dramatically tall soaring medieval white stone bell tower with steep blue shingled turrets, golden brass bell, long blue heraldic banners, and a cozy little timber framed village with orange and blue roofs on an elevated ridge ON THE LEFT THIRD, above a winding river, mountains and snowy crags fading into sky. A flock of birds. CENTER must be soft, bright, distant golden atmospheric mist over a faraway mountain range to place a foreground character later. Low foreground bottom edge has an ancient abandoned flat round engraved grey stone terrace floor with a few scattered maple leaves, flanked by lush wildflowers and rocks; soft muted light in the foreground. Dark vignette at the lateral sides. Beautiful color harmony. Full-bleed original environment, absolutely no characters, no people, no text, no interface, no frame or borders.
```

## `client/assets/icons/spells.png`

Generated for Everchime with the built-in image generation tool.

Create an ORIGINAL stylized hand-painted game sprite atlas, exactly FIVE columns by FOUR rows. Aspect ratio 5:4 wide. Strict straight 5×4 grid, 20 equal square icons, edge-to-edge touching. No gaps, no frames, no bevels, no text, no numbers. Consistent hand inked character and muted jewel-color flat gouache technique like traditional early-2000s computer fantasy RPG game icons. Low detail! These will appear tiny, each icon a bold graphic with one big easy-to-read magical symbol nearly filling the tile. Confident near-black contour line, chunky broad simplified brush planes, limited 4 or 5 values, warm ivory painted highlight edge, large dark colorful shadows. Use very few small details. Vivid silhouettes, dark navy edges. Absolutely no speckling, tiny lines, stars, sparks, rendering grain, bevel frame, photo detail, hard glossy reflections, 3D, white background or photorealism. Strong dynamic diagonal composition within each square. Each tile has a simple painted dark color field at edges and two thick action strokes. Each row has its own palette.
Exact layout order from left to right.
Top row of 5 amber and deep burnt red squares: blazing gold spearhead in flight diagonally up right; heraldic blue shield with a gold sun disk; three thick gold metal chain links racing diagonally; ringing golden temple bell; broad white firebird wings on red.
Second row of 5 lavender and deep aubergine squares: white-violet shooting star with a purple tail; big bright purple crystal breaking in two; hooded mage dissolving left into two echo silhouettes; sucking black spiral ringed with violet light; simple golden hourglass holding violet sand.
Third row of 5 jade and dark forest green squares: coiling bright green thorny vine; unfurling cream lily; snarling emerald spirit wolf head; twisted woody roots springing up; pale rain falling on a green leaf.
Fourth row of 5 cyan and deep blue squares: silver arrow trailing electric blue light; two crossed glowing arrows; open silver trap teeth; one sweeping white feather in flight; forked lightning bolt falling from a storm cloud.
All twenty images equal size with all four outer edges full-bleed.

## `client/assets/icons/items.png`

Generated for Everchime with the built-in image generation tool.

Create a perfectly SQUARE sprite atlas of original retro hand-painted game inventory icons. Exactly SIX columns and SIX rows, 36 small equally-sized square cells grid 6x6. Edge to edge touching with no margin and a subtle near-black hairline grid. Do NOT include any frames, borders, bevels, labels, letters or text. All objects centered within their tile with a small amount of safe space. All tiles are dark muted navy blue gouache backgrounds with subtle paint strokes. Bold simplified low-detail vintage fantasy RPG inventory symbols optimized to be seen at tiny sizes. Each image designed with a single big chunky slightly exaggerated beautifully silhouetted subject and very few details, shape design like a traditional early 2000s computer RPG. High contrast, painted by hand with opaque matte gouache and dark ink contour. Chunky broad chiseled brush planes, limited 4 or 5 values, warm ivory highlights painted sparingly, jewel colors, deep colored shadows, no bloom, no white background, no glitter, no glossy 3D or photorealism. ONE object per tile, fill each cell with a large recognisable object at an expressive angle. The following order is important.
First row left to right — golden spear head and haft, short purple crystal wand, nature staff with green leaf, blue curved longbow, bright winged steel helm, plate cuirass.
Second row — brown leather hand glove, tall boot, chunky gold ring with red stone, blue sun medallion, little brown messenger satchel, round red potion flask with a cork.
Third row — round blue potion with cork, oval loaf of golden bread, whole cooked silver fish, copper ore rocks, green bunch of herbs, purple lily flower.
Fourth row — folded tan leather hide, large ivory fang, silver metal ingot, blue crystal shard, brass church bell, cream envelope with red wax.
Fifth row — brown hood, purple robe, metal gauntlet, winged boot, jade green ring, large leather backpack with bedroll.
Sixth row at bottom — brown horse head, blue teleport stone with white spiral, rolled parchment, pickaxe, open book, pile of gold coins.
Strict 6x6. No gaps. No letters or digits anywhere.

## `client/assets/textures/leaves.png`

Mode generate using built-in image generation.

```text
Square transparent game texture atlas. Exactly 2x2 grid with four isolated foliage cutouts separated with ample TRANSPARENT padding. Each cutout occupies one quadrant and has NO background. Premium stylized fantasy MMORPG hand painted full color game foliage with gorgeous dappled sunlit edges, brightly colored yellow green at the top, deep cool forest shadows at bottom. Top left: a dense fluffy roughly circular arching mass of lush green oak branches and thick clusters of many leaves for the crown of a tree, individual broad leaves distinct around the silhouette NO TRUNK. Top right: a flat, wide spruce bough fan with many branching pointed sprays of evergreen needles, NO TRUNK. Bottom left: a long lush tuft of tapering bright green meadow grass growing upwards from a horizontal base no ground. Bottom right: a horizontal patch of violet and white woodland wildflowers on narrow green stems with leaves growing upwards, no ground. Four cutouts with negative space, only foliage, each isolated, no scenery, no text, transparent background.
```

## `client/assets/textures/tiles.png`

Mode generate using built-in image generation.

```text
Create a square 4x4 texture atlas for an ORIGINAL high fantasy MMORPG, 16 full bleed square seamless tileable TEXTURES in a strictly aligned 4 column by 4 row grid. Every cell exactly 25% of width and height, absolutely NO margins or gaps. No text. All directly orthographic, evenly lit diffuse albedo material swatches like richly hand painted stylized fantasy game art. Chunky brush strokes, atmospheric, beautiful hand-painted edge highlights, scratches, moss, form shadows, no photo. Colorful and medium-light value. Row 1: lush light leafy green meadow grass blades with small clovers, dry golden ochre earth path, irregular warm gray cobblestone street, dense emerald mossy grass. Row 2: rustic warm stone masonry blocks wall, cream plaster stucco, warm honey oak parallel vertical wood planks, dark brown rugged vertical tree bark. Row 3: scalloped overlapping blue teal slate roof shingles, scalloped overlapping warm russet red roof shingles, craggy cool gray rock, blue green rippling water. Row 4: brushed worn golden brass metal, dark blue forged steel, russet brown embossed leather, royal blue cloth with subtle woven pattern. Every cell shows ONLY an uninterrupted tile of the material, perpendicular view, no objects, no backgrounds. Exact 4x4 grid.
```

## `client/assets/textures/skins.png`

Mode generate using built-in image generation.

```text
2x2 square game face texture atlas, four close-up FACES for original fantasy MMORPG human 3D head models. Exactly 4 equal edge-to-edge square panels. All faces perfectly symmetrical and looking straight at the camera from the front for UV diffuse face mapping. NO TILT. Each square is an extreme closeup crop showing ONLY a face from the middle of the forehead down to the chin and side to side temple to temple. Fill each square with facial skin, NO HAIR on head, no ears, no background, no clothing, no neck, no helmets or accessories. Eyebrows and eyes in upper third at 35 percent height of each tile, lips at 76 percent height. Handsome bold stylized fantasy hero art in painted 3d game texture style, sharp dramatic brows, intense large eyes, soft ambient occlusion, even warm lighting, neutral determined expression. Top left fair skinned blond young adult male knight with brown eyebrows blue eyes and subtle stubble. Top right beautiful fair-skinned young adult woman elf with violet eyes, dark eyebrows, freckles and rose lips. Bottom left beautiful deep brown skinned adult woman with luminous green eyes, and golden druid face paint. Bottom right rugged light tan male hunter with green eyes, dark eyebrows and a short trimmed dark brown full beard. Ensure exactly 2x2 grid of four perfectly aligned full bleed faces, same eye position, no text.
```
## `client/assets/icons/heroics.png`

Generated for Everchime with the built-in image generation tool.

Create an ORIGINAL stylized hand-painted game sprite atlas, exactly FOUR columns by FOUR rows. Aspect ratio 1:1 square. Strict straight 4×4 grid, 16 equal square icons, edge-to-edge touching. No gaps, no frames, no bevels, no text, no numbers. Consistent hand inked character and muted jewel-color flat gouache technique like traditional early-2000s computer fantasy RPG game icons. Low detail! These will appear tiny, each icon a bold graphic with one big easy-to-read magical symbol nearly filling the tile. Confident near-black contour line, chunky broad simplified brush planes, limited 4 or 5 values, warm ivory painted highlight edge, large dark colorful shadows. Use very few small details. Vivid silhouettes, dark navy edges. Absolutely no speckling, tiny lines, stars, sparks, rendering grain, bevel frame, photo detail, hard glossy reflections, 3D, white background or photorealism. Strong dynamic diagonal composition within each square. Each tile has a simple painted dark color field at edges and two thick action strokes. Each row has its own palette.
Exact layout order from left to right.
Each column uses a particular palette: first column warm radiant gold on burnt red, second column luminous lavender on dark violet, third column chartreuse and jade on dark forest green, fourth column electric cyan on dark blue.
Top row left to right — twin interlocking gold shields with blinding sun between, lavender hourglass entwined with a crescent moon, bright green plant seed with two leaves protected by soft pale green hands, cyan glowing falcon diving toward viewer.
Second row — golden winged sun, purple crystal fracturing into two violet stars, bright pink lily in two green leaves, lightning with three white wind trails.
Third row — gold brass bell ringing, two ghostly violet faces in profile, green wolf pawprint, silver feather in a bright blue arrowhead.
Bottom row — red claw swipe, purple cracked skull, yellow-green thorny vines, blue snowflake frostbite.
EXACTLY sixteen square tiles in a 4x4 grid. No borders, no margins. Strong readability on miniature icons.

## `client/assets/icons/outfit.png`

Generated for Everchime with the built-in image generation tool.

Create a perfectly SQUARE sprite atlas of original retro hand-painted game inventory icons. Exactly FOUR columns and FOUR rows, 16 equally-sized square cells grid 4x4. Edge to edge touching with no margin and a subtle near-black hairline grid. Do NOT include any frames, borders, bevels, labels, letters or text. All objects centered within their tile with a small amount of safe space. All tiles are dark muted navy blue gouache backgrounds with subtle paint strokes. Bold simplified low-detail vintage fantasy RPG inventory symbols optimized to be seen at tiny sizes. Each image designed with a single big chunky slightly exaggerated beautifully silhouetted subject and very few details, shape design like a traditional early 2000s computer RPG. High contrast, painted by hand with opaque matte gouache and dark ink contour. Chunky broad chiseled brush planes, limited 4 or 5 values, warm ivory highlights painted sparingly, jewel colors, deep colored shadows, no bloom, no white background, no glitter, no glossy 3D or photorealism. ONE object per tile, fill each cell with a large recognisable object at an expressive angle. The following order is important.
First row left to right — cream linen long sleeve laced shirt, bright teal blue long sleeve sailor's shirt with golden neckline, leather brown trousers with both legs and belt, steel-blue chainmail trousers with both legs and belt.
Second row — silver lance with a bright orange gem in spearhead, silver violet twisted magic scepter, wooden green druid staff with silver leaves, blue recurved longbow with a silver grip.
Third row — ornate dark golden sun lance with huge sunburst on top, opulent black purple star wand with amethyst, glowing emerald twisted tree bough staff with budding flowers, indigo bow laced with lightning.
Fourth row — pink and silver whole freshwater fish on its side, a glass jar of glowing green sap, rich purple amethyst in rough stone, a cyan faceted waystone with golden wings.
Exactly 16 icons in 4x4 with no gaps, every tile occupies a whole quadrant of a quadrant. No letters or digits anywhere. No grid outline, no bevels, no white or transparent background, no frame.
