# Everchime v0.4.0

A native Windows x64 multiplayer RPG. You need a Vulkan or DirectX 12 graphics driver. All models, music and game assets are in the executable.

## Choose a realm

**Play online with friends** by saving [Everchime.exe](https://mmorpg.mauritsa.nl/) to a writable personal folder and opening it. The game connects to `server.mauritsa.nl` over QUIC on UDP 8788. If UDP is blocked, it can use secure WebSockets on port 443. Look for **QUIC** or **WSS** on the login screen and below the minimap. You can also use `client/Everchime.exe` from the ZIP. Online play requires a live realm. If it says the realm is offline, use the local option while the host finishes deployment.

**Play on this PC** by fully extracting the ZIP and double-clicking **Play Everchime.bat**. It starts the native game and a separate loopback realm with the included Node runtime. No installation is needed. Press Enter in the console or close the game to stop both. Closing the console also stops both processes. For a second client on the same PC, open a terminal in this folder and run `.\client\Everchime.exe --local PORT` with the port shown by the launcher. Create a different account for each player.

The batch launcher runs a private world. Starting it on two PCs creates two independent realms. Send friends the clean ZIP or public executable, keeping local data private. Use a separate standalone copy for online updates to keep the ZIP client matched to its bundled server.

## Getting started

1. Choose **Create an account**. Use 3–24 letters, numbers or underscores starting with a letter, and a unique password of 10–128 characters. Keep it safe. The game has no password reset or email recovery.
2. Select your class and appearance. Pick a hero name of 3–16 letters or digits starting with a letter. Press **Enter world**. Each account holds up to eight heroes.
3. Your tunic, trousers and shoes give no stats. Press **B** and right-click the Initiate’s weapon to equip it. Your portrait, preview and in-world model use the gear you wear. Open **K** and click **Locate trainer** on a spell you haven't learned. Talk to your trainer with **F** to learn two more spells for free.
4. Approach Keeper Orrin in the market. Press **F**, accept his quest and take the north road to Hunt Captain Ida. Finish the conversation and accept her wolf hunt. Hold **1** after selecting a wolf with **Tab**. Move around trunks and buildings if they block your spell. Approach a sparkling body and right-click or press **F** to collect loot.
5. Equip the gloves from your first quest reward with **B**. Talk to Nesta for provisions, bags and vault access. Talk to Tor for equipment or smithing. You can try on gear without buying it. Hover an item to see it on your character, then select and equip it. Drag the model to rotate it.
6. Press **O** to invite another player. Up to five heroes can travel together. Nearby party members share kill credit. Everyone collects their own loot. Move clear of red boss telegraphs. Return to your trainer at level 7 to learn the heroic skill bound to **G**.

## Controls

| Key | Action |
| --- | --- |
| WASD, Q / E, Space, Z, V | Move, rotate, jump, toggle autorun, toggle walk or run |
| Drag either mouse button, wheel | Orbit the camera with the pointer hidden. Release to return it to its original position. Scroll to zoom. |
| F or right-click | Interact with a nearby NPC, waystone, landmark, resource or lootable body |
| Tab / Shift + Tab | Cycle enemies |
| Left-click, F1 through F5 | Select a target, yourself or a party member |
| Right-click an enemy, T | Start or toggle repeated basic attacks |
| 1 through 9 | Your saved action bar. Hold a direct attack to repeat it. |
| Ground spell shortcut | Aim after learning and binding the spell. Left-click to place it. Right-click or Escape cancels. |
| G | Heroic ability once trained at level 7, even if you moved its shortcut |
| R, H | Ride or dismount, recall to Bellhaven |
| C, B, J | Character, bags, quests |
| K, N | Spellbook, talents |
| P, O, M | Professions, party, map |
| Enter | Chat. Use /p for party, /s for local, /world for everyone and /w Name message or /r message for whispers |
| Escape, F11 | Close panel, clear target, open settings or toggle fullscreen |

## Set up your bar

Open **K** and drag spells onto keys **1–9**. Open **B** to drag usable items or gear from your bag. Drag one key onto another to swap them. Right-click a slot to clear it. Empty consumable stacks keep their shortcut for the next refill. Each hero saves a separate layout. **R** and **H** always stay available for your mount and Hearthstone.

The bar starts with two spells. Learn the other eight from your trainer in Bellhaven. Two lessons are free at level 1. Later lessons open at levels 2, 3, 4, 5, 7 and 8. They cost three copper per required level. Learning a spell leaves your shortcuts alone. Drag the new spell onto a key to use it. If you played before 0.4.0, your equipment and talents carry over. Visit your trainer for the extra spells, including those you previously received automatically.

Your first level-up also grants a talent point. Open **N** to spend one point per level. Two ranks in a talent open the next one in that branch. Refund all your points for free outside combat.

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

Open **P** to browse recipes. Click an ingredient to find its source or open a recipe for it. Gather herbs, fish from ripples and mine copper. Every third seam from Mining 3 yields bonus Sun Amber if you have room. Craft beside a merchant with the matching trade. Try making Piper’s Crab Cakes for extra materials on alternating harvests. Watch for envelope markers on the minimap. Traveling merchants pause when you talk to them and pay extra for one requested material.

## Saving your character

The server saves every five seconds and at normal disconnect. A local world stores saves in `data/everchime.sqlite`. Stop both processes and back up the entire data directory before changing local versions. Your public characters live on the public server. An older hero can be claimed once using its return key if the same realm retained the original database.

## Updates

You download the game once. The online client checks `server.mauritsa.nl` for newer versions. After a server upgrade, the old game disconnects and retrieves the required newer version from that server. It accepts only a release manifest signed by the Everchime release key, checks the download's size and SHA-256 digest, validates the package and relaunches. Sign in again. The local launcher stays on its paired version. A read-only folder or network outage can prevent an update. Retry later in a writable folder or download the current game from [mmorpg.mauritsa.nl](https://mmorpg.mauritsa.nl/). Windows builds are unsigned.

For the host, see [the Linux deployment guide](../deploy/README.md).
