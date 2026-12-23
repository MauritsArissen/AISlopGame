# The five classes

These are the classes of 0.13.0, as designed and as built. `shared/kits` holds the numbers the game uses. When you change one there, change it here too.

| Class | Path | Role | In one line |
| --- | --- | --- | --- |
| [**Sunwarden**](sunwarden.md) | Dawnguard | Tank | Lance and shield. Turns Holy Power into protection. |
| Sunwarden | High Noon | DPS | Two hands on the lance. Turns Holy Power into heavy blows. |
| [**Weaver**](weaver.md) | Riftbreaker | DPS | Cracks a foe open, then decides how to use the cracks. |
| Weaver | Cinderheart | DPS | Fire that hits hard and leaves a Burn that keeps growing. |
| [**Thornkeeper**](thornkeeper.md) | Barkhide | Tank | Becomes a bear and stays one. |
| Thornkeeper | Briarcaller | DPS | Plants briars, grows helpers and sends the whole garden in. |
| Thornkeeper | Wildheart | Healer | Lets lilies ripen on friends and picks the right moment to open them. |
| [**Fletcher**](fletcher.md) | Hornet | DPS | Very fast arrows, stacking stings and debuffs. |
| Fletcher | Deadeye | DPS | Stands still, breathes out and lands one enormous shot. |
| [**Shadehand**](shadehand.md) | Redhand | DPS | Stealth, bleeds, poison and combo points. |
| Shadehand | Apothecary | Healer | Throws healing flasks and hands out elixirs that change a fight. |

Two tanks, two healers and seven damage paths. A party can fill each job in at least two ways.

**Fletcher** is the new name for the Stormstrider. A fletcher makes arrows, and it stands next to Weaver as a second craft. **Longmark** and **Kestrel** are the runners-up, and plain **Ranger** works too.

## How to read the tables

- **Percentages** are a share of the hero's own power, like the numbers in the current spellbook. "Hits for 110%" is a normal blow. A strong finisher is 250% to 400%.
- **Level** is when the trainer offers the ability. Level 18 is still the highest.
- **Cost** and **Cooldown** are empty when there is none. Everything shares a one second global cooldown unless it says **instant reaction**. A reaction can be pressed at any moment, even during a cast.
- **Icon** says what the picture shows and what is behind it. The [icon rules](#icons) are at the end of this page.

## What every class brings

A class may be better at one of these than another, but nobody goes without.

| | Interrupt | Get out of trouble | Move | Hold a foe | For the party |
| --- | --- | --- | --- | --- | --- |
| Sunwarden | Break Faith | Sanctuary | Sunrush | Binding Light | Banners, Last Light |
| Weaver | Snip | Nowhere | Blinkstep | Paper Crane | Borrowed Time, Waygate |
| Thornkeeper | Strangleroot | Elderbark | Vine Swing, Stag Form | Sleepmoss | Second Spring, Gift of the Grove |
| Fletcher | Break String | Ghost Feather | Feather Step | Jaw Trap | Chalk Mark, Fair Wind |
| Shadehand | Cut the Word | Violet Cloak | Keyhole | Lights Out | Borrowed Shadows, Frame Job |

## Resources

| Resource | Who | How it fills | How it empties |
| --- | --- | --- | --- |
| **Mana** | Sunwarden, Weaver, Thornkeeper | Slowly, all the time | Costs are a share of the full bar |
| **Holy Power**, 0 to 5 | Sunwarden | One or two from each builder | Spenders cost three. Stays for 20 seconds after a fight |
| **Fractures**, 0 to 5 | On the enemy of a Riftbreaker | Rift spells add them | Some spells use all, some use one at a time, some only count them |
| **Burn** | On the enemy of a Cinderheart | A share of every direct fire hit | Burns away over six seconds, or all at once |
| **Rage**, 0 to 100 | Barkhide in Bear Form | Biting, and being hit | Armour, healing or damage |
| **Seeds**, 0 to 5 | Briarcaller | Thornlash and thorns that keep working | Growing helpers |
| **Bloom**, 0 to 5 | Wildheart | Direct healing and lilies that ripen | Opening every lily at once |
| **Focus**, 0 to 100 | Fletcher | Six a second, and Loose | Every stronger shot |
| **Energy**, 0 to 100 | Shadehand | Fourteen a second | Every strike |
| **Combo points**, 0 to 5 | Redhand | Every strike | Finishing moves |
| **Doses**, 0 to 6 | Apothecary | One every three seconds, and fighting | Flasks and elixirs |

## More abilities than slots

A hero of level 18 has 23 to 30 abilities to press, and talents can add two more. Nobody needs all of them at once, and that is the idea: you pick what belongs on your bar.

![The design of the smaller bars, next to the bar they replaced](bars.png)

- **The main bar has small keys.** Twelve of 40 pixels, with 3 pixels in between. Mount and Hearthstone stand on top of each other at the end.
- **A second bar of twelve sits on top of it.** It uses Shift with the same keys. Turn it off in the settings if you like an empty screen.
- **A third bar of twelve** stands along the right edge of the screen as soon as there is something on it. It is meant for the mouse. The settings can show or hide it always.
- **Every path remembers its own bars.** Switch from Redhand to Apothecary and the right keys are there.
- **Shapes have their own main bar.** Bear Form swaps the lower row, and stealth does the same for a Redhand. The second bar never changes, so a defensive key is always in one place.
- **Passive abilities never go on a bar.** They have their own page in the spellbook.
- **Drag to arrange** from the spellbook, as now. A lock in the settings prevents accidents in a fight.

## Talents

You get one point per level from level 2, first for your path and then for your class. At level 18 that is **nine path points and eight class points**. The trees are larger, so you can reach a little over half of each.

| | Class tree | Path tree |
| --- | --- | --- |
| Talents | 12 | 15 |
| Rows | 4, opening after 0, 2, 4 and 6 points | 5, opening after 0, 2, 4, 6 and 8 points |
| Last row | Three big ones. You reach two at most | Three big ones. You reach one |

- **2** behind a talent means it takes two points.
- **Choice** means one node with two options. Swap them for free outside combat.
- **New ability** means the talent adds a key for your bar.

## Threat, stealth and shapes

These follow the rules that 0.12.0 introduced.

- Dawnguard and Barkhide earn three times the threat. Bear Form on another path does not.
- A helper that fights for you, such as a wolf or an oak, has its own place on the threat list.
- **Fade** cuts the distance at which creatures notice you by 80%. Each level a creature has on you gives some of that back. Being hit ends it.
- **Vanish** and **Play Dead** take you off every list. If nobody else is on it, the creature goes home.
- Healing over time and flasks count as healing: half a point of threat for each point healed.

## Icons

Every ability gets a picture of its own. The colour never tells you the class. It tells you **what happens**.

![Twenty example icons](../../client/assets/icons/emblems.png)

They are painted in the manner of the game's first spell sheet, `client/assets/icons/spells.png`, with the same image generation tool. That sheet is the style reference for every new one. Put a new icon next to it before you accept it.

1. **One big subject.** A thing, a creature or a moment, close by and on a diagonal. It fills about 85% of the square and may run off an edge.
2. **The scene picks the background.** Deep plum behind the acid, dry earth behind the bear's claws, dark gold behind the arrows. Never a class colour.
3. **The background is dark and has two or three long brush slashes** in a lighter tone of the same colour. They sweep in the direction of the action, with one clean edge and one torn edge.
4. **No outlines.** A shadow in a very dark tone of the background lies around the subject, thin at the upper left and heavier at the lower right. Parts inside the subject are separated by light and dark.
5. **Broad planes that follow the form.** Each part has a lit side and a dark side, three to five tones in all. Brush strokes run along a blade, a petal or a fold, and borders between tones break up like a dry brush.
6. **Contrast in temperature.** A warm subject gets a cool background and the other way round. That is what makes a picture readable at 32 pixels. Effects are painted as solid shapes, never as blur, and nothing has text or a frame.
7. **Helpful and harmful feel different.** Healing and protection have round shapes that sit still. Attacks are diagonal and sharp.
8. **The neighbour test.** Lay out the full bar of a path at 32 pixels. No two icons may share both their outline and their main colour. Repaint one if they do.
9. **Talents that change an ability** borrow its subject with a visible difference in the drawing. A talent that adds an ability gets a completely new picture.

The icon column in each class file is the brief for that picture. The twenty-four sheets are in `client/assets/icons`, [the prompts that made them](sheets/PROMPTS.md) are next to these files, and `shared/kits/pictures.mjs` says which square is whose. An ability or a talent finds its picture by its own name, so no two can ever share one. `python tools/art/abilities/cut.py` cuts the small copies that stand next to each ability here.

Every ability, talent, coating, arrowhead, resource and mark has been painted: 475 pictures.

## Where it lives in the code

| Part | File |
| --- | --- |
| Abilities, talents, numbers, bars and suggested builds | `shared/kits/<class>.mjs`, checked and compiled by `shared/spellbook.mjs` |
| What each ability and talent does | `server/simulation/kits/<class>.mjs` |
| Which picture belongs to whom | `shared/kits/pictures.mjs` |
| Wolves, sprouts, oaks and paper doubles | `server/simulation/helpers.mjs`, with their bodies in `shared/guises.mjs` |
| Lessons, talents, bars, paths and the free class change | `server/simulation/loadout.mjs` |
| Older heroes | `server/simulation/heritage.mjs` |
| The drawing of each ability | `client/src/render/effects/forms`, named by the second word of `show` |
| Gauges and bars | `client/src/interface/power.rs` and `actionbar.rs` |

`node tools/balance.mjs` plays every path and prints a table. `node tools/delve.mjs` sends whole parties through Tollgrave. `node tools/gallery.mjs art-dawnstrike fight-hornet guide41` takes pictures of an ability, a path in a fight and a spellbook.

**Heroes from before 0.13.0** keep their level, items and money, and know every lesson up to their level. A Stormstrider becomes a Fletcher. Somebody who was a Timekeeper, a Kitekeeper or a Nightwatch may walk into any other class once, because their old job no longer exists in their own.
