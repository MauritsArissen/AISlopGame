# Everchime model brief

Use this brief for both local mesh authoring and text or image to 3D tools. An external service is optional. Only the cooked geometry, painted materials and rig data reach the player.

## Before sculpting

Choose the role, habitat, gait, interaction and strongest view at playing distance. Sketch a distinct silhouette from the front, back and three-quarter views. Decide where the weight sits and where a player would touch it. Build an original fantasy object that could have been made, grown or worn in this place. Repeat one local motif in the silhouette and a smaller detail. Leave the other surfaces quiet. Match the color families and broad, economical brushwork of [the harvest icons](../../client/assets/icons/harvest.png).

## Creatures and people

Build one welded body. Draw the spine, pelvis, shoulder girdle, skull and major muscle lines first. Continue edge loops through shoulders, the jaw, the base of each limb, wrists, hocks and ankles. Use a relaxed open bind pose. Preserve the volume of the upper arm as it raises. Model tendons, knuckles and the palm as flowing surfaces. Make the face readable from the portrait crop with planes for cheekbone, brow and jaw, a clear lid line and asymmetric hair. Hold the mouth and eyelids against the facial surface. Keep props, tack, hair locks, jewelry, horns and removable clothing separate where they need to move or change.

Set the weight shift and planted contacts first. Time the stride by distance traveled. Include anticipation, compression, stride recovery and follow-through. Turn the head slightly ahead of a reach. Make a hand close on its handle. Keep the hip on the saddle and boot against stirrup. Let motion travel from the base to the ends of the mane and tail. Give each species its own contact rhythm, threat pose and recovery.

## Furniture, buildings and landscape

Show what holds a piece together. A stool needs a shaped seat, tenons, a stretcher at foot height and wear along the grain. A loom needs a warp under tension, heddles, a moving shuttle, a woven edge and a place for its operator. Taper and splay legs. Chamfer or roll an exposed edge and let grain follow the cut. Carve a local motif through a rail, or repeat it in woven trim. Avoid unmodified box seats, superimposed cylinders, sphere joints, straight extrusions of a whole building and identically scaled props.

Block out doors, working room and camera lines before adding details. Distinguish towns through material, silhouette, plan, landmarks and the industry visible in the street. Carry each building's purpose through the doorway. Give the player a walking path around a table and room to turn. Match collision to what the player sees.

## Acceptance

- In the offline compiler, the control cage must be a single orientable surface. Each edge has two faces. All shared vertices use identical bind transforms and weights across clothing cuts. The renderer supports four influences on each point.
- Check for unintended surface intersections in the bind pose. In Blender, inspect the triangulated body with the non-manifold selection and intersection analysis. Check motion separately, including hands against clothes, weapon grips, saddle and bridle.
- Render the native gallery with the camera at actual gameplay height. Review silhouettes in clear light and shadow, face close-ups, running and mounted turns, spells, gathering, work stations and terrain contact. Use the smallest target HUD size for icon review.
- Keep shared assets and use instancing. Inspect the size of the cooked pack, the frame time in a populated town and a long view across the landscape. The platform build must run without access to an art service or a local modeling application.

The subdivision and weight authoring code lives in [cage.mjs](../../tools/art/render/cage.mjs). See [body.mjs](../../tools/art/models/people/body.mjs) and [destrier.mjs](../../tools/art/models/destrier.mjs) for full character and horse surfaces.
