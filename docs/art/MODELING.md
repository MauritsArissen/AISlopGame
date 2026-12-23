# Everchime model brief

Use this brief for both local mesh authoring and text or image to 3D tools. An external service is optional. Only the cooked geometry, painted materials and rig data reach the player.

## Before sculpting

Choose the role, habitat, gait, interaction and strongest view at playing distance. Sketch a distinct silhouette from the front, back and three-quarter views. Decide where the weight sits and where a player would touch it. Build an original fantasy object that could have been made, grown or worn in this place. Repeat one local motif in the silhouette and a smaller detail. Leave the other surfaces quiet. Match the color families and broad, economical brushwork of [the harvest icons](../../client/assets/icons/harvest.png).

## Creatures and people

Build one welded body. Draw the spine, pelvis, shoulder girdle, skull and major muscle lines first. Continue edge loops through shoulders, the jaw, the base of each limb, wrists, hocks and ankles. Use a relaxed open bind pose. Preserve the volume of the upper arm as it raises. Model tendons, knuckles and the palm as flowing surfaces. Make the face readable from the portrait crop with planes for cheekbone, brow and jaw, a clear lid line and asymmetric hair. Hold the mouth and eyelids against the facial surface. Keep props, tack, hair locks, jewelry, horns and removable clothing separate where they need to move or change.

Set the weight shift and planted contacts first. Time the stride by distance traveled. Include anticipation, compression, stride recovery and follow-through. Turn the head slightly ahead of a reach. Make a hand close on its handle. Keep the hip on the saddle and boot against stirrup. Let motion travel from the base to the ends of the mane and tail. Give each species its own contact rhythm, threat pose and recovery.

## Clothes and hair

`body.mjs` holds the approved proportions. A man's shoulders are about twice as wide as his head, the waist is firm rather than narrow and the thighs together are wider than the waist. Change them only with new pictures from the front, the side and behind.

Cut clothes on the body that wears them. [atelier.mjs](../../tools/art/models/people/atelier.mjs) makes a block, a calm copy of the body without its muscles, and a pattern says which side of a line the cloth is on. [dress.mjs](../../tools/art/models/people/dress.mjs) dresses the townsfolk and [regalia.mjs](../../tools/art/models/people/regalia.mjs) the player. Rigid pieces are drawn once on a dummy, and [fitting.mjs](../../tools/art/models/people/fitting.mjs) carries them to each of the bodies. Every slot leaves room for the next: a shirt lies within two centimetres of the skin, trousers slip into boots and gloves close over cuffs. End a sleeve with a hem that turns inward, so no edge floats around the arm.

[helms.mjs](../../tools/art/models/people/helms.mjs) grows each helmet from the crown to an edge around the face. [hair.mjs](../../tools/art/models/people/hair.mjs) runs every lock along the skull at a chosen height. Keep the whole hairstyle within a third of the size of the head.

`node tools/art/check-fit.mjs` sends short rays from the skin and counts the points that come out through a garment. Add `--worst` for a list by piece. Look at `hero-<class><style><tier>` in the gallery, with `-back`, `-face`, `-run0`, `-strafe0` or `-ride` behind it, and at `folk-<name>` for a resident.

## Furniture, buildings and landscape

Show what holds a piece together. A stool needs a shaped seat, tenons, a stretcher at foot height and wear along the grain. A loom needs a warp under tension, heddles, a moving shuttle, a woven edge and a place for its operator. Taper and splay legs. Chamfer or roll an exposed edge and let grain follow the cut. Carve a local motif through a rail, or repeat it in woven trim. Avoid unmodified box seats, superimposed cylinders, sphere joints, straight extrusions of a whole building and identically scaled props.

Block out doors, working room and camera lines before adding details. Distinguish towns through material, silhouette, plan, landmarks and the industry visible in the street. Carry each building's purpose through the doorway. Give the player a walking path around a table and room to turn. Match collision to what the player sees.

[masonry.mjs](../../tools/art/world/masonry.mjs) is the builder's kit for houses. It sets separate stones, planks, shingles and bundles of straw, each with its own size, lean and stain, and paints the shade beneath them. [outbuildings/kit.mjs](../../tools/art/world/outbuildings/kit.mjs) adds boards, gables, logs, wheels, sacks and turf for barns, workshops and lairs. Use the same block size, plank width and bevel as the houses next door, so a landmark is neither plainer nor busier than its surroundings. Give each place one thing that exists nowhere else.

## Acceptance

- In the offline compiler, the control cage must be a single orientable surface. Each edge has two faces. All shared vertices use identical bind transforms and weights across clothing cuts. The renderer supports four influences on each point.
- Check for unintended surface intersections in the bind pose. In Blender, inspect the triangulated body with the non-manifold selection and intersection analysis. Check motion separately, including hands against clothes, weapon grips, saddle and bridle.
- Render the native gallery with the camera at actual gameplay height. Review silhouettes in clear light and shadow, face close-ups, running and mounted turns, spells, gathering, work stations and terrain contact. Use the smallest target HUD size for icon review.
- Keep shared assets and use instancing. Inspect the size of the cooked pack, the frame time in a populated town and a long view across the landscape. The platform build must run without access to an art service or a local modeling application.

New creatures start from a builder that already closes the skin and paints the joints. [fourfoot.mjs](../../tools/art/models/wild/fourfoot.mjs) takes the upper and lower line of a heavy animal, [brute.mjs](../../tools/art/models/wild/brute.mjs) an upright monster and [poultry.mjs](../../tools/art/models/wild/poultry.mjs) a bird. The species brings the outline, skull, ears, hide and belongings. Compare it with a photograph of the real animal from the side before adding detail.

The subdivision and weight authoring code lives in [cage.mjs](../../tools/art/render/cage.mjs). See [body.mjs](../../tools/art/models/people/body.mjs) and [destrier.mjs](../../tools/art/models/destrier.mjs) for full character and horse surfaces. [weights.mjs](../../tools/art/render/weights.mjs) blends painted influences through the volume at limb sockets. Keep the two sides separate below the pelvis. Taper the sampling radius before a knuckle, eye, ear tip, shoe or other detail that must move independently.

## Modelling in clay

Some bodies don't have the clean loops of an animal: running wax, cast bronze, a coat full of roots. Model those in [clay.mjs](../../tools/art/render/clay.mjs). Eggs, ropes, plates and turned profiles melt into one another, `carve` takes material away, and `skin` lays one closed surface of even patches over the whole lump. It returns how open and how sharp each point is, so the paint can put dirt in the hollows and wear on the edges. Give every lump the joint it follows, and a softness where two meet.

[wardens/kit.mjs](../../tools/art/models/wild/wardens/kit.mjs) adds hands, straps, trickles of wax and flames. Draw a thin band or a wire as a true ring with `hoop` or `line`, because patches make its edge ragged. Tell a belt which parts it goes around, or it will also embrace an arm that hangs next to it. [crypt.mjs](../../tools/art/world/crypt.mjs) uses the same clay for the statues, bones and wax in the halls of Tollgrave.

Look at `boss-tallow-front`, `-side` and `-back` in the gallery, at `boss-tallow-walk-2` for a stride, at `boss-tallow-toll-60` for the wind-up of an attack and at `boss-tallow-fall-80` for the end of him. The same goes for `sexton` and `unrung`. The `hall-*` scenes show the halls without anybody in them.

## Checking movement

Run `node --test tests/art.test.mjs` to validate the topology, bone indices and continuity of the closed surfaces. Use `cargo test --locked -p everchime -- actors::` to exercise the native animation code including foot tracks, stirrups, grips and wrist angles.

For a geometric review, install Blender 5 and put its executable on PATH or set `BLENDER` to its path. Run these commands from the repository root.

```text
node tools/art/check-motion.mjs --strict
node tools/art/check-motion.mjs hero1 armed1 work1 horse wolf boar ram
```

The first command exercises all eight body types with free hands, weapons, riding and every profession, plus representative wildlife. The second selects rigs individually. The tool asks a Rust test to capture real joint matrices. Blender runs offline, in the background with audio disabled. It deforms the same triangulated surfaces with the four packed weights used by the game. A rest surface crossing itself always fails. Strict mode also fails on intersections between nonadjacent triangles during movement or on ground penetration over 2 mm. Look in `tmp/motion-report.json` for the clip, frame, material groups, bounding box at rest and the lowest point of each pose.

These are discrete samples of the underlying body. Inspect clothing overlays, hair, tools, saddles, reins and the transitions between poses separately. After building the client, try gallery scenes such as `hand0`, `hold3`, `turn4`, `fence5`, `bench-thread1`, `study-wolf-run3` and `study-boar-brace`. A debug build can load a local EC04 pack via `EVERCHIME_PREVIEW_PAK` for offscreen art review. The release executable always uses its embedded pack.

## Fitting tack and mounted poses

Use [drape.mjs](../../tools/art/render/drape.mjs) to project a local piece of leather, cloth or decoration onto the finished skin. A contact interpolates the normal and four-joint weights of the triangle it hits. Keep narrow bands above the skin and use a single pin for a clasp or gem. [The bridle](../../tools/art/models/bridle.mjs) and [waterfowl collars](../../tools/art/models/wild/waterfowl.mjs) show both methods.

Include `horse` and at least one player in the same Blender motion check to test the moving surfaces against each other. The checker uses the in-game scale and pairs each riding pose with the corresponding gallop, trot or jump. The reports cover the continuous skin and base clothes. Inspect outer armor, saddle leather and hair separately in `rein0`, `horse2` and `fence4`. Check the seat and soles against the actual padding and tread, with the ball of the foot through the stirrup bow. A rein uses two moving frames blended along one strap from hand through bend to bit.


## Reviewing an item sheet

Set `EVERCHIME_ICON_PROOF` to an absolute path for a PNG in a writable directory and run `cargo test --locked -p everchime -- every_item` from the workspace. The test decodes the client pack, checks for reused paintings and produces a contact sheet of the actual 32-pixel crops including starter dyes. Run `node --test tests/art.test.mjs tests/catalog.test.mjs` to check atlas addresses and acquisition paths. Open the sheet next to [harvest.png](../../client/assets/icons/harvest.png), then press **I** in the game to inspect each new item at full size. Review the matching model on the Try on tab for wearable items.
