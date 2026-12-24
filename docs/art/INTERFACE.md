# Painted interface, surfaces and plants

Codex painted every picture on this page with its built-in image generation from the briefs below. References were the game's own icon sheets and screenshots. `tools/art/cutout.py` and `tools/art/seamless.py` turned the paintings into game files. Paint a replacement from the same brief and run the same tool.

```text
python tools/art/cutout.py kit <folder with pieces> client/assets/interface
python tools/art/cutout.py plants <sheet.png> client/assets/textures/plants/<name>.png
python tools/art/seamless.py <painting.png> client/assets/textures/surfaces/<name>.jpg
```

Talent backdrops in `client/assets/interface/paths` are 768 pixels square. Their file name is the name of the class or path in lower case without spaces.

## Interface kit

### Interface kit, brief 1

````text
# Painted interface pieces for Everchime, an original fantasy MMORPG

You are the painter of this game. Paint every piece below with your built-in image generation tool, ONE picture per piece, at the largest size the tool gives. Do not draw them with code.

`style-icons.png` shows the approved painting style of the game: matte gouache, firm contours, chunky facets, three to five broad value shapes, hand-made character. The `shot-*.png` pictures show the interface now: flat dark panels with thin gold lines. The new pieces replace those flat parts. The game is about old bells, a warm harbour town and forgotten music. Materials of the interface: dark ink-blue leather and lacquered wood, old bronze and brass with worn edges, small bell, leaf and chime motifs. Rich, but calm: text and icons must stay the most visible thing on screen. Original designs only, nothing that copies another game.

Rules:
- Straight from the front, no perspective, no text, no letters, no signature.
- Soft light from the upper left. Matte, no lens flares, no glow, no plastic gloss.
- Pieces marked CUTOUT stand alone on a completely flat pure magenta background (#FF00FF), also inside every opening. No shadow, glow or gradient on the magenta, and no magenta or pink tones in the piece itself. Leave a margin of at least 4% around the piece.
- Pieces marked FULL cover the whole picture, evenly lit from corner to corner with no vignette and no border, and must tile: left continues at right, top at bottom.
- Symmetry matters where the text asks for it.

Look critically at every result. If it breaks a rule, paint it again (at most three retries). Save the final as PNG in this folder under the exact name. Finish by writing `done.txt` with one line per picture: name and how you judge it. Do not change other files.

## The pieces

### leather.png
FULL, square. The background of every window: very dark ink-blue leather (around #161e2b) with a soft painted grain, faint broad brush strokes and barely visible embossed leaf scrolls. Very low contrast, because white text lies on top.

### parchment.png
FULL, square. A page of old warm parchment, soft fibres, faint stains and brush strokes, light cream to straw. Low contrast, because dark ink text lies on top.

### frame.png
CUTOUT, square. An empty square window frame. Slim bars of dark lacquered wood edged with old brass on all four sides, each bar about 3% of the picture wide, perfectly straight and the same all along the side. Four identical ornate brass corner pieces, each about 13% of the picture, with a curling leaf and one small round bell. The large opening in the middle is flat magenta. Perfectly symmetric left-right and top-bottom.

### plaque.png
CUTOUT, wide 3:1. A horizontal title plate: dark ink-blue lacquered wood with a slim brass rim and pointed ornamental ends with a small leaf. The middle 60% is plain, straight and even, because a title comes there. Symmetric left-right.

### button-red.png
CUTOUT, wide 3:1. A rectangular button face with slightly clipped corners: deep crimson lacquer with a soft painted light at the top edge and darker bottom, slim worn brass rim, tiny brass studs in the corners. Middle plain and even. Symmetric.

### button-blue.png
CUTOUT, wide 3:1. Exactly the same button shape as a red one would have, but in dark slate-blue leather with the same slim worn brass rim and tiny studs. Middle plain and even. Symmetric.

### slot.png
CUTOUT, square. An empty item slot: a square recess of dark blue-black slate with a soft inner shadow, a slim bevelled dark bronze rim, slightly rounded corners. The rim is about 6% of the width. Nothing in it.
````

### Interface kit, brief 2

````text
# Painted interface pieces for Everchime, an original fantasy MMORPG

You are the painter of this game. Paint every piece below with your built-in image generation tool, ONE picture per piece, at the largest size the tool gives. Do not draw them with code.

`style-icons.png` shows the approved painting style of the game: matte gouache, firm contours, chunky facets, three to five broad value shapes, hand-made character. The `shot-*.png` pictures show the interface now: flat dark panels with thin gold lines. The new pieces replace those flat parts. The game is about old bells, a warm harbour town and forgotten music. Materials of the interface: dark ink-blue leather and lacquered wood, old bronze and brass with worn edges, small bell, leaf and chime motifs. Rich, but calm: text and icons must stay the most visible thing on screen. Original designs only, nothing that copies another game.

Rules:
- Straight from the front, no perspective, no text, no letters, no signature.
- Soft light from the upper left. Matte, no lens flares, no glow, no plastic gloss.
- Pieces marked CUTOUT stand alone on a completely flat pure magenta background (#FF00FF), also inside every opening. No shadow, glow or gradient on the magenta, and no magenta or pink tones in the piece itself. Leave a margin of at least 4% around the piece.
- Pieces marked FULL cover the whole picture, evenly lit from corner to corner with no vignette and no border, and must tile: left continues at right, top at bottom.
- Symmetry matters where the text asks for it.

Look critically at every result. If it breaks a rule, paint it again (at most three retries). Save the final as PNG in this folder under the exact name. Finish by writing `done.txt` with one line per picture: name and how you judge it. Do not change other files.

## The pieces

### ring.png
CUTOUT, square. A round frame for a minimap: a ring of old brass and dark wood, about 9% of the diameter thick, with engraved small leaf scrolls, a slightly larger ornament at the top with a small bell, and three small studs at left, right and bottom. The inside of the ring is flat magenta and perfectly circular, centred in the picture.

### medallion.png
CUTOUT, square. A round portrait frame: a ring of old brass, about 10% of the diameter thick, simple and sturdy with a dark inner edge and a small leaf at the lower left and right. Inside flat magenta, perfectly circular and centred.

### cap-left.png
CUTOUT, square. The left end ornament of the action bar at the bottom of the screen: a proud bronze kingfisher with folded wings sitting on an old bell that hangs in a curl of oak leaves, facing right. Compact sturdy silhouette, flat base at the bottom, flat vertical edge on its right side where the bar begins. Old bronze and brass with dark blue shadows.

### bar.png
CUTOUT, very wide 3:1. The backdrop of an action bar: a long low tray of dark lacquered wood with a brass rim along the top and bottom, plain and even along its whole length, no divisions, no ornaments in the middle. Straight.

### badge.png
CUTOUT, square. A small round level badge: dark ink-blue enamel disc in a sturdy brass rim with four tiny notches. The disc is empty and even.

### fill.png
FULL, wide 3:1. The painted fill of a health bar in neutral light grey (it will be tinted by the game): a soft horizontal liquid texture, lighter upper third, darker lower edge, a few long soft horizontal brush streaks. No border.

### divider.png
CUTOUT, very wide 3:1. A slim horizontal ornament line: a thin brass line tapering to both ends with a small bell between two leaves in the exact middle. The line is thin, about 3% of the picture height, the ornament at most 40% of the height. Symmetric.
````

### Interface kit, brief 3

````text
# Window furniture for Everchime, an original fantasy MMORPG

You are the painter of this game. Paint every piece below with your built-in image generation tool, ONE picture per piece, at the largest size the tool gives. Do not draw them with code.

`style-icons.png` shows the approved painting style of the game: matte gouache, firm contours, chunky facets, three to five broad value shapes, hand-made character. `style-kit.png` shows the interface pieces that are already in the game; the `shot-*.png` pictures show them in use. The game is about old bells, a warm harbour town and forgotten music. Original designs only, nothing that copies another game.

Look critically at every result. If it breaks a rule, paint it again (at most two retries). Save the final as PNG in this folder under the exact name. Finish by writing `done.txt` with one line per picture: name and how you judge it. Do not change other files.

Rules:
- Straight from the front, no perspective, no text, no letters, no signature.
- Soft light from the upper left. Matte, no lens flares, no glow, no plastic gloss.
- Exactly the materials of `style-kit.png`: dark ink-blue leather and lacquered wood, old bronze and brass with worn edges, small bell and leaf motifs. All pieces must look like one set made by the same hand.
- Pieces marked CUTOUT stand alone on a completely flat pure magenta background (#FF00FF), also inside every opening. No shadow, glow or gradient on the magenta, and no magenta or pink tones in the piece itself. Leave a margin of at least 4% around the piece.
- Pieces marked FULL cover the whole picture.

## The pieces

### header.png
CUTOUT, very wide (3:1 picture, the piece fills the width and about 40% of the height). The title rail of a window: a straight horizontal board of dark walnut and ink-blue lacquer with a slim brass rail along the bottom edge and a thinner one along the top. The left and right end are cut off straight, without any ornament. Everything between must look the same along the whole length, because the piece is stretched. Dark and calm, a light title lies on top.

### close.png
CUTOUT, square. A round button to close a window: a small dish of deep crimson enamel in a worn brass ring, with a simple bold brass X in the middle. Must read at 26 pixels.

### tab-on.png
CUTOUT, wide 3:1. A tab that hangs from the BOTTOM edge of a window: flat open top edge, both lower corners rounded, slim brass rim on the left, right and bottom side only. The face is warm crimson lacquer, softly lit. Middle plain, a title comes there. Symmetric.

### tab-off.png
CUTOUT, wide 3:1. Exactly the same tab in dark slate-blue leather with a duller bronze rim. Symmetric.

### card.png
CUTOUT, wide 3:1. The plate of one row in a list: dark slate-blue lacquer, a little lighter than the leather in the kit, with a very slim worn bronze rim and slightly clipped corners. Plain and even in the middle. Symmetric.

### card-on.png
CUTOUT, wide 3:1. Exactly the same plate when it is chosen: brighter brass rim and a face of warm dark amber-brown lacquer. Plain and even in the middle. Symmetric.

### check-off.png
CUTOUT, square. An empty tick box: a small square recess of dark slate with a bevelled brass rim. Must read at 22 pixels.

### check-on.png
CUTOUT, square. The same tick box with one bold brass check mark in it, painted with a broad brush.

### knob.png
CUTOUT, square. The knob of a slider: a small round brass button with a raised rim and a tiny bell engraved in the middle. Must read at 24 pixels.

### arrow.png
CUTOUT, square. A round button to turn a page: dark slate-blue enamel dish in a worn brass ring with one bold brass arrowhead that points to the RIGHT. Must read at 28 pixels.

### scroll.png
CUTOUT, tall 1:3. The grip of a vertical scroll bar: a slim upright brass bar with rounded ends and three small grooves in the middle. Symmetric.
````

### Interface kit, brief 4

````text
# Painted sheets and emblems for the interface of Everchime, an original fantasy MMORPG

You are the painter of this game. Paint every piece below with your built-in image generation tool, ONE picture per piece, at the largest size the tool gives. Do not draw them with code.

`style-icons.png` shows the approved painting style of the game: matte gouache, firm contours, chunky facets, three to five broad value shapes, hand-made character. `style-kit.png` shows the interface pieces that are already in the game; the `shot-*.png` pictures show them in use. The game is about old bells, a warm harbour town and forgotten music. Original designs only, nothing that copies another game.

Look critically at every result. If it breaks a rule, paint it again (at most two retries). Save the final as PNG in this folder under the exact name. Finish by writing `done.txt` with one line per picture: name and how you judge it. Do not change other files.

Rules:
- Straight from the front, no perspective, no text, no letters, no signature.
- Soft light from the upper left. Matte, no lens flares, no glow, no plastic gloss.
- Exactly the materials of `style-kit.png`: dark ink-blue leather and lacquered wood, old bronze and brass with worn edges, small bell and leaf motifs. All pieces must look like one set made by the same hand.
- Pieces marked CUTOUT stand alone on a completely flat pure magenta background (#FF00FF), also inside every opening. No shadow, glow or gradient on the magenta, and no magenta or pink tones in the piece itself. Leave a margin of at least 4% around the piece.
- Pieces marked FULL cover the whole picture.

## The pieces

### sheet.png
CUTOUT, square. One old sheet of warm cream parchment that fills the picture up to the margin: nearly straight sides with small nicks and soft folds, a slightly darker and worn outer edge (about 5% wide), clean and even in the middle, because long dark text lies on it. Low contrast inside.

### banner.png
CUTOUT, very wide (3:1 picture, the piece fills the width and about 45% of the height). The plate that appears when a player discovers a new region: a long ribbon of dark ink-blue leather with frayed pointed ends, a slim brass edge at the top and bottom, and in the middle of the upper edge one small old bell between two curling brass leaves. The face is plain and dark, a large title comes there. Symmetric.

### mark-new.png
CUTOUT, tall 1:2 shape in a square picture. A bold exclamation mark made of old gold with chunky painted facets and a dark ink contour. It floats above somebody who offers a quest. Must read at 24 pixels.

### mark-done.png
CUTOUT, the same for a question mark: bold, old gold, chunky facets, dark ink contour. The same size and weight as the exclamation mark.

### emblems.png
FULL, square. A regular grid of 4 columns and 4 rows of square paintings that touch each other without borders, gaps or frames, in exactly the style of `style-icons.png`: one large object on a dark ink-blue brushy background in every cell, centred, filling about 75% of the cell. From left to right, row by row:
1. a brass knight's helmet with a small blue feather; 2. a leather backpack with a brass buckle; 3. a rolled parchment with a red wax seal; 4. an open spellbook with blue ribbon;
5. a small golden tree with round leaves; 6. a hammer crossed with a pickaxe; 7. a brass guild seal with a bell stamped in it; 8. two clasped hands in gloves;
9. an unfolded map with a red cross; 10. a brass cogwheel; 11. a thick closed encyclopedia with a magnifying glass; 12. a letter closed with a blue seal;
13. a small heap of copper coins; 14. two crossed swords; 15. a brass hourglass; 16. an old ship's lantern that burns.

### slots.png
FULL, square. A regular grid of 4 columns and 3 rows of square paintings that touch each other without borders or frames. They show what belongs in an empty equipment slot: a quiet relief in dull dark bronze on an almost black ink-blue ground, very low contrast, one object per cell, centred, filling about 70% of the cell. From left to right, row by row:
1. hood; 2. simple shirt; 3. breastplate; 4. trousers; 5. pair of boots; 6. sword; 7. pair of gloves; 8. ring; 9. round amulet on a cord; 10. backpack; 11. saddle; 12. shield.

### alcove.png
FULL, tall 3:4. The place where a hero stands in the character window: a quiet stone alcove in an old bell tower, dark ink-blue shadow around the edges, soft warm light from above on the middle, a low round stone step at the bottom, a few brass chimes hanging high up in the dark. No person, no text. The middle is calm and dim, because a figure stands in front of it. Broad brushwork.
````

## Talent backdrops

### Talent backdrops, brief 1

````text
# Talent backdrops for Everchime, an original fantasy MMORPG

You are the painter of this game. Paint every piece below with your built-in image generation tool, ONE picture per piece, at the largest size the tool gives. Do not draw them with code.

`style-icons.png` shows the approved painting style of the game: matte gouache, firm contours, chunky facets, three to five broad value shapes, hand-made character.  The game is about old bells, a warm harbour town and forgotten music. Original designs only, nothing that copies another game.

Look critically at every result. If it breaks a rule, paint it again (at most two retries). Save the final as PNG in this folder under the exact name. Finish by writing `done.txt` with one line per picture: name and how you judge it. Do not change other files.

Rules for every picture:
- FULL, square, no border, no frame, no text, no letters, no people in the foreground.
- It lies behind rows of small round icons with light text. So it is DARK and quiet: overall brightness about 20%, low contrast, no bright spots larger than a coin. The strongest shape stands in the upper middle or at the edges. The lower half is calmer still.
- One clear mood and one dominant colour per picture, so a player recognises the path at a glance. Broad matte brushwork, chunky facets, depth in three layers.

`shot-talents.png` shows the window: every tree of icons gets its own picture behind it.

## The pictures

### sunwarden.png
An old hill fort at first light, dark stone, a banner with a rising sun in the wind. Deep ochre.

### dawnguard.png
A closed gate of bronze with a huge round shield above it, morning light between the bars. Dark gold on brown.

### highnoon.png
A bare hill road under a white midday sun seen through dust, one lance planted in the ground. Burnt orange.

### weaver.png
A dark weaving hall with an immense loom, threads that disappear in the height. Muted violet.

### riftbreaker.png
A night sky that is torn like cloth, long violet cracks, floating shards of stone. Deep purple.

### cinderheart.png
The inside of a burnt tower, glowing coals between black beams, sparks that rise. Ember red.

### thornkeeper.png
An ancient wood with leaning trees and a standing stone covered in moss. Dark green.

### barkhide.png
A bear's den between giant roots, claw marks in the bark, brown fur caught on thorns. Russet brown.
````

### Talent backdrops, brief 2

````text
# Talent backdrops for Everchime, an original fantasy MMORPG

You are the painter of this game. Paint every piece below with your built-in image generation tool, ONE picture per piece, at the largest size the tool gives. Do not draw them with code.

`style-icons.png` shows the approved painting style of the game: matte gouache, firm contours, chunky facets, three to five broad value shapes, hand-made character.  The game is about old bells, a warm harbour town and forgotten music. Original designs only, nothing that copies another game.

Look critically at every result. If it breaks a rule, paint it again (at most two retries). Save the final as PNG in this folder under the exact name. Finish by writing `done.txt` with one line per picture: name and how you judge it. Do not change other files.

Rules for every picture:
- FULL, square, no border, no frame, no text, no letters, no people in the foreground.
- It lies behind rows of small round icons with light text. So it is DARK and quiet: overall brightness about 20%, low contrast, no bright spots larger than a coin. The strongest shape stands in the upper middle or at the edges. The lower half is calmer still.
- One clear mood and one dominant colour per picture, so a player recognises the path at a glance. Broad matte brushwork, chunky facets, depth in three layers.

`shot-talents.png` shows the window: every tree of icons gets its own picture behind it.

## The pictures

### briarcaller.png
A walled garden where roses and thorn hedges have grown over everything, small lights between the leaves. Dark rose and green.

### wildheart.png
A still pond at dusk with lantern lilies that glow softly. Teal.

### fletcher.png
A workshop under a roof of branches, bundles of arrows, feathers, a half-finished bow. Olive and straw.

### hornet.png
A hollow tree full of paper nests, hundreds of small amber cells, a few wings. Dark amber.

### deadeye.png
A mountain pass seen along a very long valley, one far flag that moves in the wind. Slate blue.

### shadehand.png
Roofs of a harbour town at night with one open window. Ink blue.

### redhand.png
A narrow alley in red lantern light, a torn cloak on a hook, wet stones. Dark crimson.

### apothecary.png
A cellar with shelves full of bottles and hanging herbs, one green flame under a flask. Bottle green.
````

## Logo

````text
# Logo for the game Everchime

You painted the interface pieces in this folder (style-banner.png, style-close.png, style-emblems.png). Paint the logo of the same game in exactly that hand: chunky matte gouache facets, firm dark contour, warm gold and brass against deep ink blue, three to five broad value shapes, no gradients, no glow, no lens flares, no white rim light.

Save one file in this folder: `logo.png`, landscape, about 1800 x 900, on a perfectly flat pure magenta background (#FF00FF) with nothing else in the background, no shadow on it.

What is on it:
- The word EVERCHIME in capitals, spelled exactly E-V-E-R-C-H-I-M-E, nine letters. A sturdy fantasy serif with small wedge serifs and slight hand-cut irregularities. Gold faces with facets, a dark brown contour thick enough to read on a bright sky as well as on a dark one. It is the largest thing and fills almost the whole width.
- Above the middle of the word one cracked bronze bell with a single slender blue crystal as its clapper, and two short laurel sprays beside it. The bell overlaps the top of the letters slightly.
- Below the word a narrow ink-blue ribbon with brass edges and the words THE BROKEN CHOIR in small gold capitals, spelled exactly like that.

Everything is one connected emblem, centred, with a margin of at least 60 pixels to every edge. No other text, no frame.

Check your picture: read the letters one by one. If a letter is wrong, missing or doubled, paint it again. When it is right, write `done` into done.txt.
````

## Surfaces

### Surfaces, brief 1

````text
# Hand-painted surfaces for Everchime, an original fantasy MMORPG

You are the painter of this game. Paint 6 surface textures with your built-in image generation tool, ONE picture per surface, square, at the largest size the tool gives. Do not draw them with code and do not assemble them from the reference.

The attached `old-tiles.png` is the sheet the game uses now: 16 small tiles. It is the style reference. The new pictures replace those tiles at a much higher resolution, so keep that style: stylised hand-painted fantasy, like a high-end painted MMORPG. Matte gouache, confident broad brushwork, clear big shapes first, a few medium shapes, then sparing small detail. Slightly saturated, natural colours. Shapes have a painted light side (from the upper left, soft) and a painted darker underside so that they read as relief. No photo look, no noise, no plastic gloss.

`market.png` and `field.png` show the game from the player's camera. The ground is seen from about six metres, so shapes have to be readable and the picture has to stay calm when it repeats many times.

Rules for every picture:
- Straight from above (ground) or straight from the front (wall, roof, cliff). No perspective, no horizon, no objects standing up, no border, no frame, no text, no signature.
- It must tile: even brightness from edge to edge and corner to corner, no vignette, no single eye-catching object, no large light or dark patch. Spread the detail evenly. The left edge continues at the right edge and the top at the bottom.
- The whole square is covered with the material.
- No cast shadows from outside, no light beams.

After each picture look at it critically. If it has perspective, a vignette, a focal point, a photo look or empty parts, paint it again (at most two retries). Save the final as PNG in this folder under the exact name given. Finish by writing `done.txt` with one line per picture: name and how you judge it. Do not change other files.

## The surfaces

### meadow.png
Short lush meadow grass from above. Overlapping tufts of painted blades in three greens, tufts about a tenth of the picture wide, blades leaning in different directions. A few clover leaves and at most six tiny white or yellow flowers in the whole picture, evenly spread.

### clover.png
Deep soft moss and clover from above, darker and denser than a meadow, cushions of moss with round clover leaves between, a few tiny ferns. Rich green.

### earth.png
A trodden country path of dry earth from above. Warm mid-brown (NOT orange), softly pressed soil in broad flat strokes, shallow hoof and foot dents, a scattering of small half-buried pebbles, a few hair cracks. Calm.

### forest.png
Forest floor from above. Dark brown soil under layered fallen leaves in rust, ochre and olive, some needles and thin twigs, a little moss between. Leaves about a fifteenth of the picture wide.

### marsh.png
Wet marsh ground from above. Dark peaty mud with flattened reeds, moss cushions in olive, small still puddles with a dull sheen, thin roots.

### straw.png
Dry golden upland grass from above. Bent tufts of straw-coloured and ochre blades with some green at the roots and small heather sprigs in dusty purple, evenly spread.
````

### Surfaces, brief 2

````text
# Hand-painted surfaces for Everchime, an original fantasy MMORPG

You are the painter of this game. Paint 6 surface textures with your built-in image generation tool, ONE picture per surface, square, at the largest size the tool gives. Do not draw them with code and do not assemble them from the reference.

The attached `old-tiles.png` is the sheet the game uses now: 16 small tiles. It is the style reference. The new pictures replace those tiles at a much higher resolution, so keep that style: stylised hand-painted fantasy, like a high-end painted MMORPG. Matte gouache, confident broad brushwork, clear big shapes first, a few medium shapes, then sparing small detail. Slightly saturated, natural colours. Shapes have a painted light side (from the upper left, soft) and a painted darker underside so that they read as relief. No photo look, no noise, no plastic gloss.

`market.png` and `field.png` show the game from the player's camera. The ground is seen from about six metres, so shapes have to be readable and the picture has to stay calm when it repeats many times.

Rules for every picture:
- Straight from above (ground) or straight from the front (wall, roof, cliff). No perspective, no horizon, no objects standing up, no border, no frame, no text, no signature.
- It must tile: even brightness from edge to edge and corner to corner, no vignette, no single eye-catching object, no large light or dark patch. Spread the detail evenly. The left edge continues at the right edge and the top at the bottom.
- The whole square is covered with the material.
- No cast shadows from outside, no light beams.

After each picture look at it critically. If it has perspective, a vignette, a focal point, a photo look or empty parts, paint it again (at most two retries). Save the final as PNG in this folder under the exact name given. Finish by writing `done.txt` with one line per picture: name and how you judge it. Do not change other files.

## The surfaces

### snow.png
Fresh wind-blown snow from above. Soft overlapping drifts with rounded edges, painted in white with clear light-blue and pale-violet shadows on the lee sides so the drifts are plainly visible. Here and there a small crust edge and a few tiny ice crystals. Not flat white, no grass.

### trodden.png
A trodden path through snow from above. Pressed grey-blue snow with shallow boot dents and wheel marks, brown earth and small stones showing through in small patches, broken crust.

### sand.png
Warm desert sand from above with wind ripples. Gently curving ripple crests about a twelfth of the picture apart, light crests and warm shadowed hollows, a few scattered grains and tiny shell or stone chips.

### cliff.png
A grey mountain cliff from the front. Large angular facets and ledges in cool grey with a hint of violet, chiselled planes with light upper edges and dark cracks, a few thin seams of moss.

### sandstone.png
A desert sandstone cliff from the front. Horizontal bands of rust, apricot and cream, rounded wind-worn ledges, cracks between the layers, painted light on the upper edges.

### gravel.png
Coarse gravel and pebbles on earth from above. Rounded stones of different sizes, from a thirtieth to a tenth of the picture, grey, brown and ochre, soil and tiny grass sprigs in the gaps.
````

### Surfaces, brief 3

````text
# Hand-painted surfaces for Everchime, an original fantasy MMORPG

You are the painter of this game. Paint 6 surface textures with your built-in image generation tool, ONE picture per surface, square, at the largest size the tool gives. Do not draw them with code and do not assemble them from the reference.

The attached `old-tiles.png` is the sheet the game uses now: 16 small tiles. It is the style reference. The new pictures replace those tiles at a much higher resolution, so keep that style: stylised hand-painted fantasy, like a high-end painted MMORPG. Matte gouache, confident broad brushwork, clear big shapes first, a few medium shapes, then sparing small detail. Slightly saturated, natural colours. Shapes have a painted light side (from the upper left, soft) and a painted darker underside so that they read as relief. No photo look, no noise, no plastic gloss.

`market.png` and `field.png` show the game from the player's camera. The ground is seen from about six metres, so shapes have to be readable and the picture has to stay calm when it repeats many times.

Rules for every picture:
- Straight from above (ground) or straight from the front (wall, roof, cliff). No perspective, no horizon, no objects standing up, no border, no frame, no text, no signature.
- It must tile: even brightness from edge to edge and corner to corner, no vignette, no single eye-catching object, no large light or dark patch. Spread the detail evenly. The left edge continues at the right edge and the top at the bottom.
- The whole square is covered with the material.
- No cast shadows from outside, no light beams.

After each picture look at it critically. If it has perspective, a vignette, a focal point, a photo look or empty parts, paint it again (at most two retries). Save the final as PNG in this folder under the exact name given. Finish by writing `done.txt` with one line per picture: name and how you judge it. Do not change other files.

## The surfaces

### cobbles.png
Street paving of an old fantasy town from above. Irregular rounded flagstones fitted closely, each about a seventh of the picture wide, warm grey with some ochre and violet-grey stones, worn crowns, chipped edges, moss and small grass in the dark joints.

### ashlar.png
A castle wall from the front. Large hand-cut blocks in uneven horizontal courses, warm sandstone and grey blocks mixed, chipped bevelled edges, deep joints, a little moss in some joints. About five courses in the picture.

### plaster.png
Old lime plaster on a house wall from the front. Warm cream, soft trowel strokes, thin cracks, a few places where the top layer has flaked, very calm.

### planks.png
Weathered oak boards from the front, vertical, about six boards across the picture. Honey brown, clear painted grain, a few knots, slightly different tone per board, dark gaps, some wrought nails.

### bark.png
Bark of a very old tree from the front. Thick vertical plates with deep cracks, red-brown and grey-brown, a little moss in the cracks, painted light on the plate edges.

### slate.png
A roof of rounded wooden shingles from the front, painted teal and slate blue. Overlapping rows, about six shingles across and seven rows, each shingle slightly different in tone and length, chipped lower edges with a thin worn rim, soft shadow under each row.
````

### Surfaces, brief 4

````text
# Hand-painted surfaces for Everchime, an original fantasy MMORPG

You are the painter of this game. Paint 6 surface textures with your built-in image generation tool, ONE picture per surface, square, at the largest size the tool gives. Do not draw them with code and do not assemble them from the reference.

The attached `old-tiles.png` is the sheet the game uses now: 16 small tiles. It is the style reference. The new pictures replace those tiles at a much higher resolution, so keep that style: stylised hand-painted fantasy, like a high-end painted MMORPG. Matte gouache, confident broad brushwork, clear big shapes first, a few medium shapes, then sparing small detail. Slightly saturated, natural colours. Shapes have a painted light side (from the upper left, soft) and a painted darker underside so that they read as relief. No photo look, no noise, no plastic gloss.

`market.png` and `field.png` show the game from the player's camera. The ground is seen from about six metres, so shapes have to be readable and the picture has to stay calm when it repeats many times.

Rules for every picture:
- Straight from above (ground) or straight from the front (wall, roof, cliff). No perspective, no horizon, no objects standing up, no border, no frame, no text, no signature.
- It must tile: even brightness from edge to edge and corner to corner, no vignette, no single eye-catching object, no large light or dark patch. Spread the detail evenly. The left edge continues at the right edge and the top at the bottom.
- The whole square is covered with the material.
- No cast shadows from outside, no light beams.

After each picture look at it critically. If it has perspective, a vignette, a focal point, a photo look or empty parts, paint it again (at most two retries). Save the final as PNG in this folder under the exact name given. Finish by writing `done.txt` with one line per picture: name and how you judge it. Do not change other files.

## The surfaces

### tiles-red.png
A roof of rounded clay tiles from the front, brick red and warm orange-red. Overlapping rows, about six across and seven rows, each slightly different in tone, chipped lower edges, soft shadow under each row.

### gold.png
A sheet of old hammered gold from the front. Even soft hammer marks, fine scratches, warm yellow with brown in the low places. NO border and no bright highlight spot: even from edge to edge.

### steel.png
A sheet of forged steel from the front. Even soft hammer marks, scratches, blue-grey with darker low places. NO border, no bright highlight spot: even from edge to edge.

### leather.png
Tanned leather from the front. Red-brown, soft pebbled grain, a few creases and scuffs, evenly spread. No ornament, no stitching.

### cloth.png
Heavy woven wool cloth from the front in royal blue. A clear regular twill weave with slightly uneven threads, very small and even, no pattern, no motif, no folds.

### ice.png
A frozen lake surface from above. Pale blue and turquoise ice with long white cracks at different depths, small trapped bubbles, patches of thin blown snow.
````

## Plants

````text
# Painted plants for Everchime, an original fantasy MMORPG

You are the painter of this game. Paint four pictures with your built-in image generation tool, each square and at the largest size the tool gives. Do not draw them with code. Every picture holds four different plants, one in the middle of each quarter (top left, top right, bottom left, bottom right). The game cuts them out and stands them on the ground as small flat cards, about knee high, seen from the front.

`old-leaves.png` shows the painting style of the foliage in the game. The `shot-*.png` pictures show the world. Style: hand-painted gouache, clear readable silhouettes, broad painted leaves with a light and a dark side, three to five value shapes, natural and slightly saturated colours. No photo look, no outlines, no gloss.

Rules:
- The whole background is completely flat pure magenta (#FF00FF), also between leaves and stems. No shadow, no ground, no pot, no glow on it. No magenta or pink tones close to the background colour inside the plants: pink flowers must be clearly pale rose or coral.
- Each plant is seen straight from the front at eye level, grows up from ONE short root line at the bottom centre of its quarter, spreads to both sides and fills about 85% of the width or height of its quarter. The base is dense, so that it stands well on the ground.
- Clear empty space (at least 5%) between the four plants and at the edges. Nothing crosses from one quarter into another.
- Even soft light from above. The bottom of each plant is a little darker.
- No text, no borders, no dividing lines.

If a picture breaks a rule, paint it again (at most three retries). Save as PNG in this folder under the exact name. Finish by writing `done.txt` with one line per picture. Do not change other files.

## meadow.png
Top left: a lush fern with arching fronds. Top right: a low bush of broad overlapping round leaves. Bottom left: a clump of white daisies and yellow buttercups in grass. Bottom right: a clump of tall blue-violet bellflowers.

## woods.png
Top left: a family of five brown-capped mushrooms of different heights with some moss at the foot. Top right: a bramble shrub with arching stems and small red berries. Bottom left: a tuft of tall seed grass with nodding feathery heads. Bottom right: a young sapling with fresh green leaves.

## waterside.png
Top left: cattail reeds with brown heads. Top right: marsh marigolds with round leaves and golden flowers. Bottom left: tall horsetail and iris leaves with two pale blue irises. Bottom right: a cushion of sea thrift with pale coral flower balls on thin stems.

## dry.png
Top left: a cushion of heather with dusty violet flowers. Top right: a dry golden thistle with three heads. Bottom left: a desert rosette plant with thick pointed grey-green leaves. Bottom right: a small bare winter shrub with thin dark twigs, each with a little snow on top.
````
