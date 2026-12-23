# Prompts for the ability sheets

Painted with Codex and its built-in image generation tool. Each sheet was a render of 1402 × 1122 pixels, trimmed to 1400 × 1120 without resampling, so every square was 280 pixels. The game keeps them in `client/assets/icons` at 200 pixels a square. `old-spells.png` in the prompts is `client/assets/icons/spells.png`, the style reference for all of them. `approved.png` is `emblems.png`.

`shared/kits/pictures.mjs` lists which square belongs to which ability or talent.

## examples.png

All icons except Dawnstrike, Noonfall and Detonate.

```text
This is a continuation of old-spells.png, the attached painting. Paint a fresh set of twenty original ability icons on that exact template. The same artist painted them the same day. Preserve the reference's hand, shape design, simplicity, values, canvas and absolutely exact five-by-four grid. Change the motifs and give EACH square its own colour scheme.

One 5:4 landscape image. Exactly FIVE equal square icons horizontally times FOUR vertically. Full bleed, touching along straight aligned cuts at one fifth intervals across and one quarter intervals down. No border, frames, space between squares, captions, numbers, letters or signatures. The twenty designs are listed below in reading order. Make each a single HUGE iconic silhouette, comfortably inside its own edges, instantly clear when shrunk to 32 pixels.

Look closely at how the reference was painted. Follow the old gold bell and old green leaf for big areas of hand-laid colour, the old white feather for the few broad strokes needed to suggest plumage, the old hood and hourglass for deep shadow. Keep that beautiful slightly rough opaque brushwork. Wide streaks of lighter pigment skip across each broad plane. Leave the marks in. Simple, decisive two-dimensional shapes with very few facets. Deep almost-black shadow painted thickly behind the subject, offset to one side. A dark rich ground slashed diagonally with two great tapering strokes of lighter colour. Only as much modelling as the reference. No tiny detail, individual hairs, fine contours, smooth gradients, polished digital effects, cartoon line art, vector shapes, gleam, glitter, bloom or 3D rendering. Paint fire and light as clear flat shapes of saturated colour.

Each icon is its own little colour composition. Vary the dominant hue from neighbour to neighbour, including up and down. Preserve the distinct ground specified for every square. No single-colour rows or columns.

ROW 1, left to right
1. Dawnstrike. Red-shafted silver steel lance thrusting from bottom left to top right, passing OVER a low golden half sun rising behind the shaft. Deep teal ground.
2. Rift Bolt. A long sharp violet crystal bolt punching through pale breaking glass, a few large glass shards kicked out to either side. Dark olive and lime ground.
3. Lantern Lily. One pendulous pink lily on a curved stem, petals flaring down around warm golden lamp light inside. Night blue ground.
4. Quickshot. Three arrows flying close together up-right in parallel with three distinct steel points and blue and green fletchings, just like the old arrow painting in a volley. Dark gold ground.
5. Fade. A masked and hooded rogue, one pale glowing eye. The left side of the cloak dissolves into broad curling ribbons of smoke. Dark green ground with a dim moon.

ROW 2, left to right
1. Word of Dawn. A simple, weighty golden chalice with great tongues of white-gold holy flame rising out of the cup. Deep wine red ground.
2. Event Horizon. A circle of absolute black swallowing three curving blades of orange fire and several loose stones in a spiral. Deep violet ground.
3. Bear Form. Side profile of the roaring head of a powerful brown bear, round ear, thick short muzzle, open jaws with ivory teeth and red tongue. Cold slate blue ground.
4. Acid Quill. A downward pointing steel arrowhead dripping bright green venom that eats a ragged hole into a piece of metal below. Plum ground.
5. Backstab. From behind, the hood and broad shoulders of a cloaked figure. A big dagger driven down at an angle into the back, blade buried between the shoulders. Icy steel blue ground.

ROW 3, left to right
1. Aegis of Morning. Round shield with a gold sun emblem, a single incoming wooden arrow snapping on impact, shaft splintering apart. Storm violet ground.
2. Cinderbolt. A compact glowing black coal hurtling diagonally with a long ragged tail of orange-red flame. Midnight blue ground.
3. Maul. A massive bear paw slamming down with long hooked ivory claws and thick red slash marks. Dark earth brown and bone ground.
4. Long Shot. One heavy arrow buried in the exact centre of a round red and cream bullseye target. Feathered end projecting up left. Show the full round target. Dark crimson ground.
5. Red Flask. A round glass potion flask of red healing syrup tumbling, cork pointing up left and liquid sloshing. Leaf green ground.

ROW 4, left to right
1. Noonfall. A long burning lance blade falling vertically, sharp steel point straight down in a wake of gold and scarlet fire. Evening blue ground.
2. Detonate. A round iron bomb with a short lit fuse bursting apart along thick, glowing hot cracks. Blue green ground.
3. Wake the Oak. The scowling carved face of an angry ancient oak in its massive trunk, with a leafy green crown. Burnt orange sunset ground.
4. Hawk's Eye. A fierce hawk's head in profile, one piercing amber eye, hooked beak and bold swept shapes of ivory and chestnut. Slate blue ground.
5. Elixir of Fury. A strongly angular bottle tilted to the right, a snarling beast face with fangs visible within the vivid orange brew. Royal purple ground.

Show the finished sheet alone. Strong silhouettes, broad painterly strokes and the same level of restraint as the reference in every tile.
```

## examples.png, second render

Dawnstrike, Noonfall and Detonate.

```text
Repaint all twenty squares of the attached old-spells.png IN PLACE. Keep the exact grid locked and replace the contents of every square. The same painter is making a second set of spells. Match the actual paint marks, shape language, size and simplicity in that picture so closely that the two sets can be used interchangeably.

Landscape 5:4 PNG. Exactly 5 equal columns across, exactly 4 equal rows down. The canvas is 1400 by 1120, each square 280 by 280. Edge to edge. Straight cuts at x = 280, 560, 840, 1120 and y = 280, 560, 840. No margins, no gutters, no outlines around tiles, no text of any kind. Keep every motif wholly in its own square.

Study the brushwork of the old bell, lily, arrow and feather. Paint just as boldly and simply in opaque, broken, overlapping strokes. A little dry-brushed colour variation within big planes, broad streaky highlights laid in by hand. Slightly imperfect edges. A strong near-black offset shadow just behind each subject is important. One huge clear silhouette almost filling each tile. A couple of thick, fast, tapered brush swipes on dark painted colour behind it. Very graphic, strong diagonals, easy to see at 32 pixels. Keep the same few strokes, even when painting fur, fire, glass and faces. Don't clean up the painting into a smooth cartoon, vector, glossy render or detailed fantasy illustration. No fine lines, glints, sparks, halos or extra detail.

The new set has independent palettes per square. No colour coding by row. Pick out the natural colours on each subject against the specified dark ground. Keep neighbouring icons distinct.

Paint in this exact order, reading left to right with FIVE images on each line of the grid.

TOP ROW
• A broad silver STEEL LANCE with a bright red shaft thrusting up right, crossing in front of a low golden sun disc on deep teal.
• A pointed VIOLET CRYSTAL dart bursting diagonally through shattering pale glass on dark olive with lime strokes.
• A hanging PINK LILY curved downwards, like a lantern with a warm yellow light glowing between its open petals, on night blue.
• A close flight of THREE parallel arrows, three steel arrowheads up right and blue and green flight feathers at the lower left, on dark gold.
• A masked HOODED ROGUE facing right, one pale lit eye in the darkness, the cloak unravelling to the left into curling smoke. A dim moon on dark green.

SECOND ROW
• A golden CHALICE with a large white-gold holy flame dancing out of it on deep wine red.
• A round BLACK HOLE sucking in sweeping blades of orange fire and a few loose stones on deep violet.
• A roaring BROWN BEAR HEAD in profile, round ear, short broad muzzle, ivory fangs and red tongue on cold slate blue.
• A large steel ARROWHEAD pointing down and dripping bright green acid that melts a hole through metal below it, on plum.
• BACKSTAB. A dark cloaked figure seen from behind. A dagger driven downward from upper right into the centre of their back between the shoulders, point buried in the cloak. Icy steel blue ground.

THIRD ROW
• A round SHIELD bearing a big golden sun. One incoming arrow shattering against it, a broken shaft and flying splinters on storm violet.
• A single chunky burning COAL hurtling with a long ragged orange and gold flame tail on midnight blue.
• Heavy BEAR PAW striking downward, ivory claws trailing scarlet slash marks on dark earth brown and bone.
• A heavy arrow buried in the bullseye of a round red and cream TARGET. Its feathered tail sticks out toward the upper left. Dark crimson ground.
• A tumbling round glass FLASK full of ruby red healing syrup, cork angled upper left, on leaf green.

BOTTOM ROW
• A blazing LANCE BLADE falling straight down, long sharp steel point at bottom centre, streaming a wake of fire above, on evening blue.
• A round black iron BOMB with a stubby burning fuse bursting along fiery yellow cracks on blue green.
• An angry ancient OAK, face carved into the brown trunk and a crown of green leaves above on burnt orange sunset.
• A fierce HAWK HEAD in profile with one amber eye, hooked beak and swept cream and brown feathers, on slate blue.
• A tilted angular glass BOTTLE with a snarling beast face formed in the orange liquid inside it on royal purple.

All 20 should look like they were painted with exactly the same brush as the reference. Only the artwork.
```

## sunwarden-1.png

The statue for Binding Light is not used.

```text
This is a continuation of two attached paintings. Reference 1, old-spells.png, sets the brushwork. Reference 2, approved.png, is the approved set of icons for the same game. Use its exact grid and scale. Paint a fresh set of twenty original ability icons on that exact template. The same artist painted them the same day. Preserve the reference's hand, shape design, simplicity, values, canvas and absolutely exact five-by-four grid. Change the motifs and give EACH square its own colour scheme.

One 5:4 landscape image. Keep the seams locked to the edges of the original 280 by 280 squares. Row boundaries at exactly 25%, 50%, 75% of the height. Column boundaries at exactly 20%, 40%, 60%, 80% of the width. Exactly FIVE equal square icons horizontally times FOUR vertically. Full bleed, touching along straight aligned cuts at one fifth intervals across and one quarter intervals down. No border, frames, space between squares, captions, numbers, letters or signatures. The twenty designs are listed below in reading order. Make each a single HUGE iconic silhouette, comfortably inside its own edges, instantly clear when shrunk to 32 pixels.

Look closely at how the reference was painted. Follow the old gold bell and old green leaf for big areas of hand-laid colour, the old white feather for the few broad strokes needed to suggest plumage, the old hood and hourglass for deep shadow. Keep that beautiful slightly rough opaque brushwork. Wide streaks of lighter pigment skip across each broad plane. Leave the marks in. Simple, decisive two-dimensional shapes with very few facets. Deep almost-black shadow painted thickly behind the subject, offset to one side. A dark rich ground slashed diagonally with two great tapering strokes of lighter colour. Only as much modelling as the reference. No tiny detail, individual hairs, fine contours, smooth gradients, polished digital effects, cartoon line art, vector shapes, gleam, glitter, bloom or 3D rendering. Paint fire and light as clear flat shapes of saturated colour.

Each icon is its own little colour composition. Vary the dominant hue from neighbour to neighbour, including up and down. Preserve the distinct ground specified for every square. No single-colour rows or columns.

ROW 1, left to right
1. Sunrush. Two steel armoured boots charging forward in a long running stride towards the right. One big boot in front, the other kicked up behind, a short trail of solid orange spark shapes at the heels. Dusty road brown ground.
2. Break Faith. A stern gold mask with a tightly shut mouth, hollow eyes and one large jagged crack through brow and cheek. Head on, tilted slightly. Cold grey ground.
3. Sunwheel. A wheel of spinning, strongly curved bronze sickle blades sweeping around a big central hub. Brick red ground.
4. Candlelight. A cupped steel gauntlet cradling one fat stubby wax candle with one tall yellow flame. Midnight blue ground.
5. Banner of Zeal. A ragged scarlet pennant bearing a plain white sword, torn swallowtail ends streaming out in the wind from a slanted staff. Muted straw yellow ground.

ROW 2, left to right
1. Sentence. A heavy T-shaped judge's gavel made of solid golden light swinging down hard. The big barrel-shaped mallet head is on the lower right, the long handle joins its SIDE at right angles and extends to the upper left. Dark plum ground.
2. Open Road. One brown leather sandal with a single white feathered wing at the heel stepping over flat paving stones. Spring green ground.
3. Banner of Iron. A broad square iron-grey cloth banner with one plain dark castle tower emblem hanging straight from a horizontal cross pole. Overcast blue ground.
4. Binding Light. A grey stone statue of a standing warrior on a stone base, caught in three brilliant gold hoops, one around the chest, one around waist and one around knees. Bold opaque yellow brushstrokes with no glow. Violet dusk ground.
5. Bastion Standard. One spear planted upright in a mound of earth. A long slim blue banner hanging vertically just below the spear point, falling almost to the earth in a gentle curve. Sunset orange ground.

ROW 3, left to right
1. Clean Hands. Two open hands cupped naturally together holding a pool of clear blue water spilling over the fingers in broad streams and a few large drops. Seen slightly from above. Turquoise ground.
2. Chain of Oaths. A single thick iron hook on the end of a taut diagonal chain of heavy steel links. Big sharp hooked point turned up. Rust orange ground.
3. Sanctuary. A closed arched door with a ring handle set in a wall of pale golden light. A few broad blocks of ivory gold form the arch. Ink black ground.
4. Hammering Light. Head on, a large round domed steel boss of a shield slamming forward with broad dark impact cracks radiating out all around it. Ochre ground.
5. Rising Disc. Round steel shield with a sharp golden rim spinning through the air at a steep angle, a very foreshortened diagonal oval flying up right. Sky blue ground.

ROW 4, left to right
1. Clarion Bell. A bronze bell in full swing, tilted steeply left and seen from BELOW so the wide dark oval of its mouth with a big swinging clapper faces us. Deep red ground.
2. Last Light. An open upturned hand, thumb and four relaxed fingers. One single hard ray of sunlight hits the palm diagonally from between dark storm clouds. Slate ground.
3. Hallowed Ground. Cracked flagstones at an angle, a bold simple sun sign of pure gold in the fissures, a disc with eight short rays. No letters. Dark moss ground.
4. Kindled Guard. Close up on the dented edge of a steel shield. A few great wedge shaped sparks of yellow and orange jumping from the dent. Navy blue ground.
5. Unbroken Dawn. A broken steel sword standing point down in front of a large rising yellow sun. An unmistakable jagged gap halfway down the blade, tip in the earth. Rose ground.

Show the finished sheet alone. Strong silhouettes, broad painterly strokes and the same level of restraint as the reference in every tile.
```

## sunwarden-2.png

All icons except Guardian Flame and Binding Light. The second designs for Sentence and Open Road are not used.

```text
This is a continuation of old-spells.png, the attached painting. Paint a fresh set of twenty original ability icons on that exact template. The same artist painted them the same day. Preserve the reference's hand, shape design, simplicity, values, canvas and absolutely exact five-by-four grid. Keep the original grid locked in place. Change the motifs and give EACH square its own colour scheme.

One 5:4 landscape image. Exactly FIVE equal square icons horizontally times FOUR vertically. Full bleed, touching along straight aligned cuts at one fifth intervals across and one quarter intervals down. No border, frames, space between squares, captions, numbers, letters or signatures. The twenty designs are listed below in reading order. Make each a single HUGE iconic silhouette, comfortably inside its own edges, instantly clear when shrunk to 32 pixels.

Look closely at how the reference was painted. Follow the old gold bell and old green leaf for big areas of hand-laid colour, the old white feather for the few broad strokes needed to suggest plumage, the old hood and hourglass for deep shadow. Keep that beautiful slightly rough opaque brushwork. Wide streaks of lighter pigment skip across each broad plane. Leave the marks in. Simple, decisive two-dimensional shapes with very few facets. Deep almost-black shadow painted thickly behind the subject, offset to one side. A dark rich ground slashed diagonally with two great tapering strokes of lighter colour. Only as much modelling as the reference. No tiny detail, individual hairs, fine contours, smooth gradients, polished digital effects, cartoon line art, vector shapes, gleam, glitter, bloom or 3D rendering. Paint fire and light as clear flat shapes of saturated colour.

Each icon is its own little colour composition for a sun knight. Vary the dominant hue from neighbour to neighbour, including up and down. Preserve the distinct ground specified for every square. No single-colour rows or columns.

ROW 1, left to right
1. Molten Bulwark. Empty steel knight's breastplate, hollow at neck and arms, blue silver steel plates interlocking in front with hot molten orange light showing in the wide seams. Cold steel blue ground.
2. Butt of the Lance. The flat blunt iron cap at the end of a wooden lance shaft striking down from the upper left and making a deep dent in a silver knight's helmet. Large dark visor slit. Straw yellow ground.
3. Guardian Flame. TWO people standing close, a tall and a shorter human silhouette, sheltered together beneath ONE great hooded cloak made of fire that arches over their heads. Two clearly separate black heads and shoulders against the pale yellow lining of a single orange flame mantle. Night blue ground.
4. Eclipse. A gigantic black sun with a narrow gold rim and a few SHORT sharp triangular rays. Leave crimson around all the points. Deep crimson ground.
5. Phoenix Vigil. A sleeping red phoenix curled up in a nest of chunky red-hot embers. Golden head with swept flame crest and closed eye, hooked beak tucked into its folded red-orange wing. Show the bed of coals nestled under it. Emerald ground.

ROW 2, left to right
1. Morning Edge. A sweeping curved steel sword with a broad brilliant crescent of pale golden light peeling away from the cutting edge in a great arc. Olive ground.
2. The Long Morning. A big hourglass like the old painting, filled with bright yellow-white sunlight instead of sand, a little radiant sun inside the upper bulb. Indigo ground.
3. Ashfall. Several LARGE irregular hot yellow and orange flakes of ash like torn paper falling onto a jagged crag of black volcanic rock, one bright molten split zigzagging through the rock. Burnt orange ground.
4. Midday Heat. Very close up. One huge broad angular lance head thrust diagonally UP LEFT, its metal white-hot at the sharp tip, hot yellow in the middle then orange-red at the socket. Dark teal ground.
5. Solar Lance. A lance composed of pure golden light flying AWAY from the viewer to upper right. Looking down its length from just behind the round luminous butt. Strong foreshortening from the big blunt near end to the small distant spearhead, flanked by two great gold speed streaks. Lavender ground.

ROW 3, left to right
1. Zenith. A whole bright golden sun with short rays perfectly centred within one crisp gold ring in the upper half of the icon. From this overhead sun a single straight vertical pillar of sunlight falls to the bottom. Entire ring visible. Cobalt blue ground.
2. Final Hour. A round stone sundial seen obliquely from above. Its upright triangular stone fin casts a long, unmistakable blood-red wedge of shadow across the pale stone face. Simple tick marks without numbers. Sand ground.
3. Ember Shell. A huge cracked ivory spiral seashell, like a nautilus. Show the big curling spiral on its side and a tongue of orange fire burning inside the broken opening. Bottle green ground.
4. Wall of Dawn. An upright tall tower shield with rounded corners seen from BEHIND. A horizontal brown leather handgrip above a looped arm strap facing us on its dark iron back. A few broad blades of pale dawn light shine from behind its edges. Show the WHOLE shield from top to bottom with space on all sides. Charcoal ground.
5. Rolling Fire. A wooden cart wheel with broad brown spokes and a hub, rolling fast to the right, rim ablaze with red-orange flames streaming to the left. Muted winter white ground with blue grey shadow strokes.

ROW 4, left to right
1. Brand of Noon. A glowing sun symbol with short rays seared into a piece of dark brown leather, a hot iron brand with matching sun stamp lifting away above it toward upper right. Smoke grey ground.
2. Burning Wings. Just two wide outspread wings made entirely of golden and red flames, seen from behind. Sweeping up like the old feather, one to each side. No body. Winter blue ground.
3. Sentence. Golden scales of justice tipped HARD to one side. Two hanging gold pans, one high up on the left, the other forced low on the right by a single hard shaft of pale light striking down on it. Dark plum ground.
4. Open Road. One winged leather boot in mid stride flying above a pale stone road winding to the horizon. Side view, brown toe to the right, white wing outstretched behind the heel. Leave air below the sole. Spring green ground.
5. Binding Light. A massive clenched steel gauntlet fist with curled fingers and thumb visible, held fast by exactly THREE tight golden rings. First band around the fist just below the knuckles, second across the palm, third around the wrist. Violet dusk ground.

Show the finished sheet alone. Strong silhouettes, broad painterly strokes and the same level of restraint as the reference in every tile.
```

## sunwarden-2.png, second render

Guardian Flame and Binding Light.

```text
This is a continuation of old-spells.png, the attached painting. Paint a fresh set of twenty original ability icons on that exact template. The same artist painted them the same day. Preserve the reference's hand, shape design, simplicity, values, canvas and absolutely exact five-by-four grid. Lock the grid to the original. Change the motifs and give EACH square its own colour scheme.

One 5:4 landscape image. Exactly FIVE equal square icons horizontally times FOUR vertically. Full bleed, touching along straight aligned cuts at one fifth intervals across and one quarter intervals down. No border, frames, space between squares, captions, numbers, letters or signatures. The twenty designs are listed below in reading order. Make each a single HUGE iconic silhouette, comfortably inside its own edges, instantly clear when shrunk to 32 pixels.

Look closely at how the reference was painted. Follow the old gold bell and old green leaf for big areas of hand-laid colour, the old white feather for the few broad strokes needed to suggest plumage, the old hood and hourglass for deep shadow. Keep that beautiful slightly rough opaque brushwork. Wide streaks of lighter pigment skip across each broad plane. Leave the marks in. Simple, decisive two-dimensional shapes with very few facets. Deep almost-black shadow painted thickly behind the subject, offset to one side. A dark rich ground slashed diagonally with two great tapering strokes of lighter colour. Only as much modelling as the reference. No tiny detail, individual hairs, fine contours, smooth gradients, polished digital effects, cartoon line art, vector shapes, gleam, glitter, bloom or 3D rendering. Paint fire and light as clear flat shapes of saturated colour.

Each icon is its own little colour composition for a sun knight. Vary the dominant hue from neighbour to neighbour, including up and down. Preserve the distinct ground specified for every square. No single-colour rows or columns.

ROW 1, left to right
1. Molten Bulwark. An empty suit of knight's chest armour in cool silver steel, cropped to just the big breastplate with a hollow neck. Bold orange-hot V-shaped seams between the plates. Cold steel blue ground.
2. Butt of the Lance. The flat blunt iron butt of a wooden lance shaft thrust down from upper left, visibly denting the crown of a steel knight's helm at lower right. A dark T-shaped eye slit. Straw yellow ground.
3. Guardian Flame. TWO dark silhouettes of people standing together inside a single enormous arching mantle of flame. A tall and a shorter figure silhouetted against the pale yellow lining, a shared cloak of orange fire around their shoulders. Night blue ground.
4. Eclipse. A gigantic black sun with a fine bright gold rim and a few SHORT sharp points of gold. Leave crimson around all the points. Deep crimson ground.
5. Phoenix Vigil. Sleeping phoenix curled in a nest of chunky red-hot embers. Golden head with swept flame crest and closed eye, hooked beak tucked into its folded red-orange wing. Show the bed of coals nestled under it. Emerald ground.

ROW 2, left to right
1. Morning Edge. One sweeping curved sword, blade of blue silver, grip at bottom left. A great broad crescent of pale golden light sweeps away from the edge of the sword in a separate arc. Olive ground.
2. The Long Morning. An hourglass like the one in the original, filled with bright sunlight instead of sand. Sun disc high in the upper bulb, broad golden shafts falling through the waist. Indigo ground.
3. Ashfall. Several large ragged flakes of burning ash like torn yellow-orange paper drifting down onto a jagged black rock with a hot yellow zigzag crack. Burnt orange ground.
4. Midday Heat. Very close up. One huge broad angular lance head thrust diagonally UP LEFT, its metal white-hot at the sharp point bleeding into hot yellow then orange-red at the socket. Dark teal ground.
5. Solar Lance. A lance composed of pure golden light flying AWAY from the viewer to upper right. Looking down its length from just behind the round luminous butt. Strong foreshortening from the big blunt near end to the small distant spearhead, flanked by two great gold speed streaks. Lavender ground.

ROW 3, left to right
1. Zenith. A whole bright golden sun with short rays perfectly centred within one crisp gold ring in the upper half of the icon. From this overhead sun a single straight vertical pillar of sunlight falls to the bottom. Entire ring visible. Cobalt blue ground.
2. Final Hour. A chunky round stone sundial seen at an angle from above. Upright triangular stone fin casting a BLOOD RED wedge of shadow across the pale stone dial, a few short notches around its edge without numbers. Sand ground.
3. Ember Shell. A huge cracked ivory spiral seashell. Its big spiral faces us, a bright orange fire burns inside its jagged broken mouth. Bottle green ground.
4. Wall of Dawn. An upright tall tower shield with rounded corners seen from BEHIND. A large brown leather grip and looped arm strap facing us across its dark iron back. A few broad blades of pale dawn light shining around the edges. Show the WHOLE shield from top to bottom with space on all sides. Charcoal ground.
5. Rolling Fire. A heavy wooden wagon wheel rolling right, thick brown spokes, the rim on fire with sweeping flames trailing to the left. Muted winter white ground with blue grey shadows.

ROW 4, left to right
1. Brand of Noon. A glowing sun symbol with short rays seared into a piece of dark brown leather, a hot iron brand with matching sun stamp lifting away above it toward upper right. Smoke grey ground.
2. Burning Wings. Just two wide outspread wings made entirely of golden and red flames, seen from behind. Sweeping up like the old feather, one to each side. No body. Winter blue ground.
3. Sentence. Golden scales of justice tipped steeply to the right, one hanging pan high and one low. A broad hard shaft of white sunlight strikes down on the lowest pan. Dark plum ground.
4. Open Road. One winged leather boot in mid stride flying above a pale stone road winding to the horizon. Side view, brown toe to the right, white wing outstretched behind the heel. Leave air below the sole. Spring green ground.
5. Binding Light. A clenched steel gauntlet raised diagonally, thumb across the curled fingers. Exactly THREE tight golden rings bind the armoured fist and wrist. Violet dusk ground.

Show the finished sheet alone. Strong silhouettes, broad painterly strokes and the same level of restraint as the reference in every tile.
```

## abilities-1.png

```text
Repaint all twenty squares of the attached old-spells.png IN PLACE. Keep the exact grid locked and replace the contents of every square. The same painter is making a second set of spells. Match the actual paint marks, shape language, size and simplicity in that picture so closely that the two sets can be used interchangeably.

Landscape 5:4 PNG. Exactly 5 equal columns across, exactly 4 equal rows down. The canvas is 1400 by 1120, each square 280 by 280. Edge to edge. Straight cuts at x = 280, 560, 840, 1120 and y = 280, 560, 840. No margins, no gutters, no outlines around tiles, no text of any kind. Keep every motif wholly in its own square.

Study the brushwork of the old bell, lily, arrow and feather. Paint just as boldly and simply in opaque, broken, overlapping strokes. A little dry-brushed colour variation within big planes, broad streaky highlights laid in by hand. Slightly imperfect edges. A strong near-black offset shadow just behind each subject is important. One huge clear silhouette almost filling each tile. A couple of thick, fast, tapered brush swipes on dark painted colour behind it. Very graphic, strong diagonals, easy to see at 32 pixels. Keep the same few strokes, even when painting cloth, glass and faces. Don't clean up the painting into a smooth cartoon, vector, glossy render or detailed fantasy illustration. No fine lines, glints, sparks, halos, gradients, bloom, 3D or extra detail. Show luminosity by a single bold shape of light paint.

The new set has independent palettes per square. No colour coding by row. Pick out the natural colours on each subject against the specified ground. Keep neighbouring icons distinct. Where a pale ground is called for, use muted coloured paint with two darker tapering brush strokes across it and keep the strong near-black shadow. Never a plain white background.

Paint in this exact order, reading left to right with FIVE images on each line of the grid.

TOP ROW
• THREE large silver fishhooks with sharp curved barbs tangled in the broad diamond mesh of a dark rope net on mustard yellow.
• TWO round open doorways, a turquoise ring up right and a golden ring down left. Inside each is a view through to the opposite doorway, a smaller ring of the other colour at the end of a little path. Forest green ground.
• A white folded paper CRANE, long neck, pointed beak, one tall triangular wing and the other wing folded down sharply at a broken angle on sunset red.
• A long BLACK sewing NEEDLE diagonal across the square, with a large vivid violet eye at the thick end and a very sharp point, on pale mint.
• A grey carved stone FACE coming apart in exactly FIVE big angular pieces with dark irregular fissures opening between them on deep magenta. Five distinct pieces of the same face.

SECOND ROW
• Open BRASS SCISSORS closing on a single taut luminous yellow thread that runs between the tips of the two blades. Big round handles to lower left. Dark teal ground.
• A round gold POCKET WATCH tumbling, winding loop at top right, plain warm ivory dial, two black hands spinning wildly with dark curved brush strokes sweeping round inside the dial behind the hands, no numerals. Hot orange ground.
• A big steel ZIPPER pulling open a split in grassy brown earth. Wide open at top, silver teeth interlocked below the big pull tab, on grass green.
• THREE separate pointed splinters of pale turquoise glass splaying up and out from a common base, each one long and sharp, on burnt umber. Exactly three shards.
• An open folding hand FAN made of pleated panes of icy pale glass with a little brass hinge. Tilted with the hinge at lower right and beautiful zigzag folds spreading up left. Show the entire fan with space either side on midnight blue.

THIRD ROW
• Two separate chunky grey STONES side by side with amber space between them. One continuous jagged crack cuts across the first rock, leaps the gap and splits the second rock. Amber ground.
• THREE HOODED FACES side by side, looking out at us. One solid deep purple hood and face in the middle flanked by two pale see-through copies on moon grey.
• Four thick threads of scarlet, golden yellow, blue and green plaited into ONE colourful BRAID running diagonally up right on warm cream.
• A whole EMPTY ROBE, dark red cloth billowing to one side, both empty sleeves outstretched and a hollow open neck. Suspended in midair without a wearer. Pale blue ground.
• A golden thread snapping in two, its broken ends splaying into a few frayed curling strands as they spring apart at the centre, on dull purple.

BOTTOM ROW
• One russet leather BOOT stepping out of a bright yellow-green vertical slit in space, toe thrust forward and down left on bottle green.
• A tilted rectangular dark MIRROR, simple silver rim with cut corners, one thin pale crack running across its black surface on rose.
• A silver sewing needle passing under and lifting a single thick scarlet stitch, pulling it into a red arch out of slate cloth. Slate ground.
• Two wide crossing SLITS torn through coral paint into a starry night sky. One slash from top left to bottom right crosses through the other from bottom left to top right. They meet at the centre in ONE four-pointed gash with a few bright stars inside the dark opening. Coral ground.
• An oval gold-handled HAND MIRROR tilted up right with THREE parallel red claw marks ripped across the pale blue glass on dusty blue.

All 20 should look like they were painted with exactly the same brush as the reference. Only the artwork.
```

## abilities-2.png

```text
Repaint all twenty squares of the attached old-spells.png IN PLACE. Keep the exact grid locked and replace the contents of every square. The same painter is making a second set of spells. Match the actual paint marks, shape language, size and simplicity in that picture so closely that the two sets can be used interchangeably.

Landscape 5:4 PNG. Exactly 5 equal columns across, exactly 4 equal rows down. The canvas is 1400 by 1120, each square 280 by 280. Edge to edge. Straight cuts at x = 280, 560, 840, 1120 and y = 280, 560, 840. No margins, no gutters, no outlines around tiles, no text of any kind. Keep every motif wholly in its own square. Keep the horizontal seam above the last row exactly where it is in the reference, three quarters of the way down.

Study the brushwork of the old bell, lily, arrow and feather. Paint just as boldly and simply in opaque, broken, overlapping strokes. A little dry-brushed colour variation within big planes, broad streaky highlights laid in by hand. Slightly imperfect edges. A strong near-black offset shadow just behind each subject is important. One huge clear silhouette almost filling each tile. A couple of thick, fast, tapered brush swipes on dark painted colour behind it. Very graphic, strong diagonals, easy to see at 32 pixels. Keep the same few strokes, even when painting fur, fire, glass and faces. Don't clean up the painting into a smooth cartoon, vector, glossy render or detailed fantasy illustration. No fine lines, shine, glow effects, glints, halos or extra detail. Fire and light are solid shapes of paint.

The new set has independent palettes per square. No colour coding by row. Pick out the natural colours on each subject against the specified painted ground. Keep neighbouring icons distinct. For the pale grounds use muted coloured paint with two darker slashes and deep dark shadow behind the subject. No white backgrounds.

Paint in this exact order, reading left to right with FIVE images on each line of the grid.

TOP ROW
• A leaping STAG HEAD in profile, tan and cream, muzzle lifted up right, neck streaming behind and bold branching antlers swept back on sunrise orange.
• A wooden DOOR blown wide open with a big blast of yellow and scarlet fire bursting out of the doorway behind it on cold cyan.
• TWO FOOTPRINTS made of yellow and orange flame, soles and separate toes stepping diagonally across cracked dry earth on blue grey.
• A single wooden TORCH raised diagonally, three small separate tongues of orange fire leaping from its iron head on dark pine green.
• A rounded, soft cushion of green MOSS. A great dark cut in the moss has been stitched together with three thick cream stitches on lilac.

SECOND ROW
• A spread open HAND made of cracked black coal, fiery orange veins glowing through the fingers and palm on muted snow with blue-grey strokes.
• A great FIRE MOTH with broad open wings like luminous folded paper, flame red and honey gold, feathery antennae on violet.
• A strip of midnight blue NIGHT SKY bearing a crescent moon torn open diagonally to show a second bright blue sky with a white cloud inside the rip. Dawn pink ground.
• One large fading blue FOOTPRINT, toes upward, heel trailing away in broad strokes. One gold clock hand turning on a round pin inside the sole on peach.
• An iron STOVE shaped like a big heart with a short chimney, orange fire behind a black grate in its belly on frost blue.

THIRD ROW
• One dark snowcapped MOUNTAIN split clean in half by a blazing line of white-gold light running from peak to base on violet night.
• A diagonal bundle of dry forked TWIGS bound with twine, a little red flame just catching at one end on straw yellow.
• A pale ivory MOTH in side view, wings swept up, flying off with a great dangling drop of bright green poison on dark plum.
• A round burning ROCK falling from upper left towards a row of tiny silhouetted rooftops. Scarlet and yellow fire rises from the stone on teal evening.
• A tall BONFIRE, a stack of crossed dark logs at its base and a crown of three bold pointed gold and scarlet flames at the top on purple dusk.

BOTTOM ROW
• A single dark leather BOOT being squeezed tight by thick curling brown tree roots on autumn yellow.
• A smiling orange-red SALAMANDER with a long tail, curled round a hot cracked coal on moss green.
• A warm brown hand SNAPPING ITS FINGERS. Thumb and middle fingertip flick one big sharp yellow-white star of light between them on soot black.
• One long green THORN WHIP sweeping up from the bottom left, curling back into a sharp hook with a few big thorns on clay red.
• A tiny bright purple arched DOORWAY of light floating in the air just above a large cupped open palm, a clear gap between the two on muted lemon yellow.

All 20 should look like they were painted with exactly the same brush as the reference. Only the artwork.
```

## abilities-3.png

```text
Repaint all twenty squares of the first attached painting old-spells.png IN PLACE. Keep the exact grid locked and replace the contents of every square. The same painter is making a second set of spells. Match the actual paint marks, shape language, size and simplicity in that picture so closely that the sets can be used interchangeably. The second image, approved.png, shows how the same artist painted animals and varied the ground colours. Use both as style references only. Every picture in this new sheet must be original.

Landscape 5:4 PNG. Exactly 5 equal columns across, exactly 4 equal rows down. The canvas is 1400 by 1120, each square 280 by 280. Edge to edge. Straight cuts at x = 280, 560, 840, 1120 and y = 280, 560, 840. No margins, no gutters, no outlines around tiles, no text of any kind. Keep every motif wholly in its own square.

Study the brushwork of the old bell, lily, arrow and feather. Paint just as boldly and simply in opaque, broken, overlapping strokes. A little dry-brushed colour variation within big planes, broad streaky highlights laid in by hand. Slightly imperfect edges. A strong near-black offset shadow just behind each subject is important. One huge clear silhouette almost filling each tile. A couple of thick, fast, tapered brush swipes on dark painted colour behind it. Very graphic, strong diagonals, easy to see at 32 pixels. Keep the same few strokes, even when painting fur and faces. Let the dark ground show at the corners. The brush marks are bold and visible, slightly ragged with dragged pigment. Don't clean up the painting into a smooth cartoon, vector, glossy render or detailed fantasy illustration. No fine lines, glints, sparks, halos or extra detail.

The new set has independent palettes per square. No colour coding by row. Pick out the natural colours on each subject against the specified ground. Even the pale grounds use muted coloured paint, two darker swipes and a deep shadow. Keep every combination of shape and colour unique.

Paint in this exact order, reading left to right with FIVE images on each line of the grid.

TOP ROW
• A tight group of THREE BEAR HEADS with round ears. Two pale cream bears facing out behind one dark brown bear in front, on rich copper.
• A BEAR drawn in stars. A walking bear in profile traced by a constellation of big ivory stars joined with pale mint strokes, dark turquoise inside the silhouette, on night green.
• A great black BEAR PAW sweeping sideways to the left. Wide open palm with warm ochre pads and short ivory claws pointing left. Long curved strokes of motion on wheat gold.
• THORNED PELT. A green briar snaking in and out of a great diagonal sweep of tawny fur, big hooked crimson rose thorns growing out through the fur. Storm grey ground.
• A bear LICKING A PAW. Black nose and golden muzzle at upper left, a broad pink tongue laid across a brown paw with three red scratches at lower right, on meadow green.

SECOND ROW
• A powerful chestnut BEAR GALLOPING head-on towards us, both front legs clear, one paw thrust forward and the other lifted high, kicking up ochre dust on deep pine green.
• A silver GREY WOLF HEAD with a long pointed muzzle, amber eye and two big pointed green leaves as ears, on honey yellow.
• Thick overlapping slabs of oak bark covering a strong FOREARM like armour. Clenched fist raised diagonally up right. A touch of moss on the bark. Sky blue ground.
• GROWL. Extreme close up of a big black bear nose and snarling golden muzzle with upper lip curled up baring long ivory canines over clenched teeth, on smoke purple.
• A large golden brown ACORN hanging at an angle from a loop of folded emerald ribbon. A simple oak leaf shape deeply carved in the face of the nut, on cherry red.

THIRD ROW
• ROAR. View directly into a wide open bear mouth from the front. Deep black oval with four ivory fangs and a scarlet tongue flanked by expanding golden rings of sound on dark cherry.
• Two arrows stuck deep in a bristling patch of dark chestnut FUR, pale feathered ends sticking out at different angles, well inside the square. Pale ice blue ground with cooler blue strokes.
• THREE big curved BLACK THORNS tearing out through ripped folds of red cloth on pale dusty rose with darker rose strokes.
• FOUR distinct deep parallel claw SCRATCHES raked diagonally across dark brown tree bark. Raw golden wood exposed in the four gashes, on deep orange.
• A bright green two-leaf SPROUT growing through a deep crack in the top of a tilted iron knight's helmet, on rainy grey with two broad raindrops.

BOTTOM ROW
• A single thick leafy green VINE hanging down in a big swinging loop above a gap between dark rocks. Bright white fog painted in muted pearl-grey with great blue-grey strokes.
• A grumpy little SPROUT with two huge green leaf ears and short root feet. A scowling face formed by deep angular shadows in a golden bulb, on chocolate brown.
• A brown BEAR curled up asleep under a heavy heap of white snow. Round ears, eyes peacefully closed, nose tucked into paws, on deep violet.
• BITE. Side view of just the open JAWS of a wolf snapping left. Long upper and lower jaws of charcoal grey fur, big white fangs and red gums, a wedge of teal between, on deep teal.
• An orange FOX tucked up asleep beneath a rich green cloth blanket. White cheeks, closed eyes and pointed ears peeking out from under the diagonal folded hem of the blanket, on indigo.

All 20 should look like they were painted with exactly the same brush as the reference. Only the artwork.
```

## abilities-4.png

```text
Repaint all twenty squares of the attached old-spells.png IN PLACE. Keep the exact grid locked and replace the contents of every square. The same painter is making another set of spells. Match the actual paint marks, shape language, size and simplicity in that picture so closely that the two sets can be used interchangeably.

Landscape 5:4 PNG. Exactly 5 equal columns across, exactly 4 equal rows down. The canvas is 1400 by 1120, each square 280 by 280. Edge to edge. Straight cuts at x = 280, 560, 840, 1120 and y = 280, 560, 840. No margins, no gutters, no outlines around tiles, no text of any kind. Keep every motif wholly in its own square.

Study the brushwork of the old bell, lily, arrow and feather. Paint just as boldly and simply in opaque, broken, overlapping strokes. A little dry-brushed colour variation within big planes, broad streaky highlights laid in by hand. Slightly imperfect edges. A strong near-black offset shadow just behind each subject is important. One huge clear silhouette almost filling each tile. A couple of thick, fast, tapered brush swipes on dark painted colour behind it. Very graphic, strong diagonals, easy to see at 32 pixels. Keep the same few strokes, even when painting fur, leaves, flowers and faces. Don't clean up the painting into a smooth cartoon, vector, glossy render or detailed fantasy illustration. No fine lines, glints, sparks, halos or extra detail.

The new set has independent palettes per square. No colour coding by row. Pick out the natural colours on each subject against the specified ground. For lighter grounds use rich muted paint crossed by two darker swathes of colour and keep that deep shadow behind the subject. No white backgrounds. Keep neighbouring icons distinct.

Paint in this exact order, reading left to right with FIVE images on each line of the grid.

TOP ROW
• A pack of FOUR running WOLVES in one diagonal row. In profile leaping to the right, long tails streaming left and paws stretched out. Four clearly separated grey wolf silhouettes with pointed ears, the nearest silver white, the rest successively darker. Blood moon red ground.
• A carnivorous scarlet FLOWER with great pointed crimson petals surrounding a wide open black maw with two rows of sharp ivory teeth. A short green stem on warm painted cream.
• A wooden FLUTE of rich brown wood stretched from lower left to upper right, a line of large round finger holes. Thick yellow amber tree sap oozing from the underside of the flute in two large hanging drops on deep ruby red.
• A round CAGE of interwoven spiny blackthorn vines imprisoning a curled-up person in the middle, arms hugging knees, bowed head in profile. Pale russet figure framed by big dark thorns on lime green.
• A human HAND cupped palm up, releasing three floating tufts of pale cream thistledown. Large soft fans of fluff each with a dark seed drifting up and away from the ochre hand. Coral pink sky ground.

SECOND ROW
• ONE slender woody TWIG with exactly FIVE separate green leaves, each a different outline. One round leaf and one lobed oak leaf to the left, one heart and one long blade to the right, one star-shaped maple leaf at the tip. Five leaves total. Night blue ground.
• A vivid red HEART shape, both lobes and pointed bottom clearly visible, clasped tightly by a few thick branching golden brown tree ROOTS coiling over and around the heart on wet slate blue-grey.
• A SINGLE giant hooked rose THORN jutting down from the underside of a smooth green stem, one triangular spike like a fang. A large drop of red blood to the left of the spike and an equally large drop of yellow gold to the right on deep teal.
• A bright winding PATH through a red evening landscape, barred across its whole width by a low hedge of great arching dark thorn stems. A few huge spikes in the foreground. Red evening ground.
• A sweeping evergreen PINE SPRIG tied with one large pink ribbon BOW. Dark fir green needles in broad fan shapes behind the two pink loops and the ends of the ribbon, on snow blue.

THIRD ROW
• A single large pointed brown SEED sprouting a fresh green shoot, with a tiny glowing arched DOOR in its flank painted in flat warm yellow, on rich black earth.
• A little rust-red and cream songbird peeping out from a snug thick green BLANKET tucked around it. Small beak in profile, great folded layers of mossy green cloth wrapped up to its neck on ocean blue.
• A mighty old mossy GIANT bent over the tops of small dark evergreen trees. Hunched green shoulders high at the left, a heavy brow, long nose and hanging moss beard looking down to the right, on muted soft pink.
• A reaping SICKLE with a great crescent blade, solid scarlet red from heel to tip, on a short wooden handle. It sweeps over a bundle of cut golden stalks on misty pale blue.
• A PAIR of violet blue bell flowers, two big flared hanging bells side by side from a single slender curved green stalk on muted lemon yellow.

BOTTOM ROW
• A large black and yellow striped HORNET flying diagonally across the front of a pear-shaped grey paper nest. Bold pale wings, pointed stinger, simple wavy bands of paper with a single dark entrance on sea green.
• A little square fenced FLOWER BED seen from directly overhead, tilted at an angle. Four low wooden rails with corner posts surround brown soil, three pink flowers and leaves. Terracotta ground.
• A BOUQUET bursting apart in a great starburst. Flaring golden yellow, orange, ivory and hot pink blossoms, a few big flying petals, green stems splaying out from a tight bundle at bottom centre on dark green.
• Bold blue RAINDROPS above, landing on a broad arched green LEAF in the middle. Below the leaf a smaller open scarlet UMBRELLA with hooked handle. Three clear shapes one above the other on peach paint.
• A powerful inward curling spiral made from big red and yellow autumn maple LEAVES caught in the wind. Clear individual pointed leaves swirling round a dark centre, smaller ones toward the middle. Steel blue ground.

All 20 should look like they were painted with exactly the same brush as the reference. Only the artwork.
```

## abilities-5.png

```text
Finish this sheet of twenty hand-painted ability icons. The FIRST attached image is the working painting to correct in place. The SECOND image, old-spells.png, is the original STYLE REFERENCE. Preserve the first image's exact grid, colour schemes, subjects, poses, painting and order. The same artist painted both on the same day. Make these few corrections to the first image.

TOP LEFT SQUARE, bouquet on orange brown. It needs FIVE open lilies. Add the missing fifth ivory lily at the lower right of this bunch, above the trailing ribbon. Fit five separate flower heads together, each with a distinct group of golden stamens, in a cluster of three across the top and two across the lower part. Keep the red tie and green stems below. Count five visible lily blossoms.

SECOND ROW, FIRST SQUARE, gold harp on cold green. Only ONE string should be snapped. Join the other broken string back up. Make a very clear break in just the centre string, its two loose tips bending away from each other across an open gap. Every string on either side remains straight and intact.

SECOND ROW, THIRD SQUARE, blunt arrow on rust red. Keep the whole arrow including the white fletching and round blunt wooden head. Tie one single large green leaf round its blunt head with the cord, instead of the two little leaves.

THIRD ROW, THIRD SQUARE, chalk mark. Leave a little more of the warm grey ground visible at the corners behind the dark wood and its large, rough white chalk cross.

All other tiles stay as painted. Keep the whole hawk including its wingtips in frame, three bees around the straw hat and veil, the torn wing, the two red-fletched arrows, translucent lone feather, blue fox tail flame, open hand and released bowstring, hugging arms and helmet, and nettle arrow where they are. Preserve all twenty crisp silhouettes, distinct natural colours and strong diagonals, easy to recognise at 32 pixels.

Look closely at how old-spells.png was painted. Follow the old gold bell and old green leaf for big areas of hand-laid colour, the old white feather for the few broad strokes needed to suggest plumage, the old hood and hourglass for deep shadow. Keep that beautiful slightly rough opaque brushwork. Wide streaks of lighter pigment skip across each broad plane. Leave the marks in. Simple, decisive two-dimensional shapes with very few facets. Deep almost-black shadow painted thickly behind the subject, offset to one side. A dark rich ground slashed diagonally with two great tapering strokes of lighter colour, or two darker strokes on a muted light ground. Only as much modelling as the reference. No tiny detail, individual hairs, fine contours, smooth gradients, polished digital effects, cartoon line art, vector shapes, gleam, glitter, glow, bloom or 3D rendering.

Keep the canvas exactly as it is. One 5:4 landscape image. Exactly FIVE equal square icons horizontally times FOUR vertically. Full bleed, touching along straight aligned cuts at one fifth intervals across and one quarter intervals down. No border, frames, space between squares, captions, numbers, letters or signatures. Show the finished sheet alone.
```

## abilities-6.png

```text
This is a continuation of old-spells.png, the attached painting. Paint a fresh set of twenty original ability icons on that exact template. The same artist painted them the same day. Preserve the reference's hand, shape design, simplicity, values, canvas and absolutely exact five-by-four grid. Change the motifs and give EACH square its own colour scheme.

One 5:4 landscape image. Exactly FIVE equal square icons horizontally times FOUR vertically. Full bleed, touching along straight aligned cuts at one fifth intervals across and one quarter intervals down. Keep the exact positions of the original cuts fixed, at x = 280, 560, 840, 1120 and y = 280, 560, 840 for five by four 280-pixel squares. No border, frames, space between squares, captions, numbers, letters or signatures. The twenty designs are listed below in reading order. Make each a single HUGE iconic silhouette, comfortably inside its own edges, instantly clear when shrunk to 32 pixels. Keep a little breathing room for the tips and edges.

Look closely at how the reference was painted. Follow the old gold bell and old green leaf for big areas of hand-laid colour, the old white feather for the few broad strokes needed to suggest plumage, the old hood and hourglass for deep shadow. Keep that beautiful slightly rough opaque brushwork. Wide streaks of lighter pigment skip across each broad plane. Leave the marks in. Simple, decisive two-dimensional shapes with very few facets. Deep almost-black shadow painted thickly behind the subject, offset to one side. A dark rich ground slashed diagonally with two great tapering strokes of lighter colour. Keep the grounds deep and the contrast strong, with the same shadows and richness as the original. Only as much modelling as the reference. No tiny detail, individual hairs, fine contours, smooth gradients, polished digital effects, cartoon line art, vector shapes, gleam, glitter, bloom or 3D rendering. Paint light as clear flat shapes of saturated colour.

Each icon is its own little colour composition. Vary the dominant hue from neighbour to neighbour, including up and down. Preserve the distinct ground specified for every square. On the lighter grounds use muted coloured paint with two darker diagonal strokes and the same deep shadow under the subject, never plain white. Each arrow ability has a strikingly DIFFERENT silhouette and colour. No single-colour rows or columns.

ROW 1, left to right
1. Dancing Feet. Two supple red-brown leather boots with turned cuffs dancing mid-step over a tilted white chalk circle, one toe down and the other heel kicked high. Mint ground.
2. Tempo. A whole pyramidal wooden metronome of dark walnut, broad at its base with a simple upright scale. A single golden arrow swings to the right as its long pendulum needle, with a square sliding weight. Peach ground.
3. Last Word. A whole cracked ivory skull with deep dark eye sockets. A single red-feathered arrow lodged diagonally in the cracked forehead. Pale green ground.
4. Breathe Out. Close side profile facing right, visible nose and pursed lips under a deep indigo hood, blowing out a great curling cloud of white breath in cold air. Winter blue ground.
5. Rapid Draw. An OPEN brown gloved hand, palm out, with fingers spread wide, holding FOUR arrows BETWEEN its fingers. Four separate silver points fanning upward, each slender shaft visible in a gap between the fingers. Broad speed strokes behind the hand. Bright green ground.

ROW 2, left to right
1. Follow Through. A whole curved golden yew bow on the diagonal, its string still swinging between the hooked ends after the shot. Three broad curved ivory brush strokes beside the vibrating string. Rose grey ground.
2. Spread the Nest. A big ribbed papery tan wasp nest with a dark entrance hole splits along a jagged crack into two smaller matching nests tumbling off to the right. Royal blue ground.
3. Through and Through. ONE heavy arrow punching diagonally through the centres of THREE staggered red shields with steel rims, point emerging beyond the last shield. Sand yellow ground.
4. Smoke Arrow. A broad steel-tipped arrow flying up right, its wooden shaft emerging from a thick billowing trail of grey smoke that curls behind it. Apple green ground.
5. Swarm Volley. A sweeping cloud of many dark plum arrows diving down left together like a swarm of hornets in the pink evening sky. A few large strong arrow silhouettes with distinct heads, shafts and fletchings in the foreground with a flock of smaller arrows behind. Pink evening ground.

ROW 3, left to right
1. Splitting Arrow. A silver arrowhead driving straight down like a wedge into the nock of a second arrow, splitting it down the middle. One Y-shaped wooden shaft, its two splayed red-feathered halves forced wide apart to either side of the iron wedge. A couple of bold splinters spring free. Turquoise ground.
2. Heavy Head. A thick arrow shaft thrusting up right tipped with an enormous blunt dark iron head shaped like a clenched metal fist, four blocky knuckles forward, orange fletching behind. Mustard ground.
3. Steady. Close view of a horizontal leather-braced archer's forearm resting firmly atop a large grey stone, hand gripping an upright wooden bow. Moss ground.
4. Arrowfall. A stand of thick black arrows stuck point down upright in a grassy field, large black flights at the top silhouetted against a streaked scarlet red sky. Red sky ground.
5. Hornet Season. A single long arrow with a bold black and yellow striped shaft, sharp gold point up right, broad translucent pale blue insect wings sprouting from the shaft. Forest green ground.

ROW 4, left to right
1. The One Arrow. A single elegant jet-black arrow, black head and black fletching with bright gold rings around the shaft. Lying diagonally on the great folds of wine red velvet cloth. Wine red ground.
2. Find the Gap. A close-up of the torso of a knight in blue steel plate armour, one arm lifted. A single bright golden sliver of light in the vulnerable gap under the arm between breastplate and shoulder plate. Navy ground.
3. Queen's Sting. A great hornet seen from directly above, head at top wearing a little three-point gold crown, amber and black striped abdomen, narrow waist, six legs, wings spread wide and stinger pointing down. Deep magenta ground.
4. Lance the Boil. A round lime green blister bulging out of a dark green mound. A sharp silver arrow point descending from upper right and pressing a dimple in the top of the blister. Dark violet ground.
5. Numbing Quill. One long stiff porcupine quill, boldly banded black and ivory, tapering down left to a point dipped in vivid cobalt blue with a single heavy blue drop. Muted cream ground with two darker ochre strokes.

Show the finished sheet alone. Strong silhouettes, broad painterly strokes and the same level of restraint as the reference in every tile.
```

## abilities-7.png

```text
Repaint all twenty squares of the attached old-spells.png IN PLACE. Keep the exact grid locked and replace the contents of every square. The same painter is making the next set of spells. The second attached painting, approved.png, is another finished set in the same game. Match the actual paint marks, shape language, size and simplicity in those pictures so closely that the sets can be used interchangeably. All new subjects.

Landscape 5:4 PNG. Exactly 5 equal columns across, exactly 4 equal rows down. The canvas is 1400 by 1120, each square 280 by 280. Edge to edge. Straight cuts at x = 280, 560, 840, 1120 and y = 280, 560, 840. Lock the horizontal cut between rows two and three to the exact halfway line of the picture. Keep the top and bottom rows exactly one quarter high each. No margins, no gutters, no outlines around tiles, no text of any kind. Keep every motif wholly in its own square. Leave a sliver of ground around the important tips.

Look closely at how the reference was painted. Follow the old gold bell and old green leaf for big areas of hand-laid colour, the old white feather for the few broad strokes needed to suggest smoke or cloth, the old hood and hourglass for deep shadow. Keep that beautiful slightly rough opaque brushwork. Wide streaks of lighter pigment skip across each broad plane. Leave the marks in. Simple, decisive two-dimensional shapes with very few facets. Deep almost-black shadow painted thickly behind the subject, offset to one side. A dark rich ground slashed diagonally with two great tapering strokes of lighter colour. Only as much modelling as the reference. No tiny detail, individual hairs, fine contours, smooth gradients, polished digital effects, cartoon line art, vector shapes, gleam, glitter, bloom, glow or 3D rendering.

One huge clear silhouette almost filling each square. Strong diagonals. Instantly readable at 32 pixels. Independent palettes using natural colours on each subject against the specified ground. Where pale, use a muted painted colour with two darker swipes and a deep shadow, never pure white. Every silhouette and colour combination is different.

Paint in this exact order, reading left to right with FIVE images on each line of the grid.

TOP ROW
• An unlit ivory wax CANDLE with a thick wax drip, recently snuffed. A plume of pale blue smoke rises from its black wick and ends in a loose curl. Deep blue ground.
• A straight hollow honey-coloured reed BLOWPIPE angled up right with one bold tuft of red feathers tied to the shaft. Show the dark mouth of the tube. Very light pastel lilac ground with darker lavender brush swipes.
• One spinning GOLD COIN, embossed with a simple lozenge, tilted diagonally to show the thick edge and the golden face, two curved gold motion swipes either side, on stone grey.
• A sharp silver knife cutting diagonally through the middle of a big blank paper SCROLL unfurling like speech. The two halves curl away from the blade. Maroon ground.
• THREE big scarlet SLASHES tapering to points diagonally up right, with heavy red drops falling below. Warm bone white ground with beige strokes.

SECOND ROW
• A short broad KNIFE with a dark grip, sweeping up right, a great cool silver arc behind the blade on burnt orange.
• A single wide open ivory eye with a dark pupil peering out of a billowing RED CLOUD, curling away in the wind. Grey blue ground.
• A huge black KEYHOLE in warm brown wood, with one lit yellow eye staring out through the round top of the keyhole. Warm brown ground.
• Two hands, one at lower left and one at upper right, pulling a single thin straight RED RIBBON tight between them across the black ground. Short red tails.
• An empty dark slate blue CLOAK tumbling down, hollow hood tipping sideways onto a heap of loose collapsed folds. Nobody inside. Dusty rose ground.

THIRD ROW
• A brown leather GLOVED FIST twisting a brass dagger hilt, short blade pointing down left. One curved stroke of motion. Turquoise ground.
• A vivid poison GREEN SKULL rising like vapour from a broken green glass bottle with a round belly and its neck broken off in jagged points. Dark orange ground.
• A large parchment WANTED POSTER tacked to wood by a single nail. Bold simple portrait of a sheep with a dark face, ears and cream wool. Two scribble strokes below, no lettering. Pine green ground.
• A wooden lookout PLATFORM high in the fork of a leafy green treetop, flying one red triangular flag. Gold ground.
• From behind, one long PALE HAND rests on someone else's dark clothed shoulder, icy white fingers draped down over the shoulder in close up. Ink blue ground.

BOTTOM ROW
• A vivid VIOLET CLOAK whipping sideways to the left in great pointed folds past a single long diagonal silver blade. Sand ground.
• A fan of FIVE silver KNIVES like playing cards. All five points spread out wide at the top and five short handles together at the bottom. Emerald ground.
• A circular RING OF BLADES, seen from above, curved steel knife blades chasing each other in a perfect circle with a large open middle. Mustard ground.
• A bold red HANDPRINT with four spread fingers and a thumb stamped on a pale green wooden door, iron hinge at one edge. Pale green ground.
• FIVE small distinct standing FIGURES side by side at the bottom, dwarfed by ONE single long human-shaped shadow stretching diagonally behind and above all five. Honey yellow ground.

All 20 should look like they were painted with exactly the same brush as the reference. Only the artwork. Copy the exact equal square grid of the attached paintings throughout.
```

## abilities-8.png

```text
Repaint all twenty squares of the attached old-spells.png IN PLACE. Keep the exact grid locked and replace the contents of every square. The same painter is making a second set of spells. Match the actual paint marks, shape language, size and simplicity in that picture so closely that the two sets can be used interchangeably.

Landscape 5:4 PNG. Exactly 5 equal columns across, exactly 4 equal rows down. The canvas is 1400 by 1120, each square 280 by 280. Edge to edge. Straight cuts at x = 280, 560, 840, 1120 and y = 280, 560, 840. No margins, no gutters, no outlines around tiles, no text of any kind. Keep every motif wholly in its own square. Preserve the reference grid especially along the TOP of the last row. Give the third row its FULL HEIGHT, right down to the bottom of the old leaf. The compact bottom row must stay strictly within the lower quarter of the painting.

Study the brushwork of the old bell, lily, arrow and feather. Paint just as boldly and simply in opaque, broken, overlapping strokes. A little dry-brushed colour variation within big planes, broad streaky highlights laid in by hand. Slightly imperfect edges. A strong near-black offset shadow just behind each subject is important. One huge clear silhouette almost filling each tile. A couple of thick, fast, tapered brush swipes on dark painted colour behind it. Very graphic, strong diagonals, easy to see at 32 pixels. Keep the same few strokes, even when painting glass, hands and faces. Don't clean up the painting into a smooth cartoon, vector, glossy render or detailed fantasy illustration. No fine lines, glints, sparks, halos, glow or extra detail.

The new set has independent palettes per square. No colour coding by row. Pick out the natural colours on each subject against the specified ground. For pale colours paint a muted ground with two darker brush slashes, never blank white. Keep neighbouring icons distinct. Vary the shapes and colours of all the bottles.

Paint in this exact order, reading left to right with FIVE images on each line of the grid.

TOP ROW
• A round COPPER STILL, curved distilling pipe and a row of three tiny copper cups in front, on dark blue.
• An unrolled cream parchment LIST at a slant. Four thick black scribbled lines without letters, one line struck through in red, on old paper tan.
• A chunky BRASS TAP with a T handle and a single golden drop falling from the curved spout, on violet.
• A shallow open metal TIN overflowing with big sharp WHITE CRYSTALS, on rust red.
• A tall dusty BLACK BOTTLE leaning slightly right, a broad round gold seal and three small golden rays around its cork, on royal purple.

SECOND ROW
• A glass BOTTLE smashing on a grey stone in a crown of big blue drops, angled broken bottleneck above the splash, on peach.
• A wide strip of brown LEATHER with a split diagonal seam, thick ivory stitches snapping and springing apart across the black opening, on teal.
• A round cobalt BLUE BOTTLE with a little storm trapped inside its belly, a dark curling cloud and a single white lightning bolt, on wheat.
• A steel KNIFE with a row of deep triangular SAW TEETH all along its cutting edge, a dark wood handle lower left and blade pointing up right, on lavender.
• A squat terracotta CLAY POT with a wide lip leaking a great billowing curl of grey smoke from its mouth, on orange.

THIRD ROW
• A tall hanging iron CHANDELIER with four candles. Two on the left burn gold, two on the right have gone dark with smoke trailing up. Chain at the top, pendant at the bottom, on plum.
• A full circular wreath of TEN long thin curved silver BLADE ARCS, broad at the base tapering to razor points, whirling around an EMPTY RED CENTRE, on scarlet.
• An inverted wine FLASK in the upper left pouring into an open MOUTH of a drinker in profile, head thrown back at lower right, on deep green.
• A heavy grey STONE FLASK tilted to the left, blocky square shoulders, angular body and a large rough granite cork, on sunset red and orange.
• A DART shooting up right out of a reed blowpipe. Hollow bamboo tube in the bottom left corner, then a yellow tuft at the BACK of the dart, then a long sharp steel needle pointing out towards TOP RIGHT. On faded blue.

BOTTOM ROW
• A slim diagonal test tube of liquid SILVER with two white feathered WINGS spread wide, on raspberry.
• A broad YELLOW ACID PUDDLE burning a ragged gap through the blade of a diagonal steel SWORD, on night blue.
• A small vivid GREEN VIAL with a brown SNAKE tightly curled around it, head up beside the cork, on painted chalk white with two muted grey brush swipes.
• A pair of warm brown HANDS winding an ivory BANDAGE. One hand turns the roll and the other pulls the strip of cloth taut, on dusty pink.
• A vigorously shaken amber BOTTLE tipping left, a big frothy crest of ivory FOAM gushing out of the open neck, on lemon yellow.

All 20 should look like they were painted with exactly the same brush as the reference. Four exactly equal rows with five square icons each. Only the artwork.
```

## lore1.png

All icons except Hailstones and Heat Haze.

```text
This is a continuation of old-spells.png, the attached painting. Paint a fresh set of twenty original ability icons on that exact template. The same artist painted them the same day. Preserve the reference's hand, shape design, simplicity, values, canvas and absolutely exact five-by-four grid. Change the motifs and give EACH square its own colour scheme.

One 5:4 landscape image. Exactly FIVE equal square icons horizontally times FOUR vertically. Full bleed, touching along straight aligned cuts at one fifth intervals across and one quarter intervals down. No border, frames, space between squares, captions, numbers, letters or signatures. The twenty designs are listed below in reading order. Make each a single HUGE iconic silhouette, comfortably inside its own edges, instantly clear when shrunk to 32 pixels. Leave a sliver of painted ground around the important shapes so that the tips and rims are intact.

Look closely at how the reference was painted. Follow the old gold bell and old green leaf for big areas of hand-laid colour, the old white feather for the few broad strokes needed to suggest plumage, the old hood and hourglass for deep shadow. Keep that beautiful slightly rough opaque brushwork. Wide streaks of lighter pigment skip across each broad plane. Leave the marks in. Simple, decisive two-dimensional shapes with very few facets. Deep almost-black shadow painted thickly behind the subject, offset to one side. A dark rich ground slashed diagonally with two great tapering strokes of lighter colour. Only as much modelling as the reference. No tiny detail, individual hairs, fine contours, smooth gradients, polished digital effects, cartoon line art, vector shapes, gleam, glitter, bloom or 3D rendering. Use the same simple strokes for glass, metal and light as on the old hourglass. Bold diagonal compositions.

Each icon is its own little colour composition. Vary the dominant hue from neighbour to neighbour, including up and down. Preserve the distinct ground specified for every square. No single-colour rows or columns. Two pale grounds are important exceptions to the dark backgrounds. Behind the dagger use light pastel ice blue with darker blue slashes. Behind the watering can use pale peach with darker peach slashes. Keep those colours muted, painted and never white. No two subjects should share both shape and main colour.

ROW 1, left to right
1. Polished Shield. A soft folded blue polishing cloth wiping a broad bright swathe across a round silver shield with a gold rim. The cloth lies across the lower right of the plain shield face. Wine red ground.
2. Morning Drill. A knight's steel kettle helmet with a very broad sloping brim, hung at a jaunty angle on a stout wooden practice post with a crossbar. Sage green ground.
3. Sweet Sap. A simple hollow wooden tap sticking out of the side of a maple trunk, one great golden amber drop hanging from its mouth. Ruby ground.
4. Slowroot. A silver dagger from lower left to upper right, a gnarled wet brown root coiling around the blade, one blue water drop at its tip. Very light pastel blue ground with two darker strokes and a deep shadow.
5. Aftertaste. A bright green eating fork pointing up right with four tines and a single bold curl of pale mint vapour rising from the tips. Rust ground.

ROW 2, left to right
1. Hailstones. White round hailstones bouncing off the top of a dark indigo closed knight's helmet with a black visor slit, short white ricochet marks. Grey violet ground.
2. Killer Bees. Three black and yellow hornets with pointed striped abdomens and swept ivory wings, flying diagonally in a wedge, one leading and two trailing, viewed from above. Garnet ground.
3. Moth Season. THREE large pale ivory moths circling a warm golden lantern with a dark iron frame, one moth on either side and one below. Navy ground.
4. Thorn and Flower. A single curved green stem, a crimson rose opening on the left side and one great ivory thorn like a hooked fang jutting from the right side. Black ground.
5. Open Sores. A torn tawny leather hide with exactly FIVE long parallel claw rips, five distinct dark red slashes cutting diagonally through the leather. Olive yellow ground.

ROW 3, left to right
1. Twin Aegis. Two overlapping round blue shields, each bearing a big gold sun emblem and gold rim. One high left, one low right. Show both suns and keep both shields entirely inside the square. Clay red ground.
2. Second Pocket. A broad diagonal brown leather belt with two small corked glass vials held in two separate leather loops. One red potion and one turquoise. Slate ground.
3. Bloom. One pink blossom seen straight from the front. Exactly FIVE big round pink petals with a simple golden centre. Dark violet ground.
4. Watered Daily. A tin watering can tilted down left, water drops pouring from the end of its spout onto a little two-leaf green sprout. Pale peach ground with darker painted strokes.
5. Bigger Bang. A fat wooden powder keg with two wide iron hoops and a stubby fuse. The whole barrel still in one piece, a hot orange zigzag crack splitting open across the hoops. Violet blue ground.

ROW 4, left to right
1. Heat Haze. A tall wavering orange pillar of shimmering heat, a broad wavy vertical stroke rising from a golden desert dune. Turquoise ground.
2. Six Sides. One six-sided aqua crystal seen from directly above. Clear hexagonal outer shape with just six large facets leading to a lighter hexagon in the centre. Dark amber ground.
3. Somewhere. A small sandy island with one leaning green palm tree and a slash of turquoise sea enclosed entirely inside a big glass bubble. Dusk pink ground.
4. Really Dead. A big worn brown leather boot leaning against a grey arched tombstone. Blank stone, no symbols or inscription. Show the whole boot. Sickly green ground.
5. Sticky. A tilted long-necked green glass flask held fast in a sticky web of golden honey stretching from side to side, thick strands sagging into big amber drips. Brick red ground.

Show the finished sheet alone. Strong silhouettes, broad painterly strokes and the same level of restraint as the reference in every tile.
```

## lore1.png, second render

```text
Repaint all twenty squares of the attached old-spells.png IN PLACE. Keep the exact grid locked and replace the contents of every square. The same painter is making a second set of spells. Match the actual paint marks, shape language, size and simplicity in that picture so closely that the two sets can be used interchangeably.

Landscape 5:4 PNG. Exactly 5 equal columns across, exactly 4 equal rows down. The canvas is 1400 by 1120, each square 280 by 280. Edge to edge. Straight cuts at x = 280, 560, 840, 1120 and y = 280, 560, 840. No margins, no gutters, no outlines around tiles, no text of any kind. Keep every motif wholly in its own square.

Study the brushwork of the old bell, lily, arrow and feather. Paint just as boldly and simply in opaque, broken, overlapping strokes. A little dry-brushed colour variation within big planes, broad streaky highlights laid in by hand. Slightly imperfect edges. A strong near-black offset shadow just behind each subject is important. One huge clear silhouette almost filling each tile. A couple of thick, fast, tapered brush swipes on dark painted colour behind it. Very graphic, strong diagonals, easy to see at 32 pixels. Keep the same few strokes, even when painting insects, wood, glass and steel. Don't clean up the painting into a smooth cartoon, vector, glossy render or detailed fantasy illustration. No fine lines, glints, sparks, halos or extra detail.

The new set has independent palettes per square. No colour coding by row. Pick out the natural colours on each subject against the specified ground. Keep neighbouring icons distinct. Use muted pale blue and peach paint where specified with two DARKER sweeping strokes and the same near-black shadow. No white backgrounds. No two icons have both the same silhouette and the same main colour.

Paint in this exact order, reading left to right with FIVE images on each line of the grid.

TOP ROW
• A soft folded BLUE POLISHING CLOTH rubbing across the lower right of a bright round silver shield with a gold rim on wine red. A broad freshly wiped swathe across the plain metal.
• A knight's wide-brimmed steel KETTLE HELMET hanging at an angle on a wooden practice post with a crossbar on sage green.
• A hollow wooden SAP TAP projecting from the bark of a maple tree trunk, a single plump amber drop about to fall from the spout on ruby red.
• A long steel DAGGER tilted up right with a twisting wet brown tree ROOT coiled around the blade, a water drop hanging from the root. Muted PALE powder blue ground with darker blue strokes.
• A leaf-green eating FORK angled up right with four long tines and a thick S-shaped curl of pale vapour rising from the tines on rust.

SECOND ROW
• Several round white HAILSTONES bouncing up off the dome of a dark closed steel knight's helm with a black visor slit, short bounce marks on grey violet.
• THREE black and gold striped HORNETS flying up right in a tight triangular wedge, one in the lead and two behind. Seen from above with swept pale wings and pointed striped abdomens, no faces. Garnet ground.
• THREE pale ivory MOTHS circling a hanging iron lantern with warm yellow panes. Moths at upper left, upper right and below the lamp. Navy ground.
• A red ROSE on one side and one very large sharp hooked THORN on the opposite side of the same arching green stem on black. Give the thorn as much weight as the bloom.
• A piece of ragged brown LEATHER with exactly FIVE separate long diagonal claw rips through it, five parallel slashes of deep red on the hide. Olive yellow ground.

THIRD ROW
• TWO round blue SHIELDS overlapping diagonally, each with a large gold sun and a gold rim. Show both sun emblems clearly on clay red.
• A broad diagonal leather BELT carrying two small glass vials held in brown leather loops, corks up, red and turquoise brews on slate.
• A single big PINK BLOSSOM turned face-on with exactly FIVE rounded pink petals surrounding a yellow centre on dark violet.
• A tilted blue-grey tin WATERING CAN pouring a few drops from its long spout onto a bright green sprout below on muted peach with deeper peach brush strokes.
• A fat wooden POWDER KEG with a short fuse and two broad iron hoops. Keep the entire barrel shape clear, just starting to split open at the hoops along one orange jagged crack. Violet blue ground.

BOTTOM ROW
• A tall wavering ORANGE PILLAR of rippling heat rising above a curved sandy desert dune. Bold undulating column against turquoise.
• A single six-sided aquamarine CRYSTAL viewed from straight overhead. Perfect hexagon outline with six chunky facets and a flat centre, on dark amber.
• A big round glass BUBBLE enclosing a tiny sand island with one green palm tree and a stroke of blue sea, on dusk pink. Everything contained inside the bubble.
• A large brown leather BOOT leaning against a heavy grey arched TOMBSTONE on sickly green. Bare stone, absolutely no writing or marks.
• A tilted pear-shaped green glass FLASK caught fast in a sticky web of thick golden HONEY strands and hanging drops that stretch to the edges on brick red.

All 20 should look like they were painted with exactly the same brush as the reference. Only the artwork.
```

## lore2.png

```text
Repaint all twenty squares of the attached old-spells.png IN PLACE. Keep the exact grid locked and replace the contents of every square. The same painter is making a second set of spells. Match the actual paint marks, shape language, size and simplicity in that picture so closely that the two sets can be used interchangeably.

Landscape 5:4 PNG. Exactly 5 equal columns across, exactly 4 equal rows down. The canvas is 1400 by 1120, each square 280 by 280. Edge to edge. Straight cuts at x = 280, 560, 840, 1120 and y = 280, 560, 840. No margins, no gutters, no outlines around tiles, no text of any kind. Keep every motif wholly in its own square.

Study the brushwork of the old bell, lily, arrow and feather. Paint just as boldly and simply in opaque, broken, overlapping strokes. A little dry-brushed colour variation within big planes, broad streaky highlights laid in by hand. Slightly imperfect edges. A strong near-black offset shadow just behind each subject is important. One huge clear silhouette almost filling each tile. A couple of thick, fast, tapered brush swipes on dark painted colour behind it. Very graphic, strong diagonals, easy to see at 32 pixels. Keep the same few strokes, even when painting fur, fire, glass and faces. Don't clean up the painting into a smooth cartoon, vector, glossy render or detailed fantasy illustration. No fine lines, glints, sparks, halos or extra detail.

The new set has independent palettes per square. No colour coding by row. Pick out the natural colours on each subject against the specified dark ground. Keep neighbouring icons distinct. On pale grounds use muted coloured paint with two darker swipes and a deep shadow, never white. Keep the paint matte, no glow. Leave a sliver of ground around the important silhouettes.

Paint in this exact order, reading left to right with FIVE images on each line of the grid.

TOP ROW
• A sleek BLACK CAT landing lightly on four paws on straw yellow. Side view, back arched, pointed ears, yellow eyes and a high curling tail. Crouched low on all FOUR bent legs, two front paws and two hind paws clearly visible.
• An open wooden RAIN BARREL, stout oak staves and dark iron bands, blue water right up to the brim with a broad ripple. See the entire barrel, slightly from above. Grass green ground.
• A tawny BLOODHOUND HEAD in profile, great hanging dark ear, droopy jowls, long muzzle lowered to sniff one large red drop just ahead of the black nose. Leave a little air between nose and drop. Muted pale blue ground.
• A rich amber FIDDLE leaning up to the right, with a single feathered arrow crossing its strings like a violin bow. White fletching and a steel arrowhead. Emerald ground.
• Golden BALANCE SCALES with a little golden sun with bold rays sitting in one suspended pan and the other pan empty. Charcoal ground.

SECOND ROW
• A large red MAP PIN with an open round centre struck point first into the ground, black cracks spreading out beneath it. Deep teal ground.
• A silver armoured HAND holding a mason's plumb line from above. A pointed golden plumb bob hangs motionless from a straight vertical length of cord pinched between armoured thumb and finger. Warm grey ground.
• A spinning blue steel round SHIELD in tilted perspective at left, silver boss and rim. THREE thick nested ivory sound arcs sweeping out to the right like the old bell. One short, one medium, one long, painted in three tapering brush strokes. Moss green ground.
• A nearly circular bright green LEAF with a big scalloped bite taken out of its edge, on deep orange.
• TWO round iron BOMBS. One bursting into great black fragments around a fiery orange starburst, the other still a whole black ball with a short curved fuse. Both in full view on muted pale teal.

THIRD ROW
• Two bare human FEET touching down in a splash of living green vines. Both feet seen from slightly above, the two big toes nearest each other, five natural toes on each foot. Green tendrils and broad leaves curling up and out from under the feet. Strong orange ground.
• A weather-beaten wide brimmed brown leather HAT with a creased crown and a big pale sweeping feather in the hatband, on slate green.
• One great golden ocean WAVE curling over, its crest breaking in sweeping shapes of pale gold foam, on dark purple.
• A long PINK TONGUE shooting from an open mouth at lower left. The smooth rounded tip flicks a single separate pale blue droplet high to the right. Deep bottle green ground.
• A pair of chunky angular orange potion BOTTLES knocking together. Two distinct corks, two orange flasks with slanted sides, touching at the shoulder in a toast, bases spread wide apart. Dark violet ground.

BOTTOM ROW
• A scowling PAPER WASP NEST hanging from a short twig. Broad folds of grey-beige paper swirl down to a point, forming angry eye slits and a frowning dark entrance hole. Dark sea green ground.
• A wooden ROAD SIGN on a post with two arrow-shaped boards pointing apart. One points left, the other right. Plain honey coloured wood on storm blue.
• An OPEN PALM supporting a single whole arrow resting across it. A bare human hand palm up with four relaxed extended fingers and a separate thumb, all five visible. Red flight feathers to the left, shaft over the palm, silver arrowhead to the right. Lime ground.
• Five thick red TALLY STROKES painted on a wall of bone-coloured wooden planks. FOUR separate upright crimson marks with one long red diagonal through all four. Bone ground.
• A tight BUNDLE of very thin arrows firmly tied together around the middle with tan string. Fan of little silver points at upper right, long slim parallel shafts, ivory fletchings at bottom left, on dark teal.

All 20 should look like they were painted with exactly the same brush as the reference. Only the artwork.
```

## lore3.png

```text
This is a continuation of old-spells.png, the attached painting. Paint a fresh set of twenty original ability icons on that exact template. The same artist painted them the same day. Preserve the reference's hand, shape design, simplicity, values, canvas and absolutely exact five-by-four grid. Repaint every square in place. Change the motifs and give EACH square its own colour scheme.

One 5:4 landscape image. Exactly FIVE equal square icons horizontally times FOUR vertically. Full bleed, touching along straight aligned cuts at one fifth intervals across and one quarter intervals down. No border, frames, space between squares, captions, numbers, letters or signatures. The twenty designs are listed below in reading order. Make each a single HUGE iconic silhouette, comfortably inside its own edges, instantly clear when shrunk to 32 pixels.

Look closely at how the reference was painted. Follow the old gold bell and old green leaf for big areas of hand-laid colour, the old white feather for the few broad strokes needed to suggest plumage, the old hood and hourglass for deep shadow. Keep that beautiful slightly rough opaque brushwork. Wide streaks of lighter pigment skip across each broad plane. Leave the marks in. Simple, decisive two-dimensional shapes with very few facets. Deep almost-black shadow painted thickly behind the subject, offset to one side. A dark rich ground slashed diagonally with two great tapering strokes of lighter colour. Only as much modelling as the reference. No tiny detail, individual hairs, fine contours, smooth gradients, polished digital effects, cartoon line art, vector shapes, gleam, glitter, bloom or 3D rendering. Use the same matte paint even on honey, glass, fruit and steel.

Each icon is its own little colour composition. Use natural local colours on the subjects. Preserve the distinct ground specified for every square. On the two PALE grounds use muted coloured paint with two darker tapering strokes and the same deep offset shadow, never white. No single-colour rows or columns.

ROW 1, left to right
1. Honeyglaze. A broad silver knife slanting up right, thick golden honey running down the blade and hanging off the cutting edge in great amber drips. Dark green ground.
2. Itch. Close up of a human hand scratching a vivid red itchy patch on a bare forearm. Curled fingertips touch the red patch at centre. Pale yellow ground.
3. Good Soil. A steel digging spade thrust diagonally into a mound of rich dark brown soil with one big curling pink earthworm on the soil. Pale mint ground.
4. Long Stride. Side view of a giant steel greave and armoured boot in mid stride sailing OVER a low stone wall. The shin angles down from the upper left and the toe points out to the right. Leave clear blue air between the boot and the low bricks. Dusty blue ground.
5. Good Wood. A curved wooden bow stave partway through being carved. A two-handled steel drawknife across the stave peeling back one large attached curl of pale wood from the darker bark. Dark red ground.

ROW 2, left to right
1. Two for One. Exactly TWO separate vivid green sprouts with two leaves EACH growing apart from the same large split ochre seed. Two stems, one curving left and one curving right, four leaves total. Chestnut brown ground.
2. Company of Three. Exactly THREE little carved wooden jointed puppets holding hands in a row. Round heads, simple hinged limbs, honey-brown wood. Cornflower blue ground.
3. Long Live the Queen. A bold golden crown tilted a little, the top of the central point extending into a sharply hooked black and gold wasp stinger. Dark violet ground.
4. Ash to Ash. One whole squat dark clay urn seen slightly from above, from its foot to its wide open rim, full of grey ash with one hot red ember nestled in the ash. Mustard yellow ground.
5. Alibi. A pale ivory masquerade mask with two dark eye holes hanging askew by a red ribbon loop from a round brass doorknob above. Dusty blue ground.

ROW 3, left to right
1. Undertow. A deep dark whirlpool, broad curving turquoise waves spiralling down and swallowing a little wooden boat with a small cream triangular sail, tipping bow first into the black centre. Sea green ground.
2. Slow Tongue. A young brown bear cub in three-quarter profile with round ears and short golden muzzle, pink tongue licking thick golden honey on its raised paw. Simple angular locks of warm brown fur. Wine red ground.
3. Kinder Fury. One plump upright pear-shaped orange potion bottle, short neck and cork stopper. Two joyful curved eyes and a broad friendly smiling mouth formed in the amber glass. Sea green ground.
4. Stalwart. One stout stone castle tower with square battlements and a massive curved blue steel shoulder plate strapped over its right shoulder. Dusk violet ground.
5. Wild Fruit. Exactly THREE plump scarlet red berries hanging from one sharply thorned diagonal brown twig with a green leaf. Sea green ground.

ROW 4, left to right
1. Bullseye. A thick round archery butt of coiled golden straw with a small red spot in the very middle. A single arrow planted dead centre, its blue feathered tail projecting to the UPPER RIGHT. Natural straw all around the centre, no painted rings. Dark plum ground.
2. Encore. A rich red theatre curtain drawn half open, great sweeping folds of crimson velvet gathered to one side with a gold tie, revealing a wedge of gold. Gold ground.
3. Total Eclipse. A pitch black sun encircled by a bold flat white ring, wrapped in a sweep of large pointed shards of pale cyan ice. Deep ocean blue ground.
4. Sharp Morning. A chunky rectangular dark grey whetstone rubbing ACROSS the sharp silver edge of a diagonal lance tip. The stone overlaps the blade. Three bold orange sparks fly from the point of contact. Blue green ground.
5. Doses. A wide dark brown leather potion belt slung diagonally with exactly SIX small corked bottles side by side in six loops, red, orange, yellow, green, turquoise and violet. Night blue ground.

Show the finished sheet alone. Strong silhouettes, broad painterly strokes and the same level of restraint as the reference in every tile.
```

## lore4.png

All icons except Endless Noon and Smash and Grab.

```text
Repaint all twenty squares of the attached old-spells.png IN PLACE. Keep the exact grid locked and replace the contents of every square. The same painter is making a second set of spells. Match the actual paint marks, shape language, size and simplicity in that picture so closely that the two sets can be used interchangeably.

Landscape 5:4 PNG. Exactly 5 equal columns across, exactly 4 equal rows down. The canvas is 1400 by 1120, each square 280 by 280. Edge to edge. Straight cuts at x = 280, 560, 840, 1120 and y = 280, 560, 840. No margins, no gutters, no outlines around tiles, no text of any kind. Keep every motif wholly in its own square.

Study the brushwork of the old bell, lily, arrow and feather. Paint just as boldly and simply in opaque, broken, overlapping strokes. A little dry-brushed colour variation within big planes, broad streaky highlights laid in by hand. Slightly imperfect edges. A strong near-black offset shadow just behind each subject is important. One huge clear silhouette almost filling each tile. A couple of thick, fast, tapered brush swipes on dark painted colour behind it. Very graphic, strong diagonals, easy to see at 32 pixels. Keep the same few strokes, even when painting fur, fire, glass and faces. Don't clean up the painting into a smooth cartoon, vector, glossy render or detailed fantasy illustration. No fine lines, glints, halos or extra detail.

The new set has independent palettes per square. No colour coding by row. Pick out the natural colours on each subject against the specified ground. Even the pale colours are muted painted grounds with darker brush swipes, never white. Keep neighbouring icons distinct.

Paint in this exact order, reading left to right with FIVE images on each line of the grid.
 Every horizontal join must follow the original, in particular the join between the THIRD and FOURTH rows. All four rows exactly the same height.

TOP ROW
• A huge heavy ARROW lying across the flat top of a dark iron ANVIL. Extra thick chunky oak shaft like a battering ram, broad silver point upper right, cream fletching lower left. Deep crimson ground.
• One solid LOG with the blade of a woodcutter's axe shattered against it. Show the uncut round end of the wood, the jagged broken silver axe blade on a short handle with two large steel fragments flying off. Dull gold ground.
• A shadowless cream stone SUNDIAL tipped towards us, triangular upright brass fin and short radial marks in full sun. A single plain gold hoop encircles it, no shadow on the dial. Terracotta ground.
• A tawny leather GLOVE grasping a bouquet of bright green stinging NETTLES by their stems. A few big saw-toothed leaves, spreading out. Dark plum ground.
• One pink rose PETAL with a swift's long, pointed, swept blue-black wings growing out either side of it. One winged petal darting diagonally on a rich coral ground.

SECOND ROW
• A single silver-tipped LANCE planted straight upright to the left, its base throwing an extremely long dark lance-shaped shadow diagonally out across a muted pale gold ground with darker ochre strokes.
• A complete circular coil of intertwined forest green BRAMBLES with bold lime thorn tips. Large hooked thorns curve outwards and inwards all around the whole ring. Sunset red ground.
• A tall stack of rich yellow GOLD COINS. The slanting top coin has a bold clock face on it. Two thick black hands, short plain hour marks without numbers. Deep bottle green ground.
• A cupped bare hand holding dark rich SOIL. From the mound of earth grows a single vivid golden SPROUT with two spreading leaves of yellow gold. Dark bronze ground.
• BITTER MEDICINE. A man's face in three-quarter view pulling a very sour grimace, eyes squeezed shut, lips puckered with disgust over a green drinking cup. Very simple bold planes. Muted dusty pink ground.

THIRD ROW
• Five little golden SUNS with short pointed rays in a big arch. Exactly FIVE equal suns, one high in the middle, one midway down on either side, one low at each end. Space the five apart on a deep wine ground.
• A heavy intact steel AXE embedded in the top of a stack of split FIREWOOD. The lowest log is on fire, a few big tongues of gold and orange flame sweeping up around it. Night blue ground.
• A massive round slate-grey BOULDER rolling down a steep grassy green hillside towards the lower right, broad strokes of speed behind it. Sunset orange ground.
• A dark leather GLOVE thrusting out through a smashed window holding a large scarlet ruby GEM. A few big angular pieces of broken pale blue glass around the fist. Deep navy ground.
• A long diagonal ragged RIP in the air like a torn curtain. Inside the rip, deep dark indigo space with a spiral of little WHITE STARS far behind the torn edges. Coral ground.

BOTTOM ROW
• A thick sea-blue knitted SLEEVE unravelling diagonally, a few chunky wool stitches at the cuff giving way to big loose swooping loops of yarn on copper.
• Two matching silver riding SPURS next to one another, one on the left and one on the right, curved heel bands above two spiked star wheels striking bold yellow sparks below them. Brick red ground.
• Entire elegant white HERON standing on one very long slender dark leg. Curving neck, long golden bill, blue-grey wing folded at its side. Include foot and head. Rich aqua ground.
• Exactly TWO black and gold ARROWS flying side by side in parallel towards upper right. Long black shafts, gold points, black and gold fletching on dark bronze.
• A pair of HOODED FIGURES standing back to back. Hooded profiles facing opposite ways, one in deep blue looking left and one in russet looking right. Strong shadows and bold sweeping folds. Maroon ground.

All 20 should look like they were painted with exactly the same brush as the reference. Only the artwork.
```

## lore4.png, second render

```text
Repaint all twenty squares of the attached old-spells.png IN PLACE. Keep the exact grid locked and replace the contents of every square. The same painter is making a second set of spells. Match the actual paint marks, shape language, size and simplicity in that picture so closely that the two sets can be used interchangeably.

Landscape 5:4 PNG. Exactly 5 equal columns across, exactly 4 equal rows down. The canvas is 1400 by 1120, each square 280 by 280. Edge to edge. Straight cuts at x = 280, 560, 840, 1120 and y = 280, 560, 840. No margins, no gutters, no outlines around tiles, no text of any kind. Keep every motif wholly in its own square.

Study the brushwork of the old bell, lily, arrow and feather. Paint just as boldly and simply in opaque, broken, overlapping strokes. A little dry-brushed colour variation within big planes, broad streaky highlights laid in by hand. Slightly imperfect edges. A strong near-black offset shadow just behind each subject is important. One huge clear silhouette almost filling each tile. A couple of thick, fast, tapered brush swipes on dark painted colour behind it. Very graphic, strong diagonals, easy to see at 32 pixels. Keep the same few strokes, even when painting fur, fire, glass and faces. Don't clean up the painting into a smooth cartoon, vector, glossy render or detailed fantasy illustration. No fine lines, glints, halos or extra detail.

The new set has independent palettes per square. No colour coding by row. Pick out the natural colours on each subject against the specified ground. Even the pale colours are muted painted grounds with darker brush swipes, never white. Keep neighbouring icons distinct.

Paint in this exact order, reading left to right with FIVE images on each line of the grid.
 Every horizontal join must follow the original, in particular the join between the THIRD and FOURTH rows. All four rows exactly the same height.

TOP ROW
• A single enormously thick wooden ARROW with a big silver head resting diagonally across the top of a dark steel ANVIL. White feathers low left, tip high right. Crimson ground.
• IRONWOOD. One unbreakable log with a shattered axe blade on it. Round cut wood end left, broken axe head above, two big jagged steel fragments breaking away from the blade. Dull gold ground.
• A pale stone SUNDIAL tilted towards us, triangular upright brass fin, short radial marks and no shadow across the dial. One thick golden ring wreathes it. Terracotta ground.
• A brown leather GLOVE tightly grasping a bunch of vivid green NETTLES by their stems, a spray of large serrated leaves above. Plum ground.
• A single plump pink flower PETAL flying with a swift's pair of long swept-back blue-black wings attached to it. Vivid coral ground.

SECOND ROW
• A LANCE standing straight upright left of centre, silver point up. Its foot casts a very long near-black spear-shaped shadow diagonally away to the right, right across the pale gold ground.
• A full round wreath made of coiling green BRAMBLES, great sharp hooked thorns sticking out and into the middle all around the ring. Sunset red ground.
• A high stack of bright GOLD COINS seen obliquely. The topmost coin bears a bold clock face with two dark hands and tick marks, no numbers. Bottle green ground.
• An upturned bare HAND cradling a heap of very dark earth from which grows just one golden SPROUT with two golden leaves. Bronze ground.
• A man's face grimacing at the bitter taste of MEDICINE, eyes screwed tight, lips curled in a sour grimace, above a jade GREEN CUP. Dusty pink ground.

THIRD ROW
• FIVE small golden SUNS in a great arch over empty space. One high at the crest, two flanking it midway down, two low at the ends. Exactly five separate suns with gold centres and short rays like the old shield emblem. Wine ground.
• A whole steel AXE buried in the top of a pile of split LOGS, the lowest log burning with red and yellow flames. Night blue ground.
• A great round grey BOULDER hurtling downhill towards the lower left on a steep green grassy slope. Two broad strokes trailing it. Sunset orange ground.
• A black GLOVED FIST punching through a window clutching a big red GEM. Bold shards of light blue glass flying outward from the hole. Navy ground.
• A long ragged diagonal TEAR in the air as in a torn curtain, revealing the deep blue of outer space behind it. Far inside the opening is a white spiral of stars. Coral ground.

BOTTOM ROW
• A chunky blue knitted wool SLEEVE unravelling from the cuff into long freely looping strands of blue yarn on copper.
• Two silver riding SPURS side by side striking a few sharp yellow sparks. Each has a curved horseshoe-shaped band with a spiked metal wheel at its heel. Brick red ground.
• A whole white HERON in profile standing on a single very long slim leg. Gold beak, bent neck, blue-grey wing, full foot in view. Aqua ground.
• Just TWO parallel BLACK AND GOLD ARROWS flying side by side up right. Black shafts, broad golden arrowheads and black and gold feathers on bronze.
• TWO HOODED FIGURES back to back with their hoods touching. One in violet looking left and one in blue grey looking right. Strong opposing profiles and broad cloak folds on maroon.

All 20 should look like they were painted with exactly the same brush as the reference. Only the artwork.
```

## lore5.png

All icons except Rose Bed.

```text
Repaint all twenty squares of the attached old-spells.png IN PLACE. Keep the exact grid locked and replace the contents of every square. The same painter is making a second set of spells. Match the actual paint marks, shape language, size and simplicity in that picture so closely that the two sets can be used interchangeably.

Landscape 5:4 PNG. Exactly 5 equal columns across, exactly 4 equal rows down. The canvas is 1400 by 1120, each square 280 by 280. Edge to edge. Straight cuts at x = 280, 560, 840, 1120 and y = 280, 560, 840. No margins, no gutters, no outlines around tiles, no text of any kind. Keep every motif wholly in its own square.

Study the brushwork of the old bell, lily, arrow and feather. Paint just as boldly and simply in opaque, broken, overlapping strokes. A little dry-brushed colour variation within big planes, broad streaky highlights laid in by hand. Slightly imperfect edges. A strong near-black offset shadow just behind each subject is important. One huge clear silhouette almost filling each tile. A couple of thick, fast, tapered brush swipes on dark painted colour behind it. Very graphic, strong diagonals, easy to see at 32 pixels. Keep the same few strokes, even when painting fur, fire, glass and faces. Don't clean up the painting into a smooth cartoon, vector, glossy render or detailed fantasy illustration. No fine lines, glints, sparks, halos or extra detail.

The new set has independent palettes per square. No colour coding by row. Pick out the natural colours on each subject against the specified ground. Rich and dark where called for. Even a pale ground is muted painted colour with two darker strokes and a near-black shadow behind the subject, never plain white. Each subject has a unique combination of outline and dominant colour. Leave a slim breathing space around the ends of things so the full shapes read.

Paint in this exact order, reading left to right with FIVE images on each line of the grid.

TOP ROW
• Two bare human HANDS, warm ochre skin, gently cupping a little wounded bird with a pale bandage on its russet wing, head bowed, on night blue.
• A wild ROSE BUSH, a mass of twisting green stems studded with large ivory thorns and only one crimson rose, on ash grey.
• One long thick golden brown TAPROOT, carrot shaped, driving down deep from a small green leafy crown to one crooked point, on slate blue.
• An archer's narrowed human EYE behind a big triangular silver ARROW TIP. Close up, a slanting brow over the keen amber eye, the arrow pointing up right across the foreground just underneath. Dark green hood and ground.
• A squat square scarlet red INKWELL, uncorked and overflowing, a great run of dark indigo ink down over its lip and onto the ground. Warm muted cream background.

SECOND ROW
• The face of a BLACK CAT with tall pointed ears, one bright yellow eye, the other shut and slashed across by a single pale scar on emerald green.
• A full tawny brown HAWK banking with both wings spread, bold swept shapes of plumage, high above tiny blue mountain peaks on sunset red.
• A pile of three thick folded WOOLLEN BLANKETS, broad overlapping folds of cream, warm russet and dark blue cloth stacked heavily on one another, on heather mauve.
• A capped rectangular SILVER HIP FLASK tumbling diagonally, shaking between just two great dark curved motion swipes on bright yellow.
• A round CAGE OF THORNS encircling a crouching traveller. A small figure in a hooded leaf green cloak, brown boots visible beneath bent knees, inside a sphere of spiked dark briars. Lime ground.

THIRD ROW
• TWO FEATHERS, a long sweeping white feather and a much shorter blue-green one splayed apart, their quills bound together with a red tie on rich umber brown.
• A pair of warm red MITTENS with thick cream cuffs and distinct thumbs cupped around a small golden flame on deep pine green.
• A round russet LEATHER FLASK uncorked and blowing a single curling puff of white air out of its short neck towards upper right on cobalt blue.
• A big IRON GAUNTLET grabbing the top of a heavy grey iron ring. The ring hangs below the curled steel fingers, a large open circle on pale olive green.
• A folded parchment MAP with broad green land shapes across its accordion folds. A deep jagged tear cuts halfway down one fold, exposing dark plum ground.

BOTTOM ROW
• A WOODEN HEART, warm carved wood with one swirling grain mark, a sprig of spring green leaves growing directly out of the heart, on dusk violet.
• A bright yellow SUN with strong golden rays framed by two white clouds parting to reveal a gap of cerulean blue sky.
• A fist-sized VIOLET CRYSTAL tied tight with rope to a heavy iron ANCHOR. Diagonal, eye and both curved anchor flukes fully in view, on muted sand.
• A complete small archer's BOW in front of a leather belt with a brass buckle at the hip. The golden wooden bow is firing an arrow diagonally up right. Show its entire curved arc, both tips inside the square, bowstring and arrow on rust red.
• A red SALAMANDER leaping up right across the gap between two separate black coals with orange cracks. Long S curved tail, blunt little head and four clearly splayed legs, seen from above on muted sage green.

All 20 should look like they were painted with exactly the same brush as the reference. Only the artwork.
```

## lore5.png, second render

```text
This is a continuation of old-spells.png, the attached painting. Paint a fresh set of twenty original ability icons on that exact template. The same artist painted them the same day. Preserve the reference's hand, shape design, simplicity, values, canvas and absolutely exact five-by-four grid. Change the motifs and give EACH square its own colour scheme.

One 5:4 landscape image. Exactly FIVE equal square icons horizontally times FOUR vertically. Full bleed, touching along straight aligned cuts at one fifth intervals across and one quarter intervals down. No border, frames, space between squares, captions, numbers, letters or signatures. The twenty designs are listed below in reading order. Make each a single HUGE iconic silhouette, comfortably inside its own edges, instantly clear when shrunk to 32 pixels.

Look closely at how the reference was painted. Follow the old gold bell and old green leaf for big areas of hand-laid colour, the old white feather for the few broad strokes needed to suggest plumage, the old hood and hourglass for deep shadow. Keep that beautiful slightly rough opaque brushwork. Wide streaks of lighter pigment skip across each broad plane. Leave the marks in. Simple, decisive two-dimensional shapes with very few facets. Deep almost-black shadow painted thickly behind the subject, offset to one side. A dark rich ground slashed diagonally with two great tapering strokes of lighter colour. Only as much modelling as the reference. No tiny detail, individual hairs, fine contours, smooth gradients, polished digital effects, cartoon line art, vector shapes, gleam, glitter, bloom or 3D rendering. Paint fire and light as clear flat shapes of saturated colour.

Each icon is its own little colour composition. Vary the dominant hue from neighbour to neighbour, including up and down. Preserve the distinct ground specified for every square. No single-colour rows or columns. On the few pale grounds use muted coloured paint, two darker slashes and the same deep shadow, never white. Make every silhouette and main colour pairing unique.

ROW 1, left to right
1. Tender Care. Two warm tan bare hands gently cradling one small wounded russet and cream bird, drooping head, white bandage around its hurt wing. Night blue ground.
2. Rose Bed. A tangled rose bush of thick green canes bristling with huge hooked thorns, a single open crimson rose among all those spikes. Ash grey ground.
3. Taproot. One thick golden ochre carrot-shaped root plunging deep down, broad crown with a tuft of green leaves, tapering to a long twisting point. Slate blue ground.
4. Focus. Extreme close crop of one narrowed human archer's eye beneath a strong dark brow, sighting along an arrow. A broad silver arrow tip crosses the foreground just below the eye, aiming up right. Dark green ground.
5. Never Dry. A squat square red inkwell with a wide open neck, dark purple-black ink welling up and spilling in big rivulets over the red sides. Muted cream ground.

ROW 2, left to right
1. Nine Lives. A bold black cat's face from the front, tall pointed ears, one piercing yellow eye and one closed eye crossed by a pale diagonal scar. Rich emerald ground.
2. Whole Sky. A whole chestnut and ivory hawk soaring with both great wings spread wide, seen from below above a tiny row of distant pointed mountains. Sunset red ground.
3. Thick Weave. A weighty pile of three folded woollen blankets in thick soft layers of oatmeal, brick red and dusky blue, deep folds facing us. Heather purple ground.
4. Shaken, Not Stirred. A flat rectangular silver hip flask with rounded shoulders and a little screw cap, tilted sharply, between two strong curved motion strokes. Bright yellow ground with ochre strokes.
5. Briar Cage. A traveller in a hooded green cloak crouching low, knees tucked up and brown boots showing, trapped inside a big round cage formed by curving dark brown thorny branches. Lime green ground.

ROW 3, left to right
1. Extra Feather. Two feathers fanned apart, one long ivory feather and one short turquoise feather, tied together at the quills with a red cord. Deep umber ground.
2. Warm Hands. Two big red wool mittens with cream cuffs, thumbs turned inward, cupped around one small golden flame. Pine green ground.
3. Second Wind. A round brown leather water flask with a short open spout tilted up right, a great curling puff of white air blowing from its mouth. Cobalt blue ground.
4. Oath of Iron. A clenched iron gauntlet coming down diagonally, its thick armoured fingers gripping the top of a heavy iron ring. Show the big empty centre of the ring below the fist. Pale olive ground.
5. Fold the Map. An old golden parchment map folded in a zigzag, with a simple green coastline and a deep jagged tear running up one crease. Dark plum ground.

ROW 4, left to right
1. Heart of the Grove. A single heart shape carved from warm reddish wood, a bold swirl of wood grain and young green leaves sprouting from the top. Dusk violet ground.
2. Clear Sky. A bright golden sun with broad pointed rays shining through a gap between two sweeping banks of white and blue clouds. Rich cerulean ground.
3. Heavy Shards. A dark iron ship's anchor tilted diagonally, a large fist-sized violet crystal lashed to its shank with thick tan rope. Show both hooked flukes and top loop. Muted sand ground.
4. Off the Hip. Close crop of a small curved wooden bow firing an arrow to the right from beside a leather belt. Bold crescent bow and taut string in front of the hip, brass belt buckle visible at left. Rust red ground.
5. Pet Salamander. A bright red salamander with four splayed legs and a long curling tail leaping up right from one black coal to another, a bold orange crack in each coal. Muted sage green ground.

Show the finished sheet alone. Strong silhouettes, broad painterly strokes and the same level of restraint as the reference in every tile.
```

## lore6.png

```text
This is a continuation of old-spells.png, the first attached painting. Paint a fresh set of twenty original ability icons on that exact template. The same artist painted them the same day. Preserve the reference's hand, shape design, simplicity, values, canvas and absolutely exact five-by-four grid. The second attached sheet, approved.png, shows how the same artist varies the colours from one square to the next. Match these two sheets in style. All the pictures must be NEW. Replace every motif with the designs below.

One 5:4 landscape image. Exactly FIVE equal square icons horizontally times FOUR vertically. Full bleed, touching along straight aligned cuts at one fifth intervals across and one quarter intervals down. No border, frames, space between squares, captions, numbers, letters or signatures. The twenty designs are listed below in reading order. Make each a single HUGE iconic silhouette, comfortably inside its own edges, instantly clear when shrunk to 32 pixels. Leave a slim breathing space of painted ground around each complete subject so no tips are clipped.

Look closely at how the reference was painted. Follow the old gold bell and old green leaf for big areas of hand-laid colour, the old white feather for the few broad strokes needed to suggest plumage, the old hood and hourglass for deep shadow. Keep that beautiful slightly rough opaque brushwork. Wide streaks of lighter pigment skip across each broad plane. Leave the marks in. Simple, decisive two-dimensional shapes with very few facets. Deep almost-black shadow painted thickly behind the subject, offset to one side. A dark rich ground slashed diagonally with two great tapering strokes of lighter colour. Only as much modelling as the reference. No tiny detail, individual hairs, fine contours, smooth gradients, polished digital effects, cartoon line art, vector shapes, gleam, glitter, glow, bloom or 3D rendering. Paint fire and light as clear flat shapes of saturated colour.

Each icon is its own little colour composition. Vary the dominant hue from neighbour to neighbour, including up and down. Preserve the distinct ground specified for every square. On light grounds use a muted painted colour crossed by two darker broad tapering strokes, with that same deep near-black shadow behind the subject. No white backgrounds. Keep natural colours and a distinct silhouette for each subject.

ROW 1, left to right
1. Chain Reaction. A row of three chunky ivory wax candles lighting each other. Their wicks step up diagonally, linked by a sweep of leaping yellow flame. Deep plum ground.
2. Burn. One stout rectangular brown timber beam tilted up to the right, with THREE tall separate orange and gold flames eating into the wood. Show both ends of the beam. Blue grey ground.
3. Last Call. A large squat domed brass bar bell with a push button and dark wooden base. Just below it one tiny handled cup. Midnight blue ground.
4. Clean Dressing. A white cloth bandage roll unfurling diagonally with a fresh sprig of vivid green herb across it. Raspberry ground.
5. Patience. An hourglass lying on its SIDE, wooden end caps at left and right with pale sand inside. A big snail with a bold spiral russet shell crawls along the top horizontal rail. Moss green ground.

ROW 2, left to right
1. Long Cracks. A single round red terracotta pot with one long crooked black crack splitting the clay from rim to foot. Cobalt ground.
2. Widow. A black widow spider with a clear scarlet mark on her big rounded abdomen, hanging head down on one thread. Eight bold angular legs. Lime yellow ground.
3. Energy. A tight steel spring angled diagonally up right. Thick silver coils wound around a single bright yellow zigzag spark, the two tips of the spark clearly visible inside the square. Deep violet ground.
4. Loud Voice. A brass speaking horn aimed upwards. A slim mouthpiece in the lower left flaring to a big wide open trumpet bell in the upper right. Ultramarine ground.
5. House of Mirrors. THREE tall mirrors standing in a fan, the centre one upright, the two outer ones leaning out. Cool pale blue mirror faces with simple gold arched frames. Vermilion brown ground.

ROW 3, left to right
1. Triplets. THREE rich indigo blue bell flowers hanging from one arching green stalk, each with a wide flared mouth. Dull muted lemon ground.
2. Behind You. The menacing dark navy SHADOW of a dagger cast diagonally across an ice blue brick wall. Just the flat silhouette of a dagger, crossguard, grip and pommel on a few big staggered blocks of blue masonry. Ice blue ground.
3. Two Noons. TWO golden sun discs with chunky pointed rays, one directly ABOVE the other. A single silver lance joins them vertically, spearhead projecting above the top sun. Burgundy ground.
4. Keep Count. A complete wooden abacus tilted slightly clockwise, with thick rows of bright RED beads slid to either side. Simple brown frame, clearly visible counting rods. Light green ground.
5. Fine Weave. A long pointed silver loom shuttle flying up right, its central slot holding a bobbin. Exactly ONE ivory silk thread streams from the tail, curling in a single bold loop below the shuttle. Clear empty ground above. Dark cherry ground.

ROW 4, left to right
1. Tough Leather. A thick chestnut leather jerkin, a sleeveless armoured vest with broad shoulders, an open neck and a few large brass studs down either side. Sea blue ground.
2. Hard Lesson. A thick closed book set at a diagonal, a single large angular dent hammered into the steel front cover, dark leather spine and warm ivory page edges. Crimson ground.
3. Acorns. Exactly THREE plump golden brown acorns with dark brown caps hanging from a branching oak twig with a single lobed green leaf. Teal ground.
4. Rude Awakening. A full crowing rooster perched on a mossy grey stone. Beak wide open, head thrown back, red comb, orange neck and a sweep of deep blue-black tail. Lemon ground.
5. Louder. A hollow brown log horn sounding THREE thick golden sound arcs ))) on purple. Rough bark on a short hollow log rising diagonally from the lower left, dark hole in its cut end facing right. Leave the right half of the square for the THREE separated curved sound rings, small, medium and large. Purple ground.

Show the finished sheet alone. Strong silhouettes, broad painterly strokes and the same level of restraint as the reference in every tile.
```

## lore7.png

All icons except Light Sleeper, Radiant Plate, Death by Shadow and Shower of Stars.

```text
Repaint all twenty squares of the attached old-spells.png IN PLACE. Keep the exact grid locked and replace the contents of every square. The same painter is making a second set of spells. Match the actual paint marks, shape language, size and simplicity in that picture so closely that the two sets can be used interchangeably.

Landscape 5:4 PNG. Exactly 5 equal columns across, exactly 4 equal rows down. The canvas is 1400 by 1120, each square 280 by 280. Edge to edge. Straight cuts at x = 280, 560, 840, 1120 and y = 280, 560, 840. No margins, no gutters, no outlines around tiles, no text of any kind. Keep every motif wholly in its own square.

Study the brushwork of the old bell, lily, arrow and feather. Paint just as boldly and simply in opaque, broken, overlapping strokes. A little dry-brushed colour variation within big planes, broad streaky highlights laid in by hand. Slightly imperfect edges. A strong near-black offset shadow just behind each subject is important. One huge clear silhouette almost filling each tile. A couple of thick, fast, tapered brush swipes on dark painted colour behind it. Very graphic, strong diagonals, easy to see at 32 pixels. Keep the same few strokes, even when painting fur, fire, glass and faces. Don't clean up the painting into a smooth cartoon, vector, glossy render or detailed fantasy illustration. No fine lines, glints, sparks, halos or extra detail.

The new set has independent palettes per square. No colour coding by row. Pick out the natural colours on each subject against the specified dark ground. Keep neighbouring icons distinct.

Paint in this exact order, reading left to right with FIVE images on each line of the grid.

TOP ROW
• A round grey GRINDSTONE, a thick disc with a centre hole. A loose golden triangular arrowhead rests diagonally on its face, point up left, no shaft. On deep petrol.
• A broad silver DAGGER BLADE sweeping up right, a bold pattern of wavy blue steel ripples running down its length, a small bronze guard at the base. On dark cherry.
• A sleepy brown BEAR with its big head resting sideways on its forepaws. One watchful golden eye open, the other closed. Small round ears, big black nose, tan muzzle. On midnight teal.
• An iron SUN. A great round gunmetal ball fringed by short golden sun spikes with a single big oval iron chain link at the very top. On dull violet.
• A heavy open LEDGER angled across the square, brown leather binding and completely blank ivory pages divided by a wide red ribbon bookmark hanging out below. On dark grey green.

SECOND ROW
• Two liquid streams, one vivid aqua, one coral red, pouring from opposite sides and swirling together in ONE clear stemmed GLASS. Big simple curling bands on warm grey.
• A dark boulder wrapped in THREE GOLD CHAINS of large interlocking links. Two diagonal chains make an X and a third chain crosses horizontally from left to right. Six ends in all. On plum.
• THREE deep triangular NOTCHES cut into the side of the curved wooden grip of a longbow. Tight diagonal close-up of honey wood with a dark leather wrap at each end. On dull orange.
• A golden DORMOUSE sleeping curled up snugly inside a ridged brown walnut half-shell, little pink ear, closed eye, tail curling around its nose. On deep dark blue.
• TWO green leafy STEMS bound tightly together with a big yellow gold ribbon tied in a bow. Two loops and curling tails. On mulberry.

THIRD ROW
• A broken round cream ceramic PLATE with a cobalt rim, split into two perfectly equal halves with a narrow diagonal gap separating them. On tomato red.
• A white-hot HORSESHOE gripped in thick black iron tongs, the U tipped up right, a hot orange edge and a few square nail holes. On dark blue.
• One flat rectangular dark charcoal STONE SLAB on a slant, a single brilliant jagged violet fissure down the centre. This square has a LIGHT muted pale moss-green painted ground slashed with two darker green strokes. Near-black shadow under the slab.
• One sleepy half-closed EYE. A heavy drooping copper lid covering the top half of a teal iris, dark pupil and ivory white. Very large, on violet.
• A big blue coat POCKET with a square ochre patch stitched on the front, stuffed with spools of bright red, green and cream thread on wooden bobbins. On mustard.

BOTTOM ROW
• A shining silver knight's BREASTPLATE with a high collar and tapered waist, throwing off a few sharp short golden rays from its shoulders. On slate.
• A black spectral HAND gripping a real silver KNIFE, the short blade pointing down from the fist to lower left. Wrist fades into dark shadow. On blood red.
• THREE small burning ROCKS falling in a row side by side to lower left, like a meteor shower. Three dark stones with three sweeping tails of yellow-orange fire. On petrol blue.
• Archer drawing a BOWSTRING right up against the cheek with a leather GLOVED HAND. Close-up from the side, just the glove pulling the string, nocked arrow pointing left and edge of the face at right. On dusty rose.
• A family of FIVE MUSHROOMS in a row stepping down in height from tall on the left to tiny on the right. Five distinct russet red caps on five cream stalks. On violet.

All 20 should look like they were painted with exactly the same brush as the reference. Only the artwork.
```

## lore7.png, second render

```text
This is a continuation of old-spells.png, the attached painting. Paint a fresh set of twenty original ability icons on that exact template. The same artist painted them the same day. Preserve the reference's hand, shape design, simplicity, values, canvas and absolutely exact five-by-four grid. Change the motifs and give EACH square its own colour scheme.

One 5:4 landscape image. Exactly FIVE equal square icons horizontally times FOUR vertically. Full bleed, touching along straight aligned cuts at one fifth intervals across and one quarter intervals down. No border, frames, space between squares, captions, numbers, letters or signatures. The twenty designs are listed below in reading order. Make each a single HUGE iconic silhouette, comfortably inside its own edges, instantly clear when shrunk to 32 pixels.

Look closely at how the reference was painted. Follow the old gold bell and old green leaf for big areas of hand-laid colour, the old white feather for the few broad strokes needed to suggest plumage, the old hood and hourglass for deep shadow. Keep that beautiful slightly rough opaque brushwork. Wide streaks of lighter pigment skip across each broad plane. Leave the marks in. Simple, decisive two-dimensional shapes with very few facets. Deep almost-black shadow painted thickly behind the subject, offset to one side. A dark rich ground slashed diagonally with two great tapering strokes of lighter colour. Only as much modelling as the reference. No tiny detail, individual hairs, fine contours, smooth gradients, polished digital effects, cartoon line art, vector shapes, gleam, glitter, bloom or 3D rendering. Paint fire and light as clear flat shapes of saturated colour.

Each icon is its own little colour composition. Vary the dominant hue from neighbour to neighbour, including up and down. Preserve the distinct ground specified for every square. No single-colour rows or columns.

ROW 1, left to right
1. Whetstone. A thick round grey grindstone seen at a slant, a small hole through its centre. A single bronze arrowhead lies flat diagonally across its face for sharpening. Deep petrol ground.
2. Fine Steel. A long broad silver dagger blade pointing up right from a little brass crossguard. Three bold wavy blue-grey ripples run the length of the steel. Dark cherry red ground.
3. Light Sleeper. A resting brown bear's head laid low on its two big front paws. Round ears, cream muzzle, black nose. One amber eye open, the other shut. Midnight teal ground.
4. Heavy Sun. A sun forged from a heavy dark iron ball, a ring of short pointed golden sun rays around it and one thick oval iron chain link standing up on top. Dull violet ground.
5. Red Ledger. A thick open leather account book tipped diagonally, two completely blank cream pages with a broad crimson bookmark ribbon hanging down the centre fold. Dark grey green ground.

ROW 2, left to right
1. Mixed Drinks. One wide stemmed drinking glass. A turquoise stream from upper left and an orange stream from upper right curl together into one big two-colour swirl inside the glass. Painted warm grey ground.
2. Chains of Light. A lump of dark stone bound tight under THREE great crossing golden chains. Large open oval links like the old chain painting. Deep plum ground.
3. Notches. Close-up of the curved honey wood grip of an archer's bow sweeping up right, dark leather bands at either end. THREE deep sharp V-shaped notches carved side by side into one edge of the wood. Dull orange ground.
4. Sound Asleep. A tiny golden brown dormouse curled up fast asleep in a single half walnut shell. Tucked nose, shut eye, round pink ear, tail wrapped around it. Dark blue ground.
5. Close Ties. Two fresh green leafy stems side by side on a diagonal, tied firmly together in the middle by a single bright golden ribbon bow with two flowing ends. Deep mulberry ground.

ROW 3, left to right
1. Clean Break. One round ivory dinner plate seen face on, snapped into two EXACT equal semicircles. Separate them slightly along a clean diagonal break. A simple blue band around the rim. Tomato red ground.
2. White Heat. A big U-shaped horseshoe white hot with a yellow-orange edge, grasped by black smith's tongs coming from lower left. Open ends point upper right. Dark blue ground.
3. Fracture. A chunky rectangular charcoal stone slab tilted diagonally, split by ONE bold jagged bright violet crack from top to bottom. Muted pale moss green ground with two darker green brush strokes and a black shadow.
4. Heavy Eyelids. A single huge drowsy eye nearly filling the square, heavy warm brown upper eyelid drooping halfway over the blue-green iris and black pupil. Rich violet ground.
5. Wide Pockets. A big deep blue coat pocket with a large sewn-on tan patch. Three fat wooden spools wound with red, green and cream thread poke out of its open top. Dark mustard ground.

ROW 4, left to right
1. Radiant Plate. A knight's silver steel breastplate, neck opening, broad shoulders and tapered waist, throwing off a few short sharp golden rays on either side. Deep slate ground.
2. Death by Shadow. A pitch-black shadow hand with smoky wrist clutching the hilt of a very real bright steel knife in a downward stabbing grip, blade pointing down left. Blood red ground.
3. Shower of Stars. A row of THREE separate small black burning rocks falling side by side towards bottom left. Three long parallel tails of yellow and orange fire streak up right. Petrol blue ground.
4. Smooth Draw. Tight profile close-up of an archer's cheek and jaw on the right, a brown leather gloved hand pulling a taut V-shaped bowstring right back to the cheek. A wooden arrow nocked between the fingers points left. Dusty rose ground.
5. Family. A closely grouped family of exactly FIVE little mushrooms, chestnut red caps and cream stalks. Five separate caps descending like steps from the tallest mushroom on the left down to the tiniest on the right. Deep violet ground.

Show the finished sheet alone. Strong silhouettes, broad painterly strokes and the same level of restraint as the reference in every tile.
```

## lore8.png

All icons except Second Bloom and Wide Swarm.

```text
Repaint all twenty squares of the attached old-spells.png IN PLACE. Keep the exact grid locked and replace the contents of every square. The same painter is making a new set of spells. Match the actual paint marks, shape language, size and simplicity in that picture so closely that the two sets can be used interchangeably.

Landscape 5:4 PNG. Exactly 5 equal columns across, exactly 4 equal rows down. The canvas is 1400 by 1120, each square 280 by 280. Edge to edge. Straight cuts at x = 280, 560, 840, 1120 and y = 280, 560, 840. No margins, no gutters, no outlines around tiles, no text of any kind. Keep every motif wholly in its own square.

Study the brushwork of the old bell, lily, arrow and feather. Paint just as boldly and simply in opaque, broken, overlapping strokes. A little dry-brushed colour variation within big planes, broad streaky highlights laid in by hand. Slightly imperfect edges. A strong near-black offset shadow just behind each subject is important. One huge clear silhouette almost filling each tile. A couple of thick, fast, tapered brush swipes on dark painted colour behind it. Very graphic, strong diagonals, easy to see at 32 pixels. Keep the same few strokes, even when painting fur, fire, glass and faces. Don't clean up the painting into a smooth cartoon, vector, glossy render or detailed fantasy illustration. No fine lines, outlines, glints, sparks, halos or extra detail.

The new set has independent palettes per square. No colour coding by row. Pick out the natural colours on each subject against the specified ground. For lighter grounds use muted coloured paint with two darker streaks and a deep black-brown shadow, never white. Keep all twenty designs distinct in outline and colour. Favour bold off-centre diagonals and lively hand-painted shapes.

Paint in this exact order, reading left to right with FIVE images on each line of the grid.

TOP ROW
• A great slanting grey STONE with a thick beard of yellow-green MOSS growing over the top and trailing down in great hanging locks. Warm sand ground.
• A wide squat bowl cut from rough slate stone with ONE tall straight upright golden FLAME tapering to a single high point. Simple, still and unbent. Deep garnet ground.
• A tilted blue glass BOTTLE with no bottom. Its narrow neck is up right and water gushes endlessly out of the entire open circular base at lower left. Brilliant blue torrent on leaf green ground.
• TWO scarlet red FLOWERS with jagged sawtooth petal edges and dark centres on one forked green stem, leaning diagonally up right. Muted butter yellow ground.
• Heavy iron BEAR TRAP open wide at an angle. A large bold black bear paw print stamped on a pale steel disc between the two toothed jaws. Dark moss ground.

SECOND ROW
• A short bright SPEAR flying up right, broad silver point and golden wood shaft spanning most of the square. A throwing hand just releasing the shaft, forearm in silvery chain mail sweeping up from lower left. Grass green ground.
• A torch bearer's clenched iron GAUNTLET raised at a slant, completely on fire from wrist to knuckles. Great red-orange and yellow flames licking around the steel fist. Deep ocean blue ground.
• A small golden OIL LAMP with a curved handle and pointed spout. A miniature yellow SUN with a round disc and short pointed rays burns directly on the wick as its flame. Dark aubergine ground.
• A pair of warm soft oatmeal-coloured FELT SLIPPERS at an angle, one slightly ahead of the other, closed round toes, thick wool cuffs and dark openings. Night green ground.
• A swarm of seven small ARROWS spreading out in a very wide fan, feathered tails clustered at lower left, the seven bright silver points diverge in a sweeping arc across the sky. Storm grey ground.

THIRD ROW
• A brown leather BOOT stepping out of one of TWO separated luminous ice-blue slits on deep navy. Two long parallel sharp streaks of blue-white, with the boot heel lifting clear of the lower one.
• A hornet's curved black STINGER sunk deep in a piece of folded brown LEATHER with a few big cream stitches at one edge. The yellow and black striped end of the hornet's abdomen above the barb. Muted mint ground.
• A green VIPER striking straight at us, mouth wide open, two very long curved ivory FANGS and a single great acidic green drop dangling from one fang. Rich crimson ground.
• Two bare hands, one on the left and one on the right, ripping a big sheet of NIGHT BLUE CLOTH in two. Fists grip the folds of fabric either side of a great jagged tear. Warm cream ground.
• A long dark iron glassblower's blowpipe angled downwards into a large round bubble of red hot molten GLASS at its tip. Flat strokes of crimson, scarlet and hot orange. Dark green ground.

BOTTOM ROW
• Slow match. A thick straw-coloured twisted CORD wound in a round flat coil. One free end burning slowly with a cherry RED ember tip curling up and a single stroke of smoke. Olive ground.
• A short chestnut leather LEASH coiled in two overlapping loops. Large heavy rectangular brass buckle in front and a short loose end with a brass hook clasp. Muted sky blue ground.
• A single purple CROCUS pushing up at an angle through a broken crust of white snow. Cup-shaped violet petals and two green blades. Grey lilac ground.
• A feathered ARROW driving diagonally down between two splitting halves of a stout brown LOG. Fresh pale splintered wood faces exposed either side of the arrowhead. Turquoise ground.
• A great dark brown mother BEAR standing guard, facing us, head lowered. A little light brown bear CUB peering out from between her massive front legs. Two unmistakable bear faces with broad muzzles and round ears, fur in broad strokes. Honey yellow ground.

All 20 should look like they were painted with exactly the same brush as the reference. Only the artwork.
```

## lore8.png, second render

```text
This is a continuation of old-spells.png, the first attached painting. Paint twenty fresh original ability icons on that EXACT template. The same artist painted them the same day. The second image, approved.png, shows how the same painter varied the colours for our game. Take the grid, simplicity and bold brushwork from the first and the independent colour schemes and strong shadows from the second. Replace all the pictures, repeat none of them.

One landscape PNG, 5:4. Exactly FIVE equal squares across by FOUR equal squares down. Lock all the cuts in place on the original sheet, exactly at fifths across and quarters down. Straight edge-to-edge cuts with no gutters, margins, frames or gaps. No text, numbers, labels, letters, marks or signatures. One huge legible emblem per square. Keep a sliver of painted ground around the important silhouette, especially sharp tips, ears, petals and arrowheads. Nothing from one square goes into the next. Readable at 32 pixels.

Look closely at how the old bell, hood, green leaf and white feather were painted. Use the same big planes of hand-laid opaque colour, with a few wide streaks of lighter pigment skipping across them. Leave the marks in. Simple, decisive, slightly rough two-dimensional shapes. Strong diagonals. A deep almost-black shadow painted thickly behind each subject, offset to one side. A dark rich ground slashed diagonally with two great tapering strokes of lighter colour. On pale grounds use muted coloured paint with two darker strokes and the same deep shadow. Never white backgrounds. No more modelling or detail than the old bell. No fine lines, intricate textures, glints, glossy highlights, glow, sparks, smooth gradients, cartoon outlines, vector art or 3D rendering. Paint fire and light as clear flat shapes of saturated colour.

Each icon is its own little colour composition. Use all the different grounds below and each subject's own natural colours. Vary silhouette and dominant colour from square to square.

ROW 1, left to right
1. Heavy Moss. A great grey boulder at a slant, a thick mass of rich green moss hanging down its face like a long shaggy beard in a few broad locks. Sand ground.
2. Eternal Flame. A low wide rough-hewn grey stone bowl cradling one tall, absolutely straight, unbent flame. Single upright point of orange gold with a pale yellow heart. Deep garnet ground.
3. Bottomless. A turquoise blue glass bottle tipped over, neck high on the right, bottom entirely missing. A strong endless blue and white stream pouring down out of the wide open base on the left. Leaf green ground.
4. Second Bloom. Two bold red flowers with dark centres and deeply toothed scarlet petals growing on ONE curving green stem, one high, one low. Butter yellow ground.
5. Bear Trap. Open heavy iron trap at a tilt, broad steel triangular teeth above and below. A large dark bear paw PRINT with pad and toes on the round iron plate between its jaws. Moss ground.

ROW 2, left to right
1. Quick Throw. A short bright spear flying diagonally up right just above the outstretched hand that threw it. Broad silver spearhead, golden wood shaft. The arm is in steel chain mail suggested with a few big strokes. Grass green ground.
2. Ablaze. A torch bearer's clenched steel gauntlet raised diagonally, engulfed from cuff to knuckles in broad sweeping flames of orange and gold. Read the armoured fist clearly within the fire. Deep ocean blue ground.
3. Everlight. A small antique golden oil lamp in profile with a loop handle and long pointed spout. A miniature yellow sun with short triangular rays sits right on the wick as its flame. Aubergine ground.
4. Soft Soles. A pair of soft pale grey felt slippers side by side at a diagonal, one overlapping the other slightly. Cream cuffs, rounded toes, deep dark openings. Night green ground.
5. Wide Swarm. Many small arrows flying apart like a wide open fan. Seven bright silver arrowheads at seven different angles along a great arc, golden shafts converging to a cluster of red flights below. Storm grey ground.

ROW 3, left to right
1. Double Step. Two separate brilliant cyan-white diagonal slits, one above the other, in deep navy. A chestnut leather boot stepping out of the lower slit, its chunky heel just lifting clear, sole towards us.
2. Sting. A hornet's curved black stinger embedded in a piece of folded brown leather with three big tan stitches at one edge. Yellow and black striped end of the hornet's tail above. Mint ground.
3. Fresh Venom. A green viper's head striking with jaws wide open, two very long ivory fangs, one large poisonous green drop hanging from one fang. Dark mouth behind the fangs. Crimson ground.
4. Quick Tear. Two bare hands clenched in the folds of a sheet of night blue cloth, pulling in opposite directions and ripping it apart down the middle. One bold jagged tear. Muted cream ground.
5. Good Glass. A long iron glassblower's blowpipe angled downwards, one great round bubble of molten red glass on its tip. Broad strokes of hot orange within the red, like a coal. Dark green ground.

ROW 4, left to right
1. Slow Match. A thick flax cord in a flat spiral coil, its short loose end smouldering with a vivid ember-red tip and a single wisp of grey smoke. Dark olive ground.
2. Short Leash. A short, wide chestnut leather leash coiled into two overlapping loops. Large heavy rectangular brass buckle in front, a brass hook on the short dangling end. Sky blue ground.
3. Early Spring. A purple crocus pushing up through broken white snow at an angle. Violet cup of petals, saffron centre and two spear-shaped green leaves. Grey lilac ground.
4. Kindling Split. One feathered arrow driven diagonally down into a stout log and splitting it in two. Two brown halves bursting apart around the steel arrowhead, fresh pale split wood and a couple of broad splinters. Turquoise ground.
5. Mother Bear. Front view of a big dark brown bear standing with a much smaller cinnamon cub between her two massive front legs. The mother lowers her head over the cub. Two strong bear faces with round ears and pale muzzles. Honey yellow ground.

Show the finished sheet alone. Strong silhouettes, broad painterly strokes and the same level of restraint as the reference in every tile.
```

## lore9.png

All icons except Three Coats.

```text
This is a continuation of old-spells.png, the attached painting. Paint a fresh set of twenty original ability icons on that exact template. The same artist painted them the same day. Preserve the reference's hand, shape design, simplicity, values, canvas and absolutely exact five-by-four grid. Change the motifs and give EACH square its own colour scheme.

One 5:4 landscape image. Exactly FIVE equal square icons horizontally times FOUR vertically. Full bleed, touching along straight aligned cuts at one fifth intervals across and one quarter intervals down. No border, frames, space between squares, captions, numbers, letters or signatures. The twenty designs are listed below in reading order. Make each a single HUGE iconic silhouette, comfortably inside its own edges, instantly clear when shrunk to 32 pixels.

Look closely at how the reference was painted. Follow the old gold bell and old green leaf for big areas of hand-laid colour, the old white feather for the few broad strokes needed to suggest plumage, the old hood and hourglass for deep shadow. Keep that beautiful slightly rough opaque brushwork. Wide streaks of lighter pigment skip across each broad plane. Leave the marks in. Simple, decisive two-dimensional shapes with very few facets. Deep almost-black shadow painted thickly behind the subject, offset to one side. A dark rich ground slashed diagonally with two great tapering strokes of lighter colour. Only as much modelling as the reference. No tiny detail, individual hairs, fine contours, smooth gradients, polished digital effects, cartoon line art, vector shapes, gleam, glitter, bloom or 3D rendering. Paint fire and light as clear flat shapes of saturated colour.

Each icon is its own little colour composition. Vary the dominant hue from neighbour to neighbour, including up and down. Preserve the distinct ground specified for every square. No single-colour rows or columns.

The second attached picture, approved.png, shows how the artist continued the first sheet with individual palettes. Use it for brushwork, scale, shadow and colour only. All the pictures below are new. Where a pale ground is called for, paint a muted mid colour slashed with two darker strokes. Never use white for the ground. Keep the paint matte even on metal, oil, glass and syrup. Use broad blocks of local colour instead of spots of reflected light.

ROW 1, left to right
1. Splinter Group. Exactly FIVE separate jagged splinters of pale turquoise glass with their pointed ends radiating out like a five-pointed star, dark gaps between them. Moss green ground.
2. Company on the Road. Two sturdy brown walking staffs with bent crook handles crossing in front of one round-topped grey milestone. Leave the milestone blank. Autumn orange ground.
3. Strong Tonic. One big silver spoon tilting diagonally, its oval bowl overflowing with a heavy tongue of thick scarlet syrup dripping down. Cool muted ice blue ground.
4. Guilty. A clenched steel gauntlet with a broad bronze cuff, extending one long accusing index finger towards the top right. Deep red ground.
5. Unmoved. A huge angular slate boulder wrapped in a thick ochre rope which has snapped across the front. The frayed ends recoil apart. Steel blue ground.

ROW 2, left to right
1. Bud. One big closed green lily bud curving up right on its stem, with broad folds of lime and deep leaf green, tapering to a tight tip. Dusk pink ground.
2. Bird Trap. An upside-down tawny wicker basket tilted up and propped open with a stick over a little heap of yellow grain. A few very broad woven strips. Rich blue ground.
3. Three Coats. Three shaggy pelts hanging down overlapping one another, one deep brown, one russet, one pale cream. Each fur ends in a few broad points like the barbs of the old feather. Dark brick red ground.
4. Flashpoint. A bold black teardrop of oil just catching fire at the tip. One lick of yellow and vermilion flame bends to the right above the black drop. Dark cyan ground.
5. Old Growth. A very thick tree trunk cut across. Looking down on the great warm tan oval of end grain with a few wide growth rings and a rim of dark brown bark. Amber ground.

ROW 3, left to right
1. Swollen. A big raised thumb above a closed hand. The thumb is wrapped in a fat cream bandage, only the round sore red tip pokes out. Sky blue ground.
2. Heavy Bones. A pair of hefty ivory thigh bones with knobbly ends crossed like an X, lashed together at the middle with broad strips of brown tree bark. Clay red ground.
3. Bee Friendly. A single plump black and gold striped bee diving headfirst into a large yellow flower, its round striped back and two pale wings visible above the petals. Lavender ground.
4. Doubled Over. One thick rectangular sheet of aquamarine glass folded back over itself like a letter. Side view of a half-open letter fold, three overlapping broad blue-green planes joined in a compact sideways Z with a pale icy rim. Rose brown ground.
5. Clean Cut. A slender silver kitchen knife with a dark wood handle cutting diagonally down between two halves of one bright green pear. Pale cut faces, two brown seeds and a crooked stalk. Deep pink ground.

ROW 4, left to right
1. Straight Line. A single straight arrow with red fletching and a steel point lying along a taut dark string stretched diagonally between two short upright wooden pegs. See the string extending beyond the arrow to each peg. Muted sand ground.
2. Stubble. A cut wheat field with diagonal rows of blunt golden straw stubble. Two vivid green shoots rising above it in the foreground. Dusk blue ground.
3. Deep Breath. A big squat olive-green toad, seen head on, holding its breath with two enormously puffed pale cheeks. Broad head, golden eyes, closed wide mouth and splayed forefeet. Yellow ochre ground.
4. House Special. A heavy golden flask with a short neck and stopper nestled on a sumptuous crimson velvet cushion with gold tassels. Royal purple ground.
5. Lucky Cut. A single emerald-green FOUR-LEAF clover cut through the centre by a broad diagonal steel blade. Exactly four distinct heart-shaped leaves, one at the top, one to the left, one to the right, one at the bottom. Two leaves on each side of the cut. Deep orange ground.

Show the finished sheet alone. Strong silhouettes, broad painterly strokes and the same level of restraint as the reference in every tile.
```

## lore9.png, second render

```text
Repaint all twenty squares of the attached old-spells.png IN PLACE. Keep the exact grid locked and replace the contents of every square. The same painter is making a second set of spells. Match the actual paint marks, shape language, size and simplicity in that picture so closely that the two sets can be used interchangeably.

Landscape 5:4 PNG. Exactly 5 equal columns across, exactly 4 equal rows down. The canvas is 1400 by 1120, each square 280 by 280. Edge to edge. Straight cuts at x = 280, 560, 840, 1120 and y = 280, 560, 840. No margins, no gutters, no outlines around tiles, no text of any kind. Keep every motif wholly in its own square.

Study the brushwork of the old bell, lily, arrow and feather. Paint just as boldly and simply in opaque, broken, overlapping strokes. A little dry-brushed colour variation within big planes, broad streaky highlights laid in by hand. Slightly imperfect edges. A strong near-black offset shadow just behind each subject is important. One huge clear silhouette almost filling each tile. A couple of thick, fast, tapered brush swipes on dark painted colour behind it. Very graphic, strong diagonals, easy to see at 32 pixels. Keep the same few strokes, even when painting fur, fire, glass and faces. Don't clean up the painting into a smooth cartoon, vector, glossy render or detailed fantasy illustration. No fine lines, glints, sparks, halos or extra detail.

The new set has independent palettes per square. No colour coding by row. Pick out the natural colours on each subject against the specified dark ground. Keep neighbouring icons distinct.

Even the glass, liquids and metal are painted with a few strokes of matte pigment. Use muted colour with two darker strokes for the pale grounds. No white backgrounds. All twenty silhouettes must be distinct.

Paint in this exact order, reading left to right with FIVE images on each line of the grid.

TOP ROW
• Exactly FIVE sharp broken GLASS SPLINTERS of different lengths arranged as a five point star. Five separate icy turquoise shards with a narrow gap between them on dark moss green.
• Two long knobbly brown WALKING STAFFS with curved grips crossed over a large blank grey MILESTONE with a rounded top. Rich autumn orange ground.
• A diagonal silver SPOON with a large oval bowl at upper left, nearly lost under thick blood-red fruit syrup spilling over it in a great heavy drip. Handle pointing down right. Muted pale ice blue with darker blue strokes.
• A heavy steel GAUNTLET pointing the index finger accusingly to the right, the other fingers clenched tight. A broad brass cuff at bottom left. Deep red ground.
• A huge charcoal grey BOULDER with a thick ochre rope around it that has just snapped. The two ragged ends of rope fly apart across the dark face of the stone on steel blue.

SECOND ROW
• One plump CLOSED GREEN LILY BUD on an arcing stem, leaning diagonally, its tightly wrapped green petals coming to a pointed tip. Dusky pink ground.
• A simple bird trap. An upside down WICKER BASKET propped up at a tilt on a forked stick, a little pile of yellow grain beneath. A few thick bands suggest the weave. Rich blue ground.
• THREE SHAGGY FUR PELTS draped over each other in descending layers. Ivory fur over red fox fur over dark umber fur, each with a bold jagged hem of big torn shapes. Dark brick ground.
• A single pear-shaped BLACK DROP OF OIL just catching fire. Its pointed top curls into a short fork of vermilion and gold flame. A broad dark blue plane on the black oil. Dark cyan ground.
• An enormous thick old TREE TRUNK cut across to reveal three broad concentric growth rings. The tilted oval of the cut end surrounded by rough brown bark, seen from above on rich amber.

THIRD ROW
• A THUMB in a very thick ivory bandage with its swollen red tip poking out. The bandaged thumb looms large above curled tan fingers. Sky blue ground.
• Two massive ivory THIGH BONES crossed and lashed together at the middle with a wide twist of rough brown tree bark. Clay red ground.
• A fat striped bumbleBEE head down deep inside a bright YELLOW FLOWER. Rounded black and yellow body and a pair of white wings sticking out over the petals. Muted lavender ground.
• A single rectangular sheet of sea-green GLASS folded like a letter in three, an angular zigzag in perspective with thick pale turquoise edges on rose brown. Make the three simple folds very clear.
• A slim kitchen KNIFE with a dark wooden handle at upper right slicing a yellow-green PEAR in half diagonally. The two pear halves part to reveal cream flesh and black pips. Deep pink ground.

BOTTOM ROW
• A straight ARROW with red feathers and a steel point lying along a taut dark cord stretched between TWO upright wooden pegs, lower left to upper right. Show both pegs and the tight string at both ends of the arrow. Painted sand ground with darker ochre strokes.
• A CUT WHEAT FIELD of short blunt golden stubble in strong diagonal furrows. Two big fresh GREEN SHOOTS rising from the foreground. Dusk blue ground.
• A broad olive TOAD, front view, with two huge round puffed-out cheeks, a thin closed mouth and heavy raised amber eyes. Simple planes of green and pale yellow. Yellow ochre ground.
• A squat pure GOLD FLASK with a stopper, resting on a plump wine-red velvet CUSHION with gold corner tassels. Royal purple ground.
• A dark emerald green FOUR LEAF CLOVER on a curved stem, four heart-shaped leaves cut in two pairs by a sweeping broad steel blade from upper left to lower right. A clear slash of space between the severed halves. Deep orange ground.

All 20 should look like they were painted with exactly the same brush as the reference. Only the artwork.
```

## lore10.png

All icons except The Stars Come Down.

```text
Repaint all twenty squares of the attached old-spells.png IN PLACE. Keep the exact grid locked and replace the contents of every square. The same painter is making another set of spells. Match the actual paint marks, shape language, size and simplicity in that picture so closely that the two sets can be used interchangeably.

Landscape 5:4 PNG. Exactly 5 equal columns across, exactly 4 equal rows down. The canvas is 1400 by 1120, each square 280 by 280. Edge to edge. Straight cuts at x = 280, 560, 840, 1120 and y = 280, 560, 840. No margins, no gutters, no outlines around tiles, no text of any kind. Keep every motif wholly in its own square.

Study the brushwork of the old bell, lily, arrow and feather. Paint just as boldly and simply in opaque, broken, overlapping strokes. A little dry-brushed colour variation within big planes, broad streaky highlights laid in by hand. Slightly imperfect edges. A strong near-black offset shadow just behind each subject is important. One huge clear silhouette almost filling each tile. A couple of thick, fast, tapered brush swipes on dark painted colour behind it. Very graphic, strong diagonals, easy to see at 32 pixels. Keep the same few strokes, even when painting fur, glass and faces. Don't clean up the painting into a smooth cartoon, vector, glossy render or detailed fantasy illustration. No fine lines, glints, halos or extra detail. Show luminous things in solid daubs of yellow and cream without glow effects.

The new set has independent palettes per square. No colour coding by row. Pick out the natural colours on each subject against the specified ground. Even the light grounds are rich muted paint with two darker strokes and the same deep shadow. Keep neighbouring icons distinct.

Paint in this exact order, reading left to right with FIVE images on each line of the grid.

TOP ROW
• An old wooden CHAIR in three quarter view almost swallowed by a mass of green ivy. Big bright ivy leaves cascading over the high back and the seat, vines twisting down the legs, on terracotta.
• A fully open PINK LILY facing out and up, broad petals curling back in shades of rose and shell pink around a brilliant golden centre with yellow stamens on dark green.
• A golden five-point FALLING STAR landing right in the upturned pads of a furry brown animal PAW. The cupped paw scoops up from lower left, the star streaks down into it with a long tapering gold trail from upper right. Deep indigo ground.
• One very wide STEEL BROADHEAD arrow tip, two long sharp backward-pointing barbs spread far apart. Silver blade angled up right, just the head and its short hollow socket, on dark red.
• A feverish human FACE turned to the side, deep red with fever, eyes closed, drenched folded pale blue cloth laid across the brow and big drops of sweat on the temple and cheek on dark teal.

SECOND ROW
• Two long antique brass KEYS with large round bows and square teeth hanging at different angles from a single iron ring on dark violet.
• A pair of tall dark tan leather RAIN BOOTS with turned cuffs and big rubbery toes, standing in one blue puddle on terracotta.
• Silver SCISSORS stabbed at a slight angle point first into the wooden tabletop below. Two round finger holes at the top, pivot in the middle, sharp blades pointing down into the wood. Leaf green ground.
• A single very long scarlet RIBBON with a burgundy reverse, sweeping across the square in two great open loops and a flying forked tail on charcoal.
• A red BRICK WALL punched through with a huge round dark hole and a few large chunks knocked loose, on dusty lilac.

THIRD ROW
• A big upturned human THUMB with a vibrant green leaf growing straight from its thumbnail. Show the nail and the leaf clearly. Warm brown ground.
• A judge's tall ivory white POWDERED WIG, with rows of great rolled side curls framing a hollow of dark shadow above a wide crescent-shaped golden collar on forest green.
• A white MOUNTAIN GOAT standing sure-footed on the very tip of a narrow dark crag. Whole goat in profile with long swept-back horns and four dark hooves. Muted ice blue ground.
• SEVEN POTION BOTTLES. A thick brown leather belt across the upper half with three small blue corked bottles side by side on the left and three more on the right. All SIX corks visible in a row. A SEVENTH bigger turquoise bottle down in front, below the others. Plum ground.
• A tilted golden CUP brimming with white-yellow liquid light, spilling over the lip and hanging in great thick luminous drops down one side. No flames. Navy ground.

BOTTOM ROW
• A NECKLACE of exactly THREE big curved ivory bear fangs, suspended points down on a loop of brown leather cord on blue green.
• THREE human FINGERTIPS reaching diagonally up right. One separate golden star-shaped spark just off the end of each fingertip. Three tips and three sparks on aubergine.
• A trained HAWK perched on a leather falconer's glove. The whole hooked-beaked bird in profile with a chestnut folded wing, tawny back, cream chest and yellow feet gripping the gauntlet on vermilion.
• A big steel HANDSAW halfway through a thick brown branch. Crisscross the two diagonals, the long row of jagged silver teeth sunk deep in a fresh notch in the branch. Two flying chips on navy.
• A wooden RACK crowded with many crossed spears leaning together. A splay of tall silver points with overlapping dark shafts behind the horizontal rack bar on ochre.

All 20 should look like they were painted with exactly the same brush as the reference. Only the artwork.
```

## lore10.png, second render

```text
Repaint all twenty squares of the attached old-spells.png IN PLACE. Keep the exact grid locked and replace the contents of every square. The same painter is making another set of spells. Match the actual paint marks, shape language, size and simplicity in that picture so closely that the two sets can be used interchangeably.

Landscape 5:4 PNG. Exactly 5 equal columns across, exactly 4 equal rows down. The canvas is 1400 by 1120, each square 280 by 280. Edge to edge. Straight cuts at x = 280, 560, 840, 1120 and y = 280, 560, 840. No margins, no gutters, no outlines around tiles, no text of any kind. Keep every motif wholly in its own square.

Study the brushwork of the old bell, lily, arrow and feather. Paint just as boldly and simply in opaque, broken, overlapping strokes. A little dry-brushed colour variation within big planes, broad streaky highlights laid in by hand. Slightly imperfect edges. A strong near-black offset shadow just behind each subject is important. One huge clear silhouette almost filling each tile. A couple of thick, fast, tapered brush swipes on dark painted colour behind it. Very graphic, strong diagonals, easy to see at 32 pixels. Keep the same few strokes, even when painting fur, glass and faces. Don't clean up the painting into a smooth cartoon, vector, glossy render or detailed fantasy illustration. No fine lines, glints, halos or extra detail. Show luminous things in solid daubs of yellow and cream without glow effects.

The new set has independent palettes per square. No colour coding by row. Pick out the natural colours on each subject against the specified ground. Even the light grounds are rich muted paint with two darker strokes and the same deep shadow. Keep neighbouring icons distinct.

Paint in this exact order, reading left to right with FIVE images on each line of the grid.

TOP ROW
• An old high-backed wooden CHAIR completely overgrown with trailing green ivy. Thick vines wind round the legs and big ivy leaves cover the back and seat. Three quarter view on terracotta.
• A fully open PINK LILY seen from above, six broad pink petals curling out from a brilliant golden centre with yellow stamens on dark green.
• A brown animal PAW reaching up from below, soft pads upwards to catch a bright gold five-pointed FALLING STAR with a broad streaming tail coming down from upper left. Deep indigo ground.
• One very wide STEEL BROADHEAD arrow tip, two long sharp backward-pointing barbs spread far apart. Silver blade angled up right, short socket only, on dark red.
• A feverish human FACE turned to the side, deep red with fever, eyes closed, drenched folded white cloth laid across the brow and big pale blue drops of sweat on the temple and cheek on dark teal.

SECOND ROW
• Two long antique brass KEYS with large round bows and square teeth hanging together from a single iron ring on dark violet.
• A pair of tall dark tan leather RAIN BOOTS with turned cuffs and big rubbery toes, standing in one blue puddle on terracotta.
• Silver SCISSORS stabbed point first into the wooden tabletop below. Two round finger holes at the top, pivot in the middle, sharp blades pointing down into the wood. Leaf green ground.
• A single very long scarlet RIBBON with a burgundy reverse, sweeping across the square in two great open loops and a flying tail on charcoal.
• A red BRICK WALL punched through with a huge round dark hole and a few large chunks knocked loose, on dusty lilac.

THIRD ROW
• A big upturned human THUMB with a vibrant green leaf growing straight from its thumbnail. Show the nail and the leaf clearly. Warm brown ground.
• A judge's tall ivory white POWDERED WIG, with rows of great rolled side curls framing a hollow of dark shadow above a wide golden collar on forest green.
• A white MOUNTAIN GOAT standing sure-footed on the very tip of a narrow dark crag. Whole goat in profile with long swept-back horns and four dark hooves. Muted ice blue ground.
• SEVEN POTION BOTTLES. A thick brown leather belt across the upper half with three small blue corked bottles side by side on the left and three more on the right. All SIX corks visible in a row. A SEVENTH bigger turquoise bottle down in front, below the others. Plum ground.
• A tilted golden CUP brimming with white-yellow liquid light, spilling over the lip and hanging in great thick luminous drops down one side. No flames. Navy ground.

BOTTOM ROW
• A NECKLACE of exactly THREE big curved ivory bear fangs, suspended points down on a loop of brown leather cord on blue green.
• THREE human FINGERTIPS reaching diagonally up right. One separate golden star-shaped spark just off the end of each fingertip. Three tips and three sparks on aubergine.
• A trained HAWK perched on a leather falconer's glove. The whole hooked-beaked bird in profile with a chestnut folded wing, tawny back, cream chest and yellow feet gripping the gauntlet on vermilion.
• A steel HANDSAW cutting into a thick brown branch. Large jagged silver sawteeth biting deep into the wood, two flying chips on navy.
• A wooden RACK crowded with many crossed spears leaning together. A splay of tall silver points with overlapping dark shafts behind the horizontal rack bar on ochre.

All 20 should look like they were painted with exactly the same brush as the reference. Only the artwork.
```

## lore11.png

All icons except The Forest Walks.

```text
This is a continuation of old-spells.png, the first attached painting. Paint a fresh set of twenty original ability icons on that exact template. The same artist painted them the same day. Preserve the reference's hand, shape design, simplicity, values, canvas and absolutely exact five-by-four grid. Change the motifs and give EACH square its own colour scheme.

The second attachment, approved.png, shows the approved brushwork and how to vary the colours between squares. Use both paintings as style references only. Every picture is new.

One 5:4 landscape image. Exactly FIVE equal square icons horizontally times FOUR vertically. Full bleed, touching along straight aligned cuts at one fifth intervals across and one quarter intervals down. No border, frames, space between squares, captions, numbers, letters or signatures. The twenty designs are listed below in reading order. Make each a single HUGE iconic silhouette, comfortably inside its own edges, instantly clear when shrunk to 32 pixels. Keep a sliver of painted ground around the outermost tips so nothing gets clipped.

Look closely at how the reference was painted. Follow the old gold bell and old green leaf for big areas of hand-laid colour, the old white feather for the few broad strokes needed to suggest plumage, the old hood and hourglass for deep shadow. Keep that beautiful slightly rough opaque brushwork. Wide streaks of lighter pigment skip across each broad plane. Leave the marks in. Simple, decisive two-dimensional shapes with very few facets. Deep almost-black shadow painted thickly behind the subject, offset to one side. A dark rich ground slashed diagonally with two great tapering strokes of lighter colour. Only as much modelling as the reference. No tiny detail, individual hairs, fine contours, smooth gradients, polished digital effects, cartoon line art, vector shapes, gleam, glitter, bloom or 3D rendering. Paint fire and light as clear flat shapes of saturated colour.

Each icon is its own little colour composition. Vary the dominant hue from neighbour to neighbour, including up and down. Preserve the distinct ground specified for every square. No single-colour rows or columns. Give pale backgrounds the same brushwork with darker swipes on a field of muted pale colour and a strong dark shadow. Keep even the eyes, liquid and metal matte and painterly.

ROW 1, left to right
1. Slow Poison. A honey tan snail stretching up towards the right on two tall feelers. A great spiral of vivid green shell oozes thick drops of lime poison. Warm brown ground.
2. Loud Word. Bone white human skull tilted back, a gaping black mouth with the lower jaw flung wide open in a shout. Deep green ground.
3. Kindling. A great circular bird's nest woven from bold curved strokes of golden straw. Just one tiny tongue of yellow fire nestled low in the dark hollow. Terracotta clay ground.
4. Messy. A single tilted white apron with the neck loop fully visible and loose waist ties, a thick splash of red paint and a few red drops flung diagonally across the bib. Dull green ground.
5. Jury. A row of three stern grey stone masks, heavy brows, deep empty eyes and downturned mouths, centre mask slightly forward, all three visible. Midnight blue ground.

ROW 2, left to right
1. Cinderhead. A big steel arrowhead pointed diagonally up right with burning cloth wrapped around it. Thick cream linen bands around the base of the point trail back in orange and yellow flames. Dusk blue ground.
2. Fault Finder. A forked dowsing rod. One clear Y-shaped hazel branch at a tilt, two arms spread up, the single sharp tip aimed down at a great black zigzag crack in the earth. Burnt orange ground.
3. Seed Bank. A small honey-brown wooden cabinet, its three broad drawers pulled open like steps with one big pale oval seed clearly visible inside each dark drawer. Dark green ground.
4. Rust. A tilted slab of cool grey steel with one big rivet, thick patches of fiery orange rust eating ragged holes right through one corner of the plate. Muted pale blue ground.
5. Wide Splash. One big round splash of blue liquid seen from directly above. A deep blue circle spreading into broad curved splashes of sky blue and a few drops all around it. Orange ground.

ROW 3, left to right
1. Origami. Two folded paper cranes on the wing, one white above one blue, angular folded wings, long pointed tails and bent paper necks. Vermilion ground.
2. Tonic. One small round open glass full of luminous ruby red drink. A wide elliptical rim above the red liquid and one short curl of cream steam above that. Stemless drinking glass. Spruce green ground.
3. Long Thorns. Just THREE bright green thorns along the top of a dark arching stem. One ENORMOUS hooked thorn thrusting up right, with a much smaller one either side of it. Smooth underneath. Muted dusty pink ground.
4. Second Quiver. Two full plain leather quivers crossed at an angle, brass rims, a sheaf of cream feathered arrow ends sticking out of each. Dark ochre ground.
5. Open Door. A heavy oak plank door, iron hinges and ring handle, standing half open. A bright wedge of pale yellow daylight through the gap and across the floor. Dark teal ground.

ROW 4, left to right
1. Asleep. One closed eye, a beautiful single sweep of long black lashes across a pale lavender eyelid, with a warm ivory crescent moon floating just above. Deep indigo ground.
2. Light Hoof. One dark cloven deer hoof angled down, the two distinct toes barely touching a single small pink blossom beneath them. Show every petal of the flower inside the square. Muted pale blue ground.
3. The Forest Walks. Two entire leafy green trees marching side by side. Beneath each trunk the long brown ROOTS stride like legs and fork into splayed, tapering root tips exactly like the old root painting. Show them mid-step with their front roots lifted. Fire orange ground.
4. First to Arrive. Side view of a single running armoured boot of overlapping silver plates, toe racing right and raised heel kicking up a stream of red-gold fire behind. Dark mint green ground.
5. Bad Temper. Extreme close up on one angry amber eye of a brown bear, under a huge scowling slanted brow. A few dark chestnut sweeps of shaggy bear fur above and below the eye against a crimson ground.

Show the finished sheet alone. Strong silhouettes, broad painterly strokes and the same level of restraint as the reference in every tile.
```

## lore11.png, second render

```text
Repaint all twenty squares of the attached old-spells.png IN PLACE. Keep the exact grid locked and replace the contents of every square. The same painter is making a second set of spells. Match the actual paint marks, shape language, size and simplicity in that picture so closely that the two sets can be used interchangeably.

Landscape 5:4 PNG. Exactly 5 equal columns across, exactly 4 equal rows down. The canvas is 1400 by 1120, each square 280 by 280. Edge to edge. Straight cuts at x = 280, 560, 840, 1120 and y = 280, 560, 840. No margins, no gutters, no outlines around tiles, no text of any kind. Keep every motif wholly in its own square.

Study the brushwork of the old bell, lily, arrow and feather. Paint just as boldly and simply in opaque, broken, overlapping strokes. A little dry-brushed colour variation within big planes, broad streaky highlights laid in by hand. Slightly imperfect edges. A strong near-black offset shadow just behind each subject is important. One huge clear silhouette almost filling each tile. A couple of thick, fast, tapered brush swipes on dark painted colour behind it. Very graphic, strong diagonals, easy to see at 32 pixels. Keep the same few strokes, even when painting fur, fire, glass and faces. Don't clean up the painting into a smooth cartoon, vector, glossy render or detailed fantasy illustration. No fine lines, glints, sparks, halos or extra detail.

The new set has independent palettes per square. No colour coding by row. Pick out the natural colours on each subject against the specified dark ground. Keep neighbouring icons distinct.

Paint in this exact order, reading left to right with FIVE images on each line of the grid. The light grounds are muted pale painted colours with darker swipes and the same deep shadow under the subject.

TOP ROW
• A golden tan SNAIL sliding up right, two tall feelers and an enormous spiral green shell oozing two thick drops of green poison from its lower edge on warm brown.
• A shouting ivory human SKULL tilted up at an angle, its lower jaw flung wide open over a great dark empty mouth on deep green.
• A deep round BIRD'S NEST cupped from a few broad interlaced strokes of golden yellow straw. A TINY single yellow flame the size of an egg is tucked inside the centre of the nest on clay brown.
• A loose white APRON angled across the square, with neck loop, flowing waist ties and a splash of vivid red paint flung diagonally across the white bib on dull green.
• A row of THREE stern grey stone MASKS shoulder to shoulder, long carved noses, empty black eye slits, deeply frowning brows. Midnight blue ground.

SECOND ROW
• CINDERHEAD. Big triangular steel arrowhead pointed diagonally up right. Wide bands of torn cream cloth wound around the base of the blade, the cloth itself burning in tongues of orange and gold fire. Dusk blue ground.
• A pale forked wooden DOWSING ROD, its two arms spread up and out, its one point aimed down at a black jagged fissure in the burnt orange earth.
• A small wooden CABINET with three wide drawers, all three pulled open like steps. A single big ivory seed visible inside EACH open drawer on dark green.
• A heavy tilted grey STEEL PLATE with a rivet in the corner, crusty patches of orange rust eating big ragged holes right through one side. Pale powder blue ground with darker strokes.
• Top view of a big circular SPLASH of blue liquid spreading out like a wheel, deep blue pool in the middle, broad sky blue lobes and a few scattered blue drops. Orange ground.

THIRD ROW
• Two folded paper CRANES flying in formation, a white origami bird above and a blue origami bird below, angular wings and long bent necks. Vermilion ground.
• A low, round, open drinking GLASS full of hot vivid ruby red tonic, a single curl of pale steam over the wide oval rim. Dark spruce green ground.
• THREE green THORNS ONLY, curving upwards from the smooth top of a dark bramble. One enormous hooked thorn sweeping up to the top right, one short thorn either side. Smooth underside. Muted dusty pink ground with darker strokes.
• Two full brown leather QUIVERS crossed like scissors. Two separate bunches of ivory feathered arrows protrude from the left and right brass rims. Dark ochre ground.
• A heavy iron-hinged oak DOOR standing half open at an angle, a bold wedge of yellow-white daylight in the gap and spilling onto the floor. Deep dark teal ground.

BOTTOM ROW
• ASLEEP. One sweeping closed eye with long black lashes across a pale violet lid, a large ivory crescent moon just above it on deep indigo.
• A dark CLOVEN HOOF seen up close at an angle, two split toes barely brushing the petals of one delicate pink flower. Pale powder blue ground with darker strokes.
• TWO complete green TREES marching to the right, with thick bent brown roots for striding legs. Each raised root forks into pointed root tips like the roots in the reference. Leaf crowns above, root legs below. Fire orange ground.
• A running armoured BOOT in profile with the toe pointed right and the heel kicking up behind, great plates of silver steel trailing a sweep of red and gold fire. Dark mint ground.
• A brown BEAR'S EYE in extreme close-up. One fierce amber eye under a low, angry diagonal brow of thick umber fur in a few broad jagged shapes, with crimson ground visible at the corners.

All 20 should look like they were painted with exactly the same brush as the reference. Only the artwork.
```

## lore12.png

All icons except Spreading Ground and Good Hound.

```text
This is a continuation of old-spells.png, the first attached painting. Paint a fresh set of twenty original ability icons on that exact template. The same artist painted them the same day. Preserve the reference's hand, shape design, simplicity, values, canvas and absolutely exact five-by-four grid. The second image, approved.png, shows how the same artist gave each icon its own ground and natural subject colours. Use these two paintings as style references only. All twenty pictures must be new.

One 5:4 landscape image. Exactly FIVE equal square icons horizontally times FOUR vertically. 1400 by 1120, each square 280 by 280. Full bleed, touching along straight aligned cuts exactly at one fifth intervals across and one quarter intervals down. No border, frames, space between squares, captions, numbers, letters or signatures. The twenty designs are listed below in reading order. Make each a single HUGE iconic silhouette, comfortably inside its own edges, instantly clear when shrunk to 32 pixels.

Look closely at how the reference was painted. Follow the old gold bell and old green leaf for big areas of hand-laid colour, the old white feather for the few broad strokes needed to suggest plumage, the old hood and hourglass for deep shadow. Keep that beautiful slightly rough opaque brushwork. Wide streaks of lighter pigment skip across each broad plane. Leave the marks in. Simple, decisive two-dimensional shapes with very few facets. Deep almost-black shadow painted thickly behind the subject, offset to one side. A dark rich ground slashed diagonally with two great tapering strokes of lighter colour. Only as much modelling as the reference. No tiny detail, individual hairs, fine contours, smooth gradients, polished digital effects, cartoon line art, vector shapes, gleam, glitter, glow, bloom or 3D rendering. Paint glass, ice, fire and steam as clear flat shapes of saturated colour.

Each icon is its own little colour composition. Preserve the distinct ground specified for every square. On light grounds still use a muted painted colour and two darker slashes of pigment, never plain white. Vary silhouettes as well as colours.

ROW 1, left to right
1. Wide Paws. A huge paw print pressed into soft mud, four deep dark brown toe marks and one big broad pad, diagonally tilted. Light sand ground.
2. Runner's High. A sprinting red running shoe with a cream sole and big simple laces, small golden feathered wings streaming back from the heel. Bottle green ground.
3. Last Bell. A brass hand bell fallen on its side. Short wooden handle left, dark mouth right, a wide black zigzag crack splitting the lip and running up the side. Rust ground.
4. Tailwind. A small triangular sail of warm ivory cloth bulging out in the wind on a leaning wooden mast. Deep green ground.
5. Eternal Spring. A grey stone fountain with a jet of blue water pouring over a broad bowl. One dark branch bearing three pink blossoms sweeps around the fountain. Sky pink ground.

ROW 2, left to right
1. Cruel Twist. A sharp dagger with a striking silver corkscrew blade, two big open spiral turns tapering up to the point, gold guard and dark leather grip. Indigo ground.
2. Quick Word. A large blank cream paper note with its bottom corner turned up. A wooden arrow pins it to a tree trunk, feathered end jutting up right towards us. Orange ground.
3. Spreading Ground. A patch of cracked dry earth, tongues of orange and yellow fire creeping through the branching fissures between big dark earthen slabs. Steel grey ground.
4. Fast Hands. TWO open hands juggling THREE small flasks of coloured potion. Three clearly separated bottles, turquoise, yellow and red, suspended above two catching palms. Mulberry ground.
5. Rimehead. A massive triangular arrowhead cut from blue ice with two long swept barbs and a pale icy cutting edge. Isolated head pointing up right. Warm brown ground.

ROW 3, left to right
1. Bell Tower. A stout stone bell tower with a peaked roof and one enormous bronze bell in the dark arch. Coral ground.
2. Deep Needle. Extreme close view of the large oval EYE of a jet-black sewing needle sticking out of a plump red cushion at a tilt. The black loop meets the fabric directly. The entire shaft is buried in the deep dimple. Jade ground.
3. Second Skin. A hollow ivory snakeskin shed over a brown tree branch, limp and empty. One end hangs wide open, the other narrows to a curled tail. A few ochre diamonds on the skin. Ruby ground.
4. Second Door. Two arched plank doors side by side, one bright blue and one scarlet red, set in simple dark stone arches with brass ring handles. Sand ground.
5. Pack Mother. Two alert wolf heads pressed close together looking at us, a larger grey wolf and a smaller white wolf, pointed ears, golden eyes and long muzzles. Blood red ground.

ROW 4, left to right
1. Good Hound. One proud tawny wolf's head in profile, muzzle raised to the right, a collar of fresh green leaves wrapped round the neck. Sky blue ground.
2. Confetti. A white folded paper bird bursting into a spray of colourful paper scraps. Beak up right, wing up left, red, blue and yellow scraps flying out of the tail. Dark violet ground.
3. Fast Talker. A chattering set of wooden dentures, upper and lower rows of chunky carved honey-brown wooden teeth snapping together, a wide dark gap between them. Teal ground.
4. Rage. The snorting muzzle of a bull seen head on. A broad dark nose with a heavy brass nose ring and TWO jets of ivory steam curling outwards from the nostrils. Blood red ground.
5. Held. A single chestnut leather ankle boot shackled around the ankle with a heavy iron cuff, a couple of thick chain links dangling at one side. Sand ground.

Show the finished sheet alone. Strong silhouettes, broad painterly strokes and the same level of restraint as the reference in every tile.
```

## lore12.png, second render

```text
Repaint all twenty squares of the attached old-spells.png IN PLACE. Keep the exact grid locked and replace the contents of every square. The same painter is making a second set of spells. Match the actual paint marks, shape language, size and simplicity in that picture so closely that the two sets can be used interchangeably.

Landscape 5:4 PNG. Exactly 5 equal columns across, exactly 4 equal rows down. The canvas is 1400 by 1120, each square 280 by 280. Edge to edge. Straight cuts at x = 280, 560, 840, 1120 and y = 280, 560, 840. No margins, no gutters, no outlines around tiles, no text of any kind. Keep every motif wholly in its own square.

Study the brushwork of the old bell, lily, arrow and feather. Paint just as boldly and simply in opaque, broken, overlapping strokes. A little dry-brushed colour variation within big planes, broad streaky highlights laid in by hand. Slightly imperfect edges. A strong near-black offset shadow just behind each subject is important. One huge clear silhouette almost filling each tile. A couple of thick, fast, tapered brush swipes on dark painted colour behind it. Very graphic, strong diagonals, easy to see at 32 pixels. Keep the same few strokes, even when painting fur, fire, glass and faces. Don't clean up the painting into a smooth cartoon, vector, glossy render or detailed fantasy illustration. No fine lines, glints, sparks, halos, glow or extra detail.

The new set has independent palettes per square. No colour coding by row. Pick out the natural colours on each subject against the specified ground. Keep neighbouring icons distinct. Sand, sky pink and sky blue are muted midtone paints with two darker swipes and deep cast shadows. No white backgrounds.

Paint in this exact order, reading left to right with FIVE images on each line of the grid.

TOP ROW
• A huge dark brown PAW PRINT impressed into soft mud, four deep oval toes over a single big sunken pad, angled to the right. Light sand ground.
• A flying scarlet RUNNING SHOE with ivory sole and laces, small gold wings at the heel swept back. Bottle green ground.
• A broken bronze HAND BELL lying on its side, handle to the left, its wide mouth to the right split by a deep black zigzag crack. Rust ground.
• One off-white triangular SAIL filled and curved by a gust of wind, with a slim wooden mast leaning diagonally. Deep green ground.
• A stone pedestal FOUNTAIN with blue water spurting from the centre of its bowl and spilling over the sides. One branch of pink blossom curling round it. Sky pink ground.

SECOND ROW
• A silver CORKSCREW DAGGER thrusting up right, a gold crossguard and a blade spiralling twice like a corkscrew to a needle point. Indigo ground.
• A big blank parchment NOTE pinned to the side of a tree trunk by one diagonal arrow. Bright flight feathers sticking out, paper corner flapping up. Orange ground.
• Dry cracked EARTH split into a few broad brown plates with golden orange flames creeping out of the jagged fissures. Steel grey ground.
• Two upturned HANDS juggling exactly THREE little round potion flasks, one green, one amber, one blue, in an arc between the hands. Mulberry ground.
• A single broad triangular barbed ARROWHEAD carved from blue ice, pale cyan cutting edges, point up right, no shaft. Warm brown ground.

THIRD ROW
• A grey stone BELL TOWER, one big brass bell suspended in the black opening of its high stone arch beneath a pointed tiled roof. Coral ground.
• A jet BLACK sewing NEEDLE buried to its eye in a scarlet pincushion. Extreme close-up of the big black oval eye protruding from the dimple in the red cushion, shaft hidden inside. Jade ground.
• A limp ivory SHED SNAKESKIN hanging over a brown tree branch, hollow open end, a few large ochre diamond scales and a long tapered tail curling down. Empty skin, no living snake. Ruby ground.
• A matching pair of small arched DOORS standing side by side, one painted bright blue, one painted red, one round brass handle on each. Sand ground.
• TWO WOLF HEADS side by side, a larger slate grey one and a white one, pricked ears, gold eyes and black noses, both facing forward. Blood red ground.

BOTTOM ROW
• A single tawny WOLF HEAD in noble side profile, wearing a broad collar of bright green leaves all round its neck. Sky blue ground.
• A white folded PAPER BIRD bursting into colourful paper scraps, head up right, a bold spray of red, blue and yellow confetti trailing down left. Dark violet ground.
• A chattering pair of WOODEN TEETH, two curved sets of carved wooden dentures, big blocky golden brown wood teeth with a dark open gap between upper and lower rows. Teal ground.
• A snorting BULL'S MUZZLE seen from the front. Broad dark nose, heavy gold ring hanging centrally, two powerful curling jets of white steam shooting out from its nostrils. Blood red ground.
• One brown leather ANKLE BOOT with a heavy iron shackle clasped around its ankle, two thick chain links attached at the side. Sand ground.

All 20 should look like they were painted with exactly the same brush as the reference. Only the artwork.
```

## lore13.png

All icons except Old Friend.

```text
Repaint all twenty squares of the attached old-spells.png IN PLACE. Keep the exact grid locked and replace the contents of every square. The same painter is making a second set of spells. Match the actual paint marks, shape language, size and simplicity in that picture so closely that the two sets can be used interchangeably.

Landscape 5:4 PNG. Exactly 5 equal columns across, exactly 4 equal rows down. The canvas is 1400 by 1120, each square 280 by 280. Edge to edge. Straight cuts at x = 280, 560, 840, 1120 and y = 280, 560, 840. No margins, no gutters, no outlines around tiles, no text of any kind. Keep every motif wholly in its own square.

Study the brushwork of the old bell, lily, arrow and feather. Paint just as boldly and simply in opaque, broken, overlapping strokes. A little dry-brushed colour variation within big planes, broad streaky highlights laid in by hand. Slightly imperfect edges. A strong near-black offset shadow just behind each subject is important. One huge clear silhouette almost filling each tile. A couple of thick, fast, tapered brush swipes on dark painted colour behind it. Very graphic, strong diagonals, easy to see at 32 pixels. Keep the same few strokes, even when painting fur, fire, glass and faces. Don't clean up the painting into a smooth cartoon, vector, glossy render or detailed fantasy illustration. No fine lines, glints, sparks, halos or extra detail.

The new set has independent palettes per square. No colour coding by row. Pick out the natural colours on each subject against the specified dark ground. Keep neighbouring icons distinct. On lighter grounds use a muted rich paint colour and two darker slashing strokes, never white. Keep the same strong shadow on every ground.

Paint in this exact order, reading left to right with FIVE images on each line of the grid.

TOP ROW
• An iron fireplace SHOVEL lifting a heap of powdery grey ash streaked with hot orange embers. A broad scoop with a short wood handle slanting down left. Cool grey ground.
• A big ruby boiled SWEET with a little bone-white skull suspended visibly inside the red candy, wrapper ends twisted out like fans on opposite sides, on soft mint.
• A long jet BLACK SEWING NEEDLE with an oval eye, flying diagonally point up right on a pair of small swept-back silver wings, on rich raspberry.
• Exactly FIVE dark seeds lying separately like five pips on the open palm of a rich brown hand, fingertips up right. Two seeds, one seed, two seeds. Yellow green ground.
• A large warm human EAR and a listening hand curved close behind the ear, fingers together, palm cupping sound, on brick orange.

SECOND ROW
• A large fully open double PINK LILY, two tiers of broad overlapping pink petals curling out around a few golden stamens, flanked by thick green leaves, on dark aqua.
• A squat ancient TREE STUMP, flat cut top and spreading feet. One oval knot in the bark has the features of a kindly old smiling face shaped by the grain of the wood. Copper ground.
• A great golden SUN resting on the horizon of a blue sea. A heavy iron chain wraps diagonally around the sun, just a few big readable links. Indigo ground.
• A loose COIL of wound plum-coloured thread, a short end trailing, with three wicked double-pointed iron barbs on the thread, on dull yellow.
• One fat lipstick RED DROP trickling down the cutting edge of a long pointed BLACK BLADE tilted diagonally, on lime.

THIRD ROW
• A little open ochre leather drawstring POUCH with a wide puckered mouth overflowing with dark brown seeds. Burgundy ground.
• A plump rumpled cream PILLOW lying diagonally, four pointed corners and deep folds, small golden sun peeking up from behind it, on muted lavender.
• A stout oak CASK angled on its side, a projecting brass tap on its round wooden end and two dark metal hoops. Deep blue ground.
• A pair of red leather fireplace BELLOWS blowing a strong curling stream of orange air from its brass nozzle up right, two wooden handles open at lower left. Forest green ground.
• A silver-grey CHAIN MAIL SHIRT with short sleeves, neck opening, and a huge torn ragged hole through the middle. Show a few big, visibly interlocking open iron rings around the torn edge. Dark blue ground.

BOTTOM ROW
• Two green LEAVES separated by a gap. A leaping row of round scarlet spots arches across the gap from the first leaf to the other. Muted cream with darker tan brushstrokes.
• A brown SNAIL with a great spiral shell, feelers raised, climbing up a steep diagonal blade of vivid green grass. Teal ground.
• A white and slate grey CLOUD forming a face in profile with great puffed cheeks blowing hard, bold ribbons of wind flying out of pursed lips. Orange brown ground.
• One unkempt tuft of chestnut brown FUR, broad pointed locks tangled with several large round prickly yellow-green seed burrs, on cold blue.
• Thick twisting woody ROOTS tied into a hard, compact, unmistakable overhand knot. Splayed forked root tips on both ends. Lime green ground.

All 20 should look like they were painted with exactly the same brush as the reference. Only the artwork.
```

## lore13.png, second render

```text
This is a continuation of old-spells.png, the first attached painting. Paint a fresh set of twenty original ability icons on that exact template. The same artist painted them the same day. Preserve the reference's hand, shape design, simplicity, values, canvas and absolutely exact five-by-four grid. The second image, approved.png, shows how the same artist has already done this with a different ground colour for each icon. Follow that example. Replace ALL the pictures. No repeated motifs from the second sheet.

One 5:4 landscape image. Exactly FIVE equal square icons horizontally times FOUR vertically. Full bleed, touching along straight aligned cuts at one fifth intervals across and one quarter intervals down. Match the precise grid of approved.png, 1400 by 1120, each square 280 by 280. No border, frames, space between squares, captions, numbers, letters or signatures. The twenty designs are listed below in reading order. Make each a single HUGE iconic silhouette, comfortably inside its own edges, instantly clear when shrunk to 32 pixels.

Look closely at how the reference was painted. Follow the old gold bell and old green leaf for big areas of hand-laid colour, the old white feather for the few broad strokes needed to suggest plumage, the old hood and hourglass for deep shadow. Keep that beautiful slightly rough opaque brushwork. Wide streaks of lighter pigment skip across each broad plane. Leave the marks in. Simple, decisive two-dimensional shapes with very few facets. Deep almost-black shadow painted thickly behind the subject, offset to one side. A dark rich ground slashed diagonally with two great tapering strokes of lighter colour. Only as much modelling as the reference. No tiny detail, individual hairs, fine contours, smooth gradients, polished digital effects, cartoon line art, vector shapes, gleam, glitter, bloom or 3D rendering. Paint fire and light as clear flat shapes of saturated colour. Even the sweets, seeds, drops and spots are opaque matte paint without shiny reflections.

Each icon is its own little colour composition. Vary the dominant hue from neighbour to neighbour, including up and down. Preserve the distinct ground specified for every square. No single-colour rows or columns. Paint even the pale grounds as rich muted colours with two darker diagonal strokes and the deep shadow. Never white.

ROW 1, left to right
1. Hot Ash. A broad steel shovel angled up right, heaped high with grey ash broken by a few blazing orange and yellow embers, short wooden handle down left. Cool grey ground.
2. Sweet Tooth. One round red boiled sweet with a small ivory skull inside it, dark eye sockets. Two twisted wrapper ends flaring out on the diagonal. Mint ground.
3. Quick Needle. A single slender black sewing needle with a big open eye, two small silver feathered wings spread from its shaft. The black needle spans the diagonal. Raspberry ground.
4. Seeds. An open, rich brown human palm tilted up to show exactly FIVE dark seeds, a group of two and a group of three, large and clearly apart. Yellow green ground.
5. Good Listener. A large peach coloured human ear and a hand cupped closely round the back of the ear in a listening gesture. Brick orange ground.

ROW 2, left to right
1. Lush. One huge open double pink lily seen from above at a slight tilt. Two layers of flaring pink petals around gold stamens and a pair of thick green leaves. Dark aqua ground.
2. Old Friend. A low wide weathered tree stump with a pale cut top and spreading roots. A single oval knot in the bark forms a kindly smiling face carved by nature. Copper ground.
3. The Sun That Never Sets. A golden sun resting on the horizon of a blue sea. An iron chain curves round the golden disc, heavy links dipping across the front and wrapping behind on both sides. Indigo ground.
4. Barbed Threads. A thick coil of deep violet thread unspooling a loose loop armed with several big pointed iron barbs. Dull yellow ground.
5. Widow's Kiss. One striking lipstick red drop running down the sharp edge of a long diagonal black knife blade, hanging from its tip. Lime ground.

ROW 3, left to right
1. Seed Pouch. A small plump tan leather drawstring pouch sitting open with a wide puckered mouth overflowing with dark seeds. Burgundy ground.
2. Morning After. A rumpled cream pillow angled diagonally with four pinched corners, broad folds across the middle, a small golden sun rising just behind its top edge. Muted lavender ground.
3. Aged in Oak. A stout oak cask with iron bands, seen in three quarter view, a distinct brass tap sticking out of the round end. Deep blue ground.
4. Hot Wind. A pair of leather fireplace bellows in action. Two wooden handles spread at bottom left, folded red leather sides, a brass nozzle blowing a strong curling stream of orange air up right. Forest green ground.
5. Deep Gap. A short-sleeved silver chain mail shirt with a great ragged dark hole torn through the chest. Suggest the mail with broad strokes and a few unmistakable broken iron rings along the tear. Dark blue ground.

ROW 4, left to right
1. Contagious. A row of flat vivid scarlet spots leaping in an arc between two separate green leaves, from the surface of one leaf across the gap to the other. Muted cream ground with darker ochre strokes.
2. Slowed. A brown snail in profile, great chestnut spiral shell and two raised feelers, climbing a steep green blade of grass toward the upper right. Teal ground.
3. Headwind. A silver white cloud face in profile with cheeks puffed out, blowing hard through pursed lips, great curling bands of wind streaming to the right. Orange brown ground.
4. Matted Fur. A single swept tuft of shaggy brown fur, several large round prickly olive-gold burrs caught deep in its pointed locks. Cold blue ground.
5. Tight Roots. Thick woody roots tied in a hard tight central knot, interwoven over and under, a few tapering forked root ends splayed out. Lime green ground.

Show the finished sheet alone. Strong silhouettes, broad painterly strokes and the same level of restraint as the reference in every tile.
```
