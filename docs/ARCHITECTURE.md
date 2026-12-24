# Everchime architecture

## Processes and data ownership

| Component | Responsibility |
| --- | --- |
| `client/src/platform` | Native window, focus, input translation, timing and presentation |
| `client/src/net` | QUIC worker, WebSocket fallback, bounded channels and ordered state replication |
| `client/src/game` | Input prediction, interpolation, targets, journal and cached state |
| `client/src/render` | GPU device, render passes, shadows, terrain, animated effects and interface painter |
| `client/src/actors` | Rig poses, equipment meshes and appearance shared across the world and portraits |
| `client/src/interface` | Account screens, HUD, map, bags, merchants, quests, social panels and update progress |
| `client/src/audio` | Vorbis bank, spatial cues, transitions and stereo mixing |
| `crates/wire` | ALPN, connection setup, packet limits and binary motion format |
| `crates/gateway` | Rust QUIC listener, certificate management, connection lifecycle and public reachability check |
| `crates/update` | Version comparison, signed release manifest lookup, verified staging and process replacement |
| `server/index.mjs` | Simulation clock, session setup, gateway lifecycle, private health and optional WebSocket listener |
| `server/simulation` | Authoritative movement, combat, professions, items, waystones, quests and parties |
| `server/storage` | SQLite accounts, ownership, characters and reconnect grants |
| `server/transport` | Account protocol, gateway pipe, movement datagrams, WebSocket framing and per-player changes |
| `shared` | Versioned classes, story, appearance and replication fields |
| `shared/kits` | Abilities, talents and suggested builds of each class |
| `shared/world` | Terrain, towns, interior plans, obstacle volumes, ecology and resource sites |
| `shared/catalog` | Item definitions, recipes, equipment sets, guild orders and collection rewards |
| `tools/art` and `tools/audio` | Art compilation and development-only sound authoring |
| `deploy` | nginx sample, systemd unit, SSH installer and SQLite startup backup |

The realm owns inventory, money, stats, focus costs, timers and position. The client sends intent and predicts movement locally. The launcher owns the game and realm. The realm owns the gateway. Each child watches its parent’s pipe so closing the launcher also ends the private session.

## Game transport

The standalone client connects to `server.mauritsa.nl` over UDP 8788 using [QUIC](https://www.rfc-editor.org/rfc/rfc9000.html), with TLS certificate verification and ALPN `everchime/1`. The client and gateway use Quinn. A loopback session pins a certificate generated at launch. On Linux the gateway reads its chain and private key from systemd credentials. The gateway communicates with Node through length-prefixed pipe messages. It assigns each connection an ID and provides the peer address.

- One ordered bidirectional stream carries the greeting, login, world deltas, casts, inventory, party messages, chat and version notices. Payloads are length-prefixed JSON. Stop and jump edges also use this path.
- [QUIC datagrams](https://www.rfc-editor.org/rfc/rfc9221.html) carry running input and authoritative position samples. The input payload is 23–47 bytes with up to five recent steps. The reply is 40 bytes. The two codecs are in `crates/wire/src/motion.rs` and `server/transport/motion.mjs`. These sizes exclude network and QUIC overhead.
- A failed initial QUIC connection allows an encrypted WebSocket connection to `/play` through nginx on TCP 443. The client chooses a route before sending credentials. The same account checks, simulation and persistence apply. The private TCP listener also exposes `/health`. It can serve only health when `EVERCHIME_FALLBACK=0`. Keep the fallback enabled during upgrades from 0.2.0.

### Facing and steering

Where a hero looks and where they walk are separate. `controller.rs` turns keys and mouse buttons into an axis seen from the hero, a turning rate and `steer`, which is set while the right button leads. `client/src/game/movement.rs` keeps the facing and rotates the axis into world space. A step carries the direction of travel and the facing in the fields that `motion.rs` and `motion.mjs` already had. The realm slows a step to `backpedal` when it leads away from the facing, so looking the other way never helps. Turning on the spot sends at most ten messages a second. The client takes a facing from the realm only when it differs from the last one it reported, as after a warp or a turn towards an anvil. `stride.rs` reads the same difference to choose between running, sidestepping and backing up.

### Nearby state

`server/simulation/visibility.mjs` groups players in 24 m cells at each simulation pass. Dormant camps wake within 65 m plus the edge of the cells. Returning enemies, scheduled attacks, health and corpse timers still advance. The broadcast pass indexes observers again and tests the exact 58 m radius before sending creature data. It shares ordinary fields while preserving per-player marks and loot rights. `tests/proximity.test.mjs` checks the result against full distance scans.

`shared/protocol.mjs` fixes the order of the 30 public actor fields. Append new fields and update both the Rust decoder and JavaScript tests. The last three fields describe the active companion, mount appearance and customization choices. `client/src/game/company.rs` follows a trail of positions through doorways. A companion is cosmetic. A combat summon has its own server state.

### Creatures and threat

`shared/world/tempers.mjs` says what a creature is like: neutral or not, which clan it belongs to, how far its call carries, whether it runs for help or walks a round, and its speed in a chase. The art compiler hands the neutral types to the client for the colours of names and dots.

`think` in `server/simulation/combat.mjs` runs a creature. Its parts are in three files. `senses.mjs` decides who it notices, whom it calls, when it panics and what it does all day. `threat.mjs` owns the list in `a.threat`: `rile` adds to it, `soothe` takes some away, `choose` strikes off whoever is gone and picks the target, and `standing` is the number each player gets to see. A combat pet is on the list under its own ID, `w` and the ID of its hero. `navigation.mjs` walks.

A fight begins at `a.anchor`, the place where the creature stood. The leash is measured from there and it returns to there. `a.heat` is the last time either side landed a blow, which stretches the leash. A named beast follows further than others, and tells everybody it hates before it gives up. A creature with `returning` set refuses damage, control and threat.

`realm.fray` lists every creature that is in a fight, once per pass. Field 13 of a creature packet holds the reader's own `standing`. Field 12 has bits for slowed, weakened, immune, fleeing and returning.

Run `node tools/hunt.mjs 5` after a change. It sends every path out alone against camps of that level and prints how it went. `node tools/delve.mjs` does the same for a party in Tollgrave. `tests/aggro.test.mjs` covers each rule.

## Abilities and equipment

Each file in `shared/kits` describes one class: the abilities every path learns, two or three paths with lessons, a resource and four rows of keys each, a class tree, a tree per path and a suggested order. Every number has a name and a kind, such as `d` for damage or `t` for seconds. The sentence in the spellbook, the talents that change the number and the realm that applies it all read that one value. `shared/spellbook.mjs` builds the paths from these files and checks them on load. A spell ID is its place in the book of its path: shared lessons first, then the lessons of the path, then the two abilities that talents add. `arsenal` lists every ability once, and its position travels in effect packets.

`talents` holds one rank per node of the active path. A tree has three talents to a row and no links. `open` decides whether a node can be bought, `sound` checks a complete tree and `allowance` splits the points between the class and the path. The realm accepts or refuses a whole tree at once. `muster` resolves talents into the numbers a hero fights with, and `summary` sends the owner live costs and finished sentences. Only `spec` is part of the public roster. Builds and bars stay private.

Fractures, Burns and Stings lie on the enemy and are counted per hero. Every other resource belongs to the hero. `shared/guises.mjs` names the bodies that nobody meets in the wild: the shapes a hero can take and whoever answers a call. `server/simulation/helpers.mjs` moves those helpers, and each has its own place on a threat list.

`server/simulation/arts.mjs` takes a key press to its effect. It checks training, target, range, sight, cost and recovery, then runs the cast bar, the channel or the instant. A step breaks a cast unless the spell allows it. The step already in flight when the spell began does not. `server/simulation/kits` holds what each ability does, one file per class. Everything goes through the verbs of `impact.mjs`, which resolves armor, critical hits, shields, threat, healing and rewards. `buffs.mjs` keeps boons, stacks and marks. A lasting effect keeps the talents it was cast with and reads its hero’s current power each time it works. Switching paths clears pending effects and companions, retains recoveries and exchanges the two saved builds.

`tools/balance.mjs` plays each path against a dummy and a wounded party and prints a table. `node tools/balance.mjs siege 7` shows how long each path stands alone against a strong foe. `tools/delve.mjs` sends one to five heroes through Tollgrave. All of them play like people: `hands` sets how late a new, usual or practised player moves out of danger, how often they miss it and how long they wait between keys, and `wardrobe` dresses them in quest rewards, some finds or the best there is. `tools/bout.mjs` sets them against the named beasts of the open country. `tools/weigh.mjs` runs many dungeon parties or hunts at once on a few threads. `tests/combat.test.mjs` holds the results to a range. Run them after changing a number, with new players in quest rewards first.

The bars hold 48 references to spells or items: the main row, the row above it, the side bar and the row that replaces the first in another shape. Mount and Hearthstone have fixed controls. Trainers validate class, distance, line of sight, level, combat state and payment. A lesson that is already known is never sold twice. A direct attack requires an explicit living enemy. A ground cast sends coordinates. The realm checks range and visibility and publishes its location and lifetime to nearby players.

`server/simulation/heritage.mjs` brings an older record up to date when an account signs in. It gives a hero every lesson up to their level, lays out the bar of their path, keeps the potions on it and leaves the talent points unspent. Somebody whose old path has no successor gets `crossroads`, which `enroll` in `loadout.mjs` trades for a place in another class, once. `retired` in `shared/classes.mjs` names the class and path that take in heroes of a closed school. Raise `school` when a later release replaces the abilities again.

New heroes wear three zero-stat clothing items. Starter weapons and two upgrades live in their bags. Existing heroes keep their gear. The realm normalizes saved bars and talent ranks on login. A shortcut to an empty stack remains valid for the next refill. Saves from 0.3.0 have no learned list. The first login keeps the first two spells, discards untrained bindings and preserves custom item bindings. Characters displaced by a new building or cliff return to nearby open ground.

The appearance choices in `shared/appearance.mjs` are stable indices. An older save gets its original class and body preset. The server validates each index before storing it. `inns.mjs` checks the host, room, line of sight, combat state and fee for changes. Lodging stores an innkeeper ID. At recall or revival the realm resolves that host to a safe floor position, defaulting to Bellhaven. Helmet visibility is cosmetic and independent of the equipped slot.

`shared/catalog/vestments.mjs` derives bonuses from the actual occupied slots. The compiler exports the same thresholds to the item guide for comparison previews. Sources come from the same merchant stock, encounter drops, quest flags and recipe tables used by the realm. The guide links a component to its uses and chooses a nearby reachable source. Its previews and pins cannot change inventory or attributes.

## Professions and orders

`server/simulation/professions.mjs` starts a timed job after checking range, line of sight and requirements. One optional technique input is judged against server time. Public work data contains the site index, duration and start time. An index above the last gatherable addresses an NPC in the static table. The owner also sees the timing window, result and batch count. Movement and combat cancel work. Before awarding each batch the realm checks the station, rank, ingredients and resulting bag capacity again. `inventory.mjs` performs the full exchange in a copy. Materials use the reagent roll.

`guilds.mjs` persists a permanent tool per trade and a count toward the next bonus material. The customer validates the item and deducts it before paying. Delivery counts determine seals and riding rewards. The server rechecks unlocked appearance IDs at login. A recipe chain should be reachable from an ordinary starter inventory. The first woodworking order in `tests/guilds.test.mjs` uses that restriction.

## Encounters and rewards

`server/simulation/navigation.mjs` walks directly on open ground. A blocked chase searches a bounded set of nearby cells. A short list of turns records a return route to camp. `encounters.mjs` freezes attack coordinates at wind-up. Each attack carries duration, radius, remaining time and whether it can be jumped. A straight lane has an axis, a ring has an inner radius and a volley has additional centers. `client/src/render/effects/telegraph.rs` draws those shapes over the terrain. The HUD uses the predicted local position to warn about the next impact. The server decides hits from the current position, cover and height.

A death awards experience and kill objectives immediately. `loot.mjs` rolls one private parcel per eligible character. A claim references the body and its death serial. The server checks ownership, range, line of sight and that the creature has not respawned. Items that do not fit remain on the body. A quest find advances its own journal objective. Parcels expire at respawn or logout and stay out of public state and character saves.

## Tollgrave

`server/simulation/stage.mjs` holds what the open world and a dungeon have in common: players, creatures, effects and packets. `Realm` is one stage and each `Delve` in `delve.mjs` is another, so a spell or a creature never reaches across. A hero's `delve` says which copy they are in. Peers from other copies stay in the party list and the chat, and the client does not draw them.

All copies share one place in the world, the rectangle in `shared/world/tollgrave.mjs`, which has halls, passages, walls, gates, packs and wardens as plain shapes. Ground height, collision, sight, the sculptor in `tools/art/world/vault.mjs`, `client/src/terrain/vault.rs` and both maps read that plan. Closed gates are a bit mask that belongs to a copy. A hero carries it as `barred`, and the client receives it in `me.delve.gates`.

`strength` in `delve.mjs` sets the health and damage of everything below. `growth` holds both for one hero to five, and no copy admits a sixth. A company without a tank or without a healer is struck less hard (`relief`), one that deals little damage meets less health, and each level below eight takes some of both away. A copy grows as soon as somebody enters and shrinks only when nobody is fighting. Each time everybody is down at once, `learn` adds a stack of Second Peal, up to five: more damage and healing, and less damage taken, until they leave. Its `crew` is the number of heroes that are really there, so a warden never asks for more hands than that.

A copy belongs to a `company` from `social.mjs`: the party, or the hero alone. A hero who joins a party brings a copy along unless the party has one. Whoever remains when a party breaks up keeps its copy, and a hero who signs in again finds their own. It disappears ten minutes after the last hero left, or within seconds when the bell has been silenced or everybody has found another company. A hero saved below wakes at the lych gate.

`wardens.mjs` holds a score for each warden: moments on a clock that repeats. What they do to the floor is a hazard in `hazards.mjs`, a shape with a clock in realm seconds. The client receives the same numbers in `me.hazards`. `client/src/game/perils.rs` turns them into advice and `client/src/render/effects/perils.rs` draws them, so what you see is where it hurts. Nothing in the vault receives daylight. `Sky::below` is almost black and the lamps, hazards and a faint light around the hero do the rest.

`Gloom` in `client/src/render/sky.rs` gives each hall its own air: the colour of the dark, how much mist lies on the floor, how much dust hangs around a lamp and how wet the stones are. `Weather::descend` eases from one hall to the next. `cellar` in `finish.wgsl` paints the mist and the halos in the pass that draws sunbeams in the world above. `openings` in the shared plan lists the cracks in the vaulting. The sculptor breaks the stone there, and `ambience.rs` lets the moonlight fall to the same spot on the floor.

A warden moves through `client/src/actors/wardens.rs`. `client/src/game/cues.rs` turns the hazards and casts from the realm into a named deed with a clock, and each deed is a short list of poses with a weight. Hands and feet are placed in the space of the body, and the limbs are solved to reach them. A blow therefore lands when its hazard does.

`tests/delve.test.mjs` covers the door, the copies, companies of one to five, packs, scaling, gates, every hazard, all three scores, the intermission, defeat and loot.

## Game masters

The role is a row in the `staff` table and `server/staff.mjs` is the only way to write one. `session.mjs` looks it up for every `staff` message and passes the typed line to `server/simulation/moderation.mjs`, which holds each command with its arguments. A command answers with a sentence, refuses with a reason, and is written to `staff_log` once it has done something. Mutes and bans live in `sanctions` and belong to the account, not the hero.

The commands and places are sent to a game master in the `entered` message and to nobody else. `client/src/interface/prompt.rs` completes a line from that list, the item catalog and the players online. `EVERCHIME_STAFF=everyone` opens the commands to all in a private game. A realm that runs with `EVERCHIME_QUIC=required` ignores it.

## Windows

`Hud::covers` names the panels that take over the screen: the map, the menu, the spellbook and the item guide. Every other panel is a window over the running game and leaves keys and mouse to the hero outside its frame.

The interface is drawn on a canvas in points. `layout::scale` decides how many pixels a point takes. It follows the display and the scaling of Windows, multiplied by the size somebody chose, and always leaves a canvas of at least 1200 by 675 points. Every window has to fit on that smallest canvas. Ask `layout::side`, `layout::middle` and `layout::room` for a place instead of writing coordinates, and put `EVERCHIME_GALLERY_DISPLAY=1366x768` or `3840x2160@150` in front of a gallery run to see a window on another display. The number after the `@` is the chosen size in percent.

`window.rs` holds the furniture: `Hud::shell` opens a window with its rail, emblem and close button and returns the free room inside. Tabs, cards, ticks, sliders, scroll bars, sections and parchment come from there too. Text lists scroll through `Ink::scroll`, long stories through `lay` and `lift`. `skin.rs` loads the painted pieces from `client/assets/interface` with the sizes that `tools/art/cutout.py` prints.

`layout.rs` stores window positions as fractions of the free space, so a smaller monitor cannot strand one. Raise `DESIGN` in `options.rs` when windows get another shape, and the places saved for the old one are forgotten. The bag in `satchel.rs` is not a panel. It stays open next to a merchant, a vault or the character sheet, and a right-click means whatever fits that company.

## World and art

The offline compiler runs from `client/build.rs` with Node. It samples the heightfield, creates the map, writes mesh and rig data and packs assets. A release embeds the finished pack. Runtime drawing and interaction use Rust. The server and art compiler consume the same roads, bridge decks, village foundations, resource points and obstacle dimensions. The server checks terrain and obstacle prisms for line of sight. The camera can fade foreground props independently of those gameplay checks.

Regions follow waterways, passes and irregular ridgelines. The renderer and simulation use the same heightfield triangles and curved bridge deck. `tools/art/world/trails.mjs` builds an eight-way graph of reversible steps. The map searches it in small batches, favors roads, and recomputes when a player goes off course. Following the path is always manual. Postal merchants use a separate set of authored roads. The server advances their shared positions and replicates only nearby stops and motion.

The world uses metres, with positive Z pointing south. `shared/world/geography.mjs` defines the rectangular bounds and converts chart marks to world coordinates. `atlas.mjs` holds settlement and landmark anchors. `coasts.mjs` and `waterways.mjs` define the distance fields. `highlands.mjs` adds ridges. Both the bridge meshes and server collision follow the same local axes and arch profiles. Set a new map revision and add a migration in `character.mjs` when old player coordinates would become unsafe.

Terrain vertices use signed 16-bit heights in units of 1/128 metre and four bytes of surface data. Both sides interpolate the same two triangles per square. The travel chart fills outward from the starter square, retaining only reciprocal links. Long routes use the 12 metre graph in `terrain/trails/guides.rs` to estimate the distance around mountains and sounds. Each actual step still follows the walkable metre graph.

World geometry is partitioned into 24 metre tiles. The client keeps reusable rings of near and far ground buffers, with a matching edge vertex every metre. Grass is generated deterministically near the camera. The renderer chooses foliage detail by distance and quality. Instances reference a joint palette. The same face and slot selections feed world poses, party portraits and the rotating preview. Preview state is temporary until the realm validates an equipment change.

### Towns and buildings

`shared/world/bellhaven/layout.mjs` defines the houses, streets and workplace addresses of the starting town. Every front door faces local +Z. One unit of yaw is a quarter turn and a house can use any fraction of a turn. `shared/world/plan.mjs` gives art, rooms, server collision and roofs the same basis. Cardinal footprints keep their cheap axis-aligned checks. For a rotated footprint, index its outer bounds, then transform the query into local space for the actual test. The client receives the same sine and cosine pair for wall tests, camera cutaways and indoor lighting.

`shared/world/rooms.mjs` transforms local furniture placements and wall spans with the door. Actor positions, gathering stations and the compiler use those coordinates. `streets.mjs` connects porches to existing roads. The stair and upper-floor surfaces in `terraces.mjs` are mirrored in `client/src/terrain.rs` so prediction and the server agree between terrain samples. The ceiling and each wall have their own draw visibility. Camera occlusion never removes a gameplay obstacle. The lighting pass ranks nearby lamps and fires and limits their influence across room boundaries.

`shared/world/bellhaven/interiors.mjs` stores the room plans and the furniture dimensions. The art compiler builds the furnishings separately from the wall treatments. For distant closed rooms the client transforms the camera and each mesh’s bounds to door space and tests both jambs. Keep every object that could peek out, including the edges. Close orbit cutaways bypass this test. Gameplay interaction always uses the world collision and sight checks.

`shared/world/bellhaven/walkers.mjs` maps delivery stops to door positions. `server/simulation/post.mjs` advances the local rounds and postal routes separately. Both send nearby positions in the existing post stream. A local guide has direction links and no postal inventory. Use the same ID for the route, appearance and direction target. The belfry and its spatial sound use the interpolated realm clock. The client discards missed strikes after a pause.

`shared/world/bellhaven/quay.mjs` defines the landing in metres from the fishing edge. Platforms carry the surface to both simulations and the navigation grid. The art, the inked map and the boarding check share the same deck plan. Mark clues that already have a physical model as embedded, so the exporter leaves out the generic stone plinth. Street props use local terrain instances. A mesh key must include every input that changes its shape or material. Position, yaw and uniform scale belong to the instance.

### Yards, lairs and the people around them

`shared/world/outbuildings.mjs` lists what stands between the houses of a settlement, with the size and the solid parts of each kind. `lairs.mjs` does the same for places out in the country and names who lives there. A part is a box in the building's own space with a width, a depth, a height, an optional turn and a mark for things you can see past. The sculptor, the walking grid, line of sight and the camera read the same parts. `tools/art/world/outbuildings` holds one maker per kind. A maker receives the dye and roofing of its town. Anything that turns, such as a mill sail, is a mesh of its own on an axle.

`newcomers.mjs` places a worker beside a building by its kind and its side, then steps outward until the walls leave room. `strolls.mjs` sends one neighbour per village along the roads that meet in its square. Moving a building or a road moves its people.

`livestock.mjs` keeps farm animals, pets, ducks and deer on clear ground. They are scenery. The realm neither simulates nor sends them. `client/src/actors/flock.rs` derives each walk from the realm clock, so everyone sees the same cow in the same place, and shies away from the people it can see.

### Creatures

`shared/world/ecology.mjs`, `wilds.mjs` and `roamers.mjs` give every creature a family. The family selects the skeleton, the gait and the attack poses, while the sculpture in `tools/art/models/wild` brings its own proportions. The compiler writes the pivots of each creature into the pack and the client reads them, so a long arm needs no number in Rust. Families 26 to 34 cover upright brutes, spiders, bears, cats, cattle, crocodiles, drakes, four-legged farm animals and pets, and birds of the yard. A creature has a full, a young and a light mesh.

### Light, air and the finished frame

The sky keeps Greenwich time. The realm sends its seconds of the UTC day in `hello`, and `client/src/game/clock.rs` counts on from there with the monotonic clock of the computer. The sun, the lamps, the town clock, its bell and the sounds of the night read `Game::clock`. Combat, hazards and wandering herds run on `realm_seconds()`, which starts at zero with the server. Keep the two apart.

`client/src/render/sky.rs` turns that hour and the province into one `Sky`: sun, moon, fill light, haze, cloud cover and colour grade. The world, the water, the cloud march and the finishing pass all read that same value, so nothing keeps a private idea of the time of day. `Weather` eases from one province to the next and settles at once after a warp.

The shaders live in `client/src/render/shaders` and `shaders.rs` joins them into modules. Painted pigments are mixed in display space, converted once by `linear()`, then lit in linear high dynamic range. `Camera` in `camera.rs` mirrors `Scene` in `shared.wgsl` field for field. Change both together.

`pipeline.rs` draws a frame in this order: cascaded shadows, solid geometry with 4x multisampling, distance, contact shadows, sunbeams, clouds, then sky, water and glows. `stage.rs` owns the images in between. The last steps gather the samples, spread the bloom, and apply exposure, grading and sharpening. Portraits use the same materials with the fixed studio light and skip the outdoor passes.

`turf.rs` plants blades of grass per 24 metre tile from the same ground pigments, keeping them off roads, floors, water and snow. Blades bend for whoever walks through and lie flat below combat markers. A new ground effect must add itself to `footprints` in `effects/mod.rs`, or tall grass will hide it.

`DETAIL` in `camera.rs` lists what each of the four graphics settings pays for. Set `EVERCHIME_PREVIEW_SHADERS` to the shader folder to let a debug build read WGSL from disk, and `WGPU_BACKEND` to `dx12` or `vulkan` to choose a driver.

### Meshes, poses and pictures

`tools/art/render/cage.mjs` validates connected surfaces before subdivision. Each animated vertex has up to four influences. `client/src/actors` builds a 30-joint pose. World and studio passes use the same poses, inverse binds and equipment visibility. The shader supports both rigid attachments and weighted vertices. `tools/art/render/packing.mjs` stores vertices as grid steps from their predecessor in byte lanes, and local triangle index deltas at 16 or 32 bits. `render/mesh/decode.rs` reverses this layout. `tools/art/blocks.mjs` compresses related models together in blocks named by their contents, `client/src/assets.rs` opens them, and `crates/update/src/content.rs` finds or downloads them. [Releasing](RELEASING.md#room-to-grow) explains why. Keep the shader, layout, pack reader and the [motion checks](art/MODELING.md) in sync.

`tools/art/render/distance.mjs` makes a light copy of every resident by joining points that share a small cell, a material, a joint and a side of the surface. All light copies stay in memory. `client/src/render/mesh/crowd.rs` unpacks the full figure on its own thread when the camera comes within 30 metres, shows it within 20 and lets it go after a while without company. Portraits and gallery pictures ask for the full figure directly.

For F12, `render/photo.rs` copies the resolved 3D colour target before compositing labels and chat. The main thread submits the copy. A single worker handles readback and PNG encoding. `node tools/native-test.mjs --capture` tests the real copy on a graphics adapter at two aspect ratios, using `tmp/photos`.

## Route and motion references

[Wowhead’s Classic leveling guide](https://www.wowhead.com/classic/guide/horde-leveling-classic-wow) describes how several settlements anchor questing in the Barrens. [Warcraft Tavern’s leveling route](https://www.warcrafttavern.com/wow-classic/guides/horde-leveling-guide/) shows how trips between them combine a road, nearby objectives and a reason to return. In Everchime, the vote takes you from the town square to the pond and back. The mayor then sends you to the watch post, where the next story starts. The Rookery leads out along the coast. Its aviary marks the return trip.

The [walk cycle notes from Monmouth University](https://animation.monmouth.edu/instruct/animation/walk-cycle/) illustrate weight transfer and the passing pose. In `client/src/actors/stride.rs`, the ankle follows a contact interval and a curved recovery. During contact it travels backward in local space as the actor travels forward. The leg solver bends the knee toward the foot, the pelvis lowers under weight, and the arms swing opposite the legs.

## Session flow

1. The server advertises its version on connection. The client must match it to register, log in, resume or enter.
2. Successful authentication returns the account roster and a short-lived reconnect token. The client holds the token in memory. A new token invalidates its predecessor.
3. Entering a hero establishes a full baseline. The server simulates at 20 Hz and sends state updates at 10 Hz. The realm builds public player changes once per broadcast. Each session encodes private and nearby state separately. The client applies ordered patches with explicit removals and a full refresh every 300 updates.
4. The realm limits movement time, applies each sequence once and sends a 20 Hz position sample to QUIC peers. The client rejects stale samples and replays inputs newer than the acknowledgement. The character and camera use the same corrected position, including the full jump and any landing on a raised surface. A warp discards old steps. Jump velocity, height above ground and obstacle support are simulated on each side. Other actors play back timestamped snapshots with a short buffer that absorbs arrival jitter. Remote jumps use their replicated vertical velocities. A changed warp counter resets the buffer immediately.
5. The realm saves every five seconds, on disconnect and on orderly shutdown. It keeps gameplay saves and account verification data in the same SQLite database. Production data never belongs in the source tree or release archives.

Each realm has one authoritative simulation, one gateway and one SQLite writer. The default cap is 64 characters. This alpha has a shared world, with no automatic sharding, failover or password recovery service.

## Version changes

The version in Cargo.toml, Cargo.lock, package.json and `shared/classes.mjs` must match. The release workflow tags that version after delivery. Build and verification happen before publication. Separate Linux jobs test and build static x86-64 and ARM64 gateway binaries. The production job checks the Windows and server assets and signs a release manifest. It then sends the game, the manifest and the server archive through a pinned SSH connection. The receiver lists the new version as the latest only after the new realm passes its health check. A public QUIC probe checks the greeting after deployment. No private key ships in the game. The VPS changes its current link after stopping the old process and checks the new health endpoint.

Online clients use a fixed download host and asset name. `https://server.mauritsa.nl/releases/manifest.json` describes the version the realm runs and `/releases/vX.Y.Z/manifest.json` describes one exact version. An update announcement from the server may specify only a version. A manifest is an envelope with a payload string and an Ed25519 signature over those exact bytes. The payload names the version, its publication time and each file's size and SHA-256. The updater accepts the payload only under one of two public keys compiled into the game, a current key and a spare for rotation. It then verifies byte count and SHA-256, probes the staged client and relaunches. The private key exists only as a secret of the production environment. The VPS and its deploy key can withhold an update. They cannot make the updater accept a different executable. A first download in a browser has no such check, and the executable itself is unsigned. Trust for updates extends to the repository, the release workflow and the signing key. Keep access to the main branch and production restricted. `versions.json` is an unsigned summary for people and pages. A server code rollback preserves the database. Publish a higher patch to bring already-updated clients back into agreement.

## Tests

`tests/` covers server rules, full quest chains, travel geometry, multiplayer, storage and packaging. Rust tests cover movement, a live account and UI flow, package parsing, transfer integrity and recovery. The opt-in Windows rehearsal exercises replacement of a running test executable. The integration harness uses two Rust clients against an in-memory realm. Run `node tools/native-test.mjs --jitter` to add delay, loss and reordering or `--websocket` to exercise the fallback. Use `--mixed` to play one account on each route in the same party. The gateway integration test also accepts `EVERCHIME_TEST_PLAYERS` and `EVERCHIME_TEST_STEPS` for local load checks. Screenshots from that harness and from scripted encounters are stored by version in `snapshots/`.

Set `EVERCHIME_WALK_ALL=1` when running the Node tests to check every directed walking edge and four chase directions per spawn. The regular suite samples the longer map checks.

For realm performance, run `node tools/benchmark.mjs 64 190` with no flag, `--routes` or `--hunts` to compare a crowd, players traveling and players fighting. `node tools/load-test.mjs 64 15` uses separate loopback WebSocket clients. For the live transport run the gateway integration test with 64 players and 400 steps. These are local workloads and do not predict VPS latency.

See [the play guide](PLAY.md), [server setup](../deploy/README.md) and [release guide](RELEASING.md).
