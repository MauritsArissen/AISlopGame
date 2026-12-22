# Everchime v0.10.0

A native Windows x64 multiplayer RPG. You need a Vulkan or DirectX 12 graphics driver. All models, music and game assets are in the executable.

## Combat attributes

Open your bags and hover over the attributes beneath your character for physical damage, spell power, healing power, critical chance and mana. Comparing gear includes set bonuses.

Strength adds one physical damage per point. Two Agility add one physical damage, and each point of Agility adds 0.45 percentage points to critical chance. Intellect adds one spell power, 1.25 healing power before rounding and four maximum mana. Basic attacks cost four mana. You recover 14 mana a second at rest and three in combat before talents and food.

## Choose a realm

**Play online with friends** by saving [Everchime.exe](https://mmorpg.mauritsa.nl/) to a writable personal folder and opening it. The game connects to `server.mauritsa.nl` over QUIC on UDP 8788. If UDP is blocked, it can use secure WebSockets on port 443. Look for **QUIC** or **WSS** on the login screen and below the minimap. You can also use `client/Everchime.exe` from the ZIP. If your friends are playing online, launch the EXE directly so you all enter the same realm.

**Play on this PC** by fully extracting the ZIP and double-clicking **Play Everchime.bat**. It starts the native game and a separate loopback realm with the included Node runtime. No installation is needed. Press Enter in the console or close the game to stop both. Closing the console also stops both processes. For a second client on the same PC, open a terminal in this folder and run `.\client\Everchime.exe --local PORT` with the port shown by the launcher. Create a different account for each player.

The batch launcher runs a private world. Starting it on two PCs creates two independent realms. Send friends the clean ZIP or public executable, keeping local data private. Use a separate standalone copy for online updates to keep the ZIP client matched to its bundled server.

## Getting started

1. Choose **Create an account**. Use 3–24 letters, numbers or underscores starting with a letter, and a unique password of 10–128 characters. Keep it safe. The game has no password reset or email recovery.
2. Select your class and appearance. Pick a preset and adjust it with 24 hairstyles, 11 facial hair choices, 12 face details and separate colour palettes. Drag the preview to see the back. Pick a hero name of 3–16 letters or digits starting with a letter. Press **Enter world**. Each account holds up to eight heroes.
3. Your tunic, trousers and shoes give no stats. Press **B** and right-click the Initiate’s weapon to equip it. Your portrait, preview and in-world model use the gear you wear. Open **K** and click **Locate trainer** on a spell you haven't learned. Talk to your trainer with **F** to learn two more spells for free.
4. Keeper Orrin is on your left as you enter Bell Square. Press **F**, accept his quest and walk beneath the great bell to Hunt Captain Ida at the Wolf Gate. Finish the conversation and accept her wolf hunt. Hold **1** after selecting a wolf with **Tab**. Move around trunks and buildings if they block your spell. Approach a sparkling body and right-click or press **F** to collect loot.
5. Equip the gloves from your first quest reward with **B**. Find Nesta under the market awning for provisions, bags and vault access. Visit Tor inside Copperhand & Sons on Copper Row for equipment or smithing. You can try on gear without buying it. Hover an item to see it on your character, then select and equip it. Drag the model to rotate it.
6. Press **O** to invite another player. Up to five heroes can travel together. Nearby party members share kill credit. Everyone collects their own loot. Move clear of red boss telegraphs. Return to your trainer at level 7 to learn the heroic skill bound to **G**.

**Lost in Bellhaven?** Press **M** and pick a name from the directory. You can also stop a [resident on an errand](0.9.1.md) with **F** or a right-click. Under **Ask for directions**, choose **My class trainer** to mark your teacher, or ask about a place on their route. Right-click on the map to clear the pin. The great bell sounds every in-game hour.

**Fishing in town** is easiest from the landing just north of the west bridge. Stop on the open edge of the boards and right-click the ripples. Walk around the drying net to board the boat. For [Thimble’s story](0.9.2.md), start with Mira Wren at the map stall.

## Controls

| Key | Action |
| --- | --- |
| WASD, Q / E, Space, Z, V | Move, rotate, jump, toggle autorun, toggle walk or run |
| Drag either mouse button, wheel | Orbit the camera with the pointer hidden. Release to return it to its original position. Scroll to zoom. |
| F or right-click | Interact with a nearby NPC, waystone, landmark, resource or lootable body |
| F while working | Try for a bonus as the marker crosses the green section |
| Tab / Shift + Tab | Cycle enemies |
| Left-click, F1 through F5 | Select a target, yourself or a party member |
| Right-click an enemy, T | Start or toggle repeated basic attacks |
| 1 through 9 | Your saved action bar. Hold a direct attack to repeat it. |
| Ground spell shortcut | Aim after learning and binding the spell. Left-click to place it. Right-click or Escape cancels. |
| G | Heroic ability once trained at level 7, even if you moved its shortcut |
| R, H | Ride or dismount, recall to your chosen inn or Bellhaven |
| C, B, J | Character, bags, quests |
| K, N | Spellbook, talents |
| I, P, U | Item guide, professions, guild orders and collection |
| O, M | Party, map |
| Enter | Chat. Use /p for party, /s for local, /world for everyone and /w Name message or /r message for whispers |
| Escape | Cancel, close a panel, clear a target or open settings |
| F10, F11, F12 | Hide or restore the interface, toggle fullscreen, save a photo |

**Taking a photo** works with the interface visible or hidden. F12 saves the 3D view as a PNG in the `Pictures/Everchime` folder under your home directory. It leaves out names, chat and the HUD. Choose High or Ultra in the graphics menu for the full window resolution. You can still move, jump, zoom and orbit with the HUD hidden. Press Escape to bring it back. The world keeps running.

## Set up your bar

Shadehands earn up to three keys on each enemy. Get behind a foe for two keys with Latchpick, then spend three with Fox Mask to stagger them and recover mana. Talk to Pip Softlock for lessons.

Tidecallers build up to three tides. Target a party member for Pearl Diver or use it without a friendly target to heal yourself. At full tide the heal also clears bleeding. Ora Seawick teaches Silver Run to build tide from a pack.

Forgehearts draw extra threat. Use Rivet Driver to build heat and Bank the Fire to spend it on a barrier. Taking hits behind it restores heat. Learn Tow Chain from Rusk Kilnborn to bring a foe back to you.

Open **K** and drag spells onto keys **1–9**. Open **B** to drag usable items or gear from your bag. Drag one key onto another to swap them. Right-click a slot to clear it. Empty consumable stacks keep their shortcut for the next refill. Each hero saves a separate layout. **R** and **H** always stay available for your mount and Hearthstone.

The bar starts with two spells. Learn the other eight from your trainer in Bellhaven. Two lessons are free at level 1. Later lessons open at levels 2, 3, 4, 5, 7 and 8. They cost three copper per required level. Learning a spell leaves your shortcuts alone. Drag the new spell onto a key to use it. If you played before 0.4.0, your equipment and talents carry over. Visit your trainer for the extra spells, including those you previously received automatically.

Each hero has [two specializations](0.8.0.md). Pick one in the class guide or press **N** and click the other path outside combat. Each gets one talent point per level from level 2. Invest two points in a talent to unlock its child. Refund points for the active build free of charge. Switching ends active personal spells. Both builds share equipment, shortcuts, spell ranks and cooldowns.

Every spell has three paid upgrades. At level 4 your first attack and your ground spell can reach rank II. Right-click a learned skill in **K** to find your trainer. An upgrade takes effect on all your shortcuts immediately. The trainer shows the price and the spellbook shows how the numbers change.

A Stormstrider catches Tailwind by shooting Skyneedle while running. Try Forked Sky before the wind dies down or use a snare to set up a stationary shot. A Kitekeeper uses the same wind to send their healing kite to a second ally.

## Choose a target

Select an enemy by clicking it or pressing **Tab**. Direct attacks stop when that target dies. You can tap your next spell in the last 240 ms of recovery. Its icon gets a blue border until the realm is ready. Changing targets or pressing Escape cancels a queued cast. To hit a group, place your circle on visible ground in range. The realm checks walls and obstacles for every affected creature. A red circle means you need a clearer angle or a closer position.

| Class | Trainer | Try this after a free lesson |
| --- | --- | --- |
| Sunwarden | Sir Auden | Use **Solar Kiln** to build radiance on clustered enemies, then spend it with Gilded Verdict. |
| Riftweaver | Sable Starling | Let **Astral Well** build three stars before shattering them with Prism Break. |
| Thornkeeper | Rowan Softstep | Cast **Bramblebed** under your frontline so the pulses heal allies while hurting enemies. |
| Stormstrider | Linnet Gale | Put a **Stormglass Mine** in a pursuer’s path. Its blast roots enemies and charges Forked Sky. |

## Reading a boss attack

A boss alternates a signature move with a familiar attack. The countdown above your bar appears when you are in danger. Move sideways out of a lane. A ring leaves its center safe. Several circles can target different people at once. The marks stay where they appeared, so move away from them before impact. When **Jump now** appears, a well-timed jump can also clear that attack. Interrupting a wind-up stops it for the whole party.

## Party, chat and HUD

Right-click a player frame to invite, whisper or inspect equipment. Click a name in chat to address that player. **/r** replies to the last player who whispered you. **/invite Name** and **/leave** work anywhere in the realm. Hover the icons under a frame to see active effects. Party buffs appear under each member.

Drag windows by the title bar. Right-click a unit frame and choose **Move frames**, or choose **Edit frames** in the Escape menu. Moving any highlighted frame moves the whole group. Choose **Unlink frames** to place player, target and party separately. The party list stays together. Choose **Lock frames** when done. The menu also has **Reset positions** and **HUD size** for high-resolution and ultrawide displays.

## Find a place to stay

Walk through the doors of houses, workshops, inns and the two great halls. In Bellhaven, look for **Min Nutmeg** at the Tin Cup, northwest of the square. Take **Eight Seats for One** to learn trades while preparing breakfast for a giant. Stand still in an inn for eight seconds to earn **Well rested**. It grants 25% more experience from enemies for 15 minutes.

Choose **Set home** at any innkeeper for free. **H** brings you back there outside combat and you revive there after death. Right-click the Hearthstone on your bar to mark home. Choose **Unbind** at your current inn to restore Bellhaven. **Inn mirror** lets you preview a change of appearance. Confirming a new look costs eight copper. You can hide your helmet for free in **C** and keep its stats.

## Crossing the continent

In Bellhaven, **M** opens the [town directory](../snapshots/0.9.0/townmap.png). Choose **Schools** to find your own trainer at the top of the list. Click the row or its numbered marker for a trail through the streets to the trainer. The **Trades** tab works the same way. Right-click on the map to clear the pin. For an optional [tour](0.9.0.md), talk to Mira Wren at the blue and white stall and accept **You Are Here**.

Click **World atlas** in town, or press **M** outside town to open the [atlas](../snapshots/0.7.0/atlas.png). Bellhaven is on the southeastern plain. Scroll at a point to zoom in, drag to pan, click a destination for a trail and right-click to clear it. Follow the road west past Pennywick and Honeycross to enter Morrowwood.

- The west road past Thornweald crosses the Redfen hills on the way to Crownfast. From Crownfast, take the west gate toward Highchord Abbey and the glacier or leave by the south gate for the Brass Downs.
- Nella Mossbell in Wrenwood starts **The Second Captain**. Cross Northwind Viaduct and follow the coast to Northlight.
- Velvet Paws in Foxrun starts **The Long Way Round**. Ride north, take the fork east over the Lionway and follow the wells through the desert.

Discover each waystone in person. Inns bind your Hearthstone. Returners from releases before 0.7.0 arrive near their former settlement on the new map.

## The High Roads

Each story starts in a capital. Look for its first quest, track it in **J** and follow the trail. Activate the new waystone as you enter town. The three routes have overlapping levels, so you can switch between stories while training for the final hunts.

| Levels | Where to start | First quest | Destination |
| --- | --- | --- | --- |
| 11–14 | Clovis Parch in the Crownfast library | A Borrowed Minute | Sister Alto at Highchord Abbey |
| 12–16 | Fern Half-light in the Thornweald apothecary | A Very Large Patient | Nella Mossbell in Wrenwood |
| 14–18 | Nadim Noon in the Sunsilk observatory | Rain on Credit | Attar Brass at the Brass Well |

When a red fan opens, step behind the caster. A red ring leaves the centre open. Below half health the three new bosses can cast again straight away. **The Unringing** and **The Thirst of Kings** can turn before the second fan. **Harrow** strikes the centre after the ring, so step out or interrupt the second cast.

## Beyond Bellhaven

Track a story in **J**. The gold trail follows your objective. On the map, scroll to zoom, drag to pan, click to mark a destination and right-click to clear it. A pin takes priority and paints an aqua trail. Use **Hide trail** for a clear map. Discover a waystone with **F** before traveling to it from another. Learn Chestnut Reins from the bags after buying them or helping Lark. Use **Space** to jump fences or land on a barrel or bench. Time a jump to clear a Raking Rush as it lands.

Loot before the enemy respawns. Hover a body to see how much time remains. Coins and quest finds fit even when your bags are full. Other items stay on the body while you make room. Signed quills, letters and the other quest finds go into the journal when you loot them.

| Destination | Contact | Story |
| --- | --- | --- |
| Pennywick | Mott Halfpenny | Investigate why a goose won the election. |
| The Rookery | Piper Flint | Help the postmistress recover mail from aspiring couriers. |
| Westwatch | Corporal Dell | Decode a very expensive request for furniture. |
| Kettletop | Brass Tallow | Track down a kettle that affects the weather. |
| Mosswake | Rush Fen | Catch the moths that keep tailoring the laundry. |
| Reedwake · 7 | Kit Kipper | Put a shipwrecked orchestra back together. |
| Crownfast · 11 | Rosamund Vale | Find out who led the royal hunt through the orchard. |
| Crownfast · 11 | Clovis Parch | Climb both sides of the south gate to investigate the watch payroll. |
| Foxrun · 12 | Velvet Paws | Represent the foxes in a naming dispute. |
| Thornweald · 12 | Marlow Stave | Find a lost cuckoo and coax an old tree to sleep. |
| Thornweald · 12 | Pip Whittle | Visit the shrike nests above the town. |
| Sunsilk · 14 | Zuri Sunchaser | Follow the trail of an impossible water bill. |
| Sunsilk · 14 | Rima Saffron | Turn the tea garden telescope on a very small moon. |
| Lionglass · 15 | Jax Copperpin | Bring night back to the outdoor theatre. |

Numbers in the first column are suggested levels for the new stories. The current level cap is 18.

## From raw materials to a finished order

**I** opens the item guide. Search for a name, choose a result and use **Sources** to locate a merchant, camp or gathering spot. **Uses** shows what an ingredient can become. **Try on** previews gear, including complete sets. Wearing two, four or six pieces of one set activates its bonuses. Your actual equipment stays unchanged until you equip it in your bags.

The reagent roll holds raw materials and crafted parts separately from your backpack. Use **Sell junk** at a shop to sell the vendor scraps while keeping usable materials. The journal tracks quest finds separately. One meal, one elixir and one treatment can be active together.

Open **P** to browse recipes. Click an ingredient to see its source or open a recipe for it. Collect herbs, mine ore, catch fish, cut wood and excavate relics. Craft beside someone with the matching trade. Shift-click the craft button to make up to five batches. Press **F** once in the green section of each job for a bonus. A normal job still succeeds if you miss. Move or press Escape with the panel closed to stop work.

Try your first guild order in Bellhaven.

1. Open **U**, select **Woodworking** and find the **Little Bench Plane**. Cut four Honeyleaf Oaks. Use **P** to turn the first log into boards at Edwin Elm’s bench. At Woodworking rank 2, combine two boards and one Bell Bronze to make the plane. Smelt two Sun Copper at Tor’s forge, or buy the bronze from Beau Brass if you have spare copper.
2. Use the plane from your bag to keep it permanently. Turn the remaining logs into boards. A perfect result or three regular jobs will earn a **Silken Shaving**.
3. Mark Wren Little in **U** and buy a Thick Pelt and Fiddlehead Polish from her for 15 copper total. At Woodworking rank 3, combine both with the shaving and two boards to make **Galloping Gert**. Bring it to Wren for 136 copper and a guild seal.
4. Open **U → Collection** to summon Thimble. Each new order unlocks a companion. Repeat orders pay copper and experience. At 3, 6, 9 and 12 different seals, equip new riding looks, ending with Nightbloom. Learn Chestnut Reins before riding.

Traveling merchants have envelope markers on the minimap. They pause when you talk to them and pay extra for a requested material.

## Saving your character

The server saves every five seconds and at normal disconnect. A local world stores saves in `data/everchime.sqlite`. Stop both processes and back up the entire data directory before changing local versions. Your public characters live on the public server. An older hero can be claimed once using its return key if the same realm retained the original database.

## Updates

You download the game once. The online client checks `server.mauritsa.nl` for newer versions. After a server upgrade, the old game disconnects and retrieves the required newer version from that server. It accepts only a release manifest signed by the Everchime release key, checks the download's size and SHA-256 digest, validates the package and relaunches. Sign in again. The local launcher stays on its paired version. A read-only folder or network outage can prevent an update. Retry later in a writable folder or download the current game from [mmorpg.mauritsa.nl](https://mmorpg.mauritsa.nl/). Windows builds are unsigned.

For the host, see [the Linux deployment guide](../deploy/README.md).
