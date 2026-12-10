// Content of the in-game GUI demo, copied from SBO-Kotlin 0.8.1-beta.5:
// settings/categories/*.kt, guis/HubGui.kt, guis/events/EventsGui.kt, general/HelpCommand.kt.
// Known deviations from the real GUI:
// - The Minecraft font and the Minecraft theme are left out.
// - `strings` entries (spawn messages, custom drop texts, cache areas) are left out.
// - Inverted entries (New Settings Start Off, Disable Achievements) are left out.
// - ClosestColor / Color really need "Arrow Guess or Spade Guess". The demo uses only Arrow Guess.
// - The Events chart card is left out because its per-year values are unknown.
// § codes are Minecraft colors (MC_COLORS), "\n" starts a new line.
export const VERSION = '0.8.1-beta.5';
export const MC = '26.3';
export const SETTINGS_COUNT = 208;
export const SETTINGS_TITLE = `SBO ${VERSION} for MC ${MC}`;
export const MC_COLORS = '0123456789abcdef'; // §x -> class mc-x, §r resets

const WARPS = ['Castle', 'Wizard', 'Dark Auction', 'Stonks', 'Taylor', 'Museum', 'Crypt'];
const RARE = ['Inquisitor', 'Manticore', 'King Minos', 'Sphinx'];
const DROPS = ['Chimera', 'Shimmering Wool', 'Brain Food', 'Looting 7', 'Minos Relic', 'Manti-core', 'Fateful Stinger', 'Daedalus Stick', 'Braided Griffin Feather', 'Mythological Dye', 'Myth the Fish', 'Crown of Greed', 'Hilt of Revelations'];
const MEDAL = [...DROPS, 'Washed-up Souvenir', 'Dwarf Turtle Shelmet', 'Crochet Tiger Plushie', 'Antique Remedies', 'Cretan Urn'];
const MODES = [
  { id: 'off', label: 'Off' },
  { id: 'total', label: 'Total', desc: 'Everything you tracked, over all events.' },
  { id: 'event', label: 'Event', desc: 'The current Diana event.' },
  { id: 'session', label: 'Session', desc: 'Since you started the game, or since the last reset.' },
];

export const THEMES = [
  { id: 'sbo-dark', label: 'SBO Dark', desc: 'The standard SBO look: dark gray with SBO blue.' },
  { id: 'hypixel', label: 'Hypixel Colors', desc: 'Like SBO Dark, but values use the colors you know from Hypixel: item rarities, SkyBlock level colors, Trophy Fisher titles and one color per party type.' },
  { id: 'colorblind', label: 'Colorblind Friendly', desc: "Blue and orange instead of green and red, made for red-green color blindness. Requirements you don't meet also get a dashed border." },
  { id: 'high-contrast', label: 'High Contrast', desc: 'Black background, white text and strong borders. Easier to read.' },
  { id: 'light', label: 'Light', desc: 'Bright background with dark text. (pain)' },
  { id: 'midnight', label: 'Midnight', desc: 'Almost black with softer colors, nice in a dark room.' },
  { id: 'purple', label: 'Purple', desc: 'Dark purple everywhere, also in dialogs, menus and fields, with a violet accent.' },
  { id: 'mythological', label: 'Mythological', desc: 'Warm dark brown with Griffin gold, made for Diana. Comes with Hypixel colors.' },
  { id: 'ocean', label: 'Deep Ocean', desc: 'Deep navy blue with a calm teal accent.' },
];
export const THEME_BASE = { hypixel: 'sbo-dark' }; // other ids are their own base
export const SIZES = [{ id: 'auto', label: 'Auto' }, ...['1', '1.5', '2', '2.5', '3', '4'].map((s) => ({ id: s, label: s }))];

// Entry kinds: bool, slider (min,max,step), number (min?,max?,step), color, choice (options [{id,label,desc?}]),
// multi (options [string], value [string]), button (text, action: 'events' | 'toast').
// needs: ids that must be on; needsOff: ids that must be off. { sub, desc? } starts a group.
export const CATEGORIES = [
  { id: 'burrows', name: 'Burrows', section: 'Diana', desc: 'Finding burrows: arrow guesses, burrow detection, chains and how the waypoints look.', entries: [
    { sub: 'Guesses' },
    { id: 'arrowGuess', kind: 'bool', value: true, name: 'Arrow Guess', desc: 'Guesses the burrow location from the arrow direction after digging a burrow. \n§cHave Dust and Smoke Particles enabled and /particlequality extreme!\n§aDo every burrow you see and Use Spade when the mod tells you to for doing Diana the fastest way!' },
    { id: 'closestGuessColor', kind: 'color', value: '#9933CC', name: 'Closest Color', desc: 'Pick a color for closest guess.', needs: ['arrowGuess'] },
    { id: 'otherGuessColor', kind: 'color', value: '#00F6FF', name: 'Color', desc: 'Pick a color for other guesses.', needs: ['arrowGuess'] },
    { id: 'showArrowSubGuesses', kind: 'bool', value: false, name: 'Arrow Sub Guesses', desc: 'Shows the other blocks the arrow guess could point at as grey waypoints, until the guess moves on. Off by default, it can be confusing for new players.', needs: ['arrowGuess'] },
    { id: 'subGuessColor', kind: 'color', value: '#8C8C8C', name: 'Color', desc: 'Color of inactive arrow guess locations.', needs: ['showArrowSubGuesses'] },
    { id: 'showTextOnSubGuess', kind: 'bool', value: false, name: 'Text', desc: 'Writes Possible on sub guesses too, not only the block highlight. Easier to see, but more clutter.', needs: ['showArrowSubGuesses'] },
    { id: 'closeBurrowDetection', kind: 'bool', value: true, rec: true, name: 'Burrow Detection', desc: 'Finds burrows near you from their particles while you hold a shovel and marks them as Start, Mob or Treasure. Needs Critical Hit and Enchant particles and /particlequality extreme. /sboclearburrows resets the waypoints.' },
    { id: 'startColor', kind: 'color', value: '#55FF55', name: 'Start Color', desc: 'Pick a color for start burrows.', needs: ['closeBurrowDetection'] },
    { id: 'mobColor', kind: 'color', value: '#FF5555', name: 'Mob Color', desc: 'Pick a color for mob burrows.', needs: ['closeBurrowDetection'] },
    { id: 'treasureColor', kind: 'color', value: '#FFAA00', name: 'Treasure Color', desc: 'Pick a color for treasure burrows.', needs: ['closeBurrowDetection'] },
    { id: 'avoidDeadMobHitbox', kind: 'bool', value: false, since: '0.8.1-beta.2', name: 'Avoid Dead Mob Hitbox', desc: 'While a dying mob still takes your clicks, only the parts of the burrow you can hit past it are highlighted, including sides in the ground.' },
    { sub: 'Chains' },
    { id: 'highlightChainEnds', kind: 'bool', value: true, rec: true, since: '0.7.2-beta.2', name: 'Highlight Chain End', desc: 'Gives the last burrow of a chain its own color, also while it is a guess. Known once you dig the burrow before it.' },
    { id: 'chainEndColor', kind: 'color', value: '#FFD600', since: '0.7.2-beta.2', name: 'Color', desc: 'Color of the last burrow of a chain, also while it is a guess.', needs: ['highlightChainEnds'] },
    { id: 'showChainStep', kind: 'bool', value: false, since: '0.7.2-beta.2', name: 'Chain number', desc: 'Shows which burrow of the chain a spade or arrow guess is, like 3/10. Known once you dig the burrow before it.' },
    { id: 'ongoingChainsDisplay', kind: 'bool', value: false, name: 'Chain Overlay', desc: 'Shows a display on screen with active chains amount. You can get up to 7 chains running at the same time.' },
    { id: 'simpleChainsOverlayMode', kind: 'bool', value: true, name: 'Simple Mode', desc: 'Only shows the Pending Start and Active counts, without the details for finding mod issues.', needs: ['ongoingChainsDisplay'] },
    { sub: 'Waypoints', desc: '§bDisable View Bobbing in controls if lines are buggy.' },
    { id: 'waypointLines', kind: 'bool', value: true, name: 'Lines', desc: 'Lines from you to the closest guess or burrow and to rare mobs. Pick which below.' },
    { id: 'dianaLineWidth', kind: 'slider', value: 5, min: 1, max: 20, step: 1, name: 'Width', desc: 'The width of the lines drawn for Diana waypoints.', needs: ['waypointLines'] },
    { id: 'guessAndBurrowLine', kind: 'bool', value: true, name: 'Guess & Burrow', desc: 'Draws line to the closest guess and/or burrow, Disable View Bobbing in controls if its buggy.', needs: ['waypointLines'] },
    { id: 'inqLine', kind: 'bool', value: true, name: 'Rare Mob', desc: 'Draws line to rare mob waypoints, Disable View Bobbing in controls if its buggy.', needs: ['waypointLines'] },
    { id: 'drawOptimalOrderLines', kind: 'bool', value: true, rec: true, name: 'Optimal Order', desc: 'Draws lines between your burrows in the best order to dig them, from the closest to the farthest.' },
    { id: 'optimalOrderLineColor', kind: 'color', value: '#FFFFFF', name: 'Color', desc: 'Color of the line drawn between guesses in the optimal order to them.', needs: ['drawOptimalOrderLines'] },
    { id: 'showBeaconBeam', kind: 'bool', value: true, name: 'Beacon Beam', desc: 'Shows a beacon beam for waypoints going to the sky if enabled.' },
    { id: 'beamDistance', kind: 'number', value: 8, step: 1, name: 'Hide Distance', desc: 'Hide the beam when this many blocks or more close to it.', needs: ['showBeaconBeam'] },
  ] },
  { id: 'spade', name: 'Spade', section: 'Diana', desc: 'Your spade: the spade guess, looking for max chains and the titles that tell you to use it.', entries: [
    { sub: 'Spade Guess' },
    { id: 'spadeGuess', kind: 'bool', value: true, name: 'Spade Guess', desc: 'Guesses the burrow from the trail your spade ability leaves. Needs Dripping Lava particles and /particlequality extreme.' },
    { id: 'lookForMaxChains', kind: 'bool', value: false, rec: true, since: '0.8.0', name: 'Find Max Chains', desc: 'After starting the game or /sboclearburrows, shows places across the hub to use your spade until you have 7 chains. The guess line and warp key go there. It stops after 4 spade uses in a row find no new chain.', needs: ['spadeGuess'] },
    { id: 'lookForMaxChainsColor', kind: 'color', value: '#FFA600', since: '0.8.0', name: 'Color', desc: 'Color of the place to stand and use your spade to find a new chain.', needs: ['lookForMaxChains'] },
    { id: 'muteBuggedSpadeSounds', kind: 'bool', value: true, name: 'Mute Bugged Sounds', desc: 'Stops the music that sometimes plays without end when you use the Ancestral, Archaic or Deific spade. A Hypixel bug, SkyHanni has the same fix.' },
    { sub: 'Titles' },
    { id: 'spadeTitles', kind: 'bool', value: true, name: 'Spade Titles', desc: 'Titles that tell you to use your spade: when a chain ends, and when the arrow guess fails. Pick which below.' },
    { id: 'showTitleWhenChainEnds', kind: 'bool', value: true, name: 'Chain End Title', desc: 'Tells you to use your spade when a chain is done and no guess or burrow is within Distance below. That usually finds a new start burrow.', needs: ['spadeTitles'] },
    { id: 'chainEndTitleDistance', kind: 'slider', value: 90, min: 0, max: 150, step: 1, since: '0.8.0', name: 'Distance', desc: 'The Title on Chain End only shows with no guess or burrow this close to you. 0 always shows it.', needs: ['showTitleWhenChainEnds'] },
    { id: 'showTitleWhenFailure', kind: 'bool', value: false, name: 'Arrow Fail Title', desc: 'Tells you to use your spade when the arrow guess can not find the next burrow. Mostly not needed, the arrow guess tries again right after. Off by default.', needs: ['spadeTitles'] },
  ] },
  { id: 'warps', name: 'Warps', section: 'Diana', desc: 'Where the warp keys take you and when they warp.', entries: [
    { sub: 'Warp Targets' },
    { id: 'allowedWarps', kind: 'multi', options: WARPS, value: ['Castle', 'Wizard', 'Dark Auction'], name: 'Warps', desc: 'Select the warps you want to be able to warp to with the guess and inquisitor warp keys.' },
    { id: 'groupNearbyBurrows', kind: 'bool', value: false, rec: true, since: '0.8.1-beta.2', name: 'Group Nearby Burrows', desc: 'The guess line and warp key go to the nearest burrow within 130 blocks. Farther away, they prefer burrows close together and burrows that waited long. Off always goes to the nearest one.' },
    { id: 'chainEndsLast', kind: 'bool', value: false, rec: true, since: '0.8.1-beta.2', name: 'Save Last Burrow', desc: 'Leaves the last burrow of a chain for after the burrows near it, if that adds at most 30 blocks. With no burrow close by, the spade then finds a new chain easier.' },
    { id: 'warpByTravelTime', kind: 'bool', value: false, since: '0.8.1-beta.5', name: 'Warp By Travel Time', desc: 'The warp key warps when that gets you to the burrow faster than flying. SBO learns from your trips how fast you fly, also over hills and trees, and how long each warp takes you, /sbotravel shows it. Group Nearby Burrows then uses the same times. Off compares the distances with the settings below.' },
    { id: 'dontWarpIfBurrowClose', kind: 'bool', value: true, name: "Don't Warp If Close", desc: 'The warp key does nothing while you are within 60 blocks of the burrow, guess or rare mob it would warp to.' },
    { id: 'warpDiff', kind: 'slider', value: 22, min: 0, max: 60, step: 1, name: 'Warp Block Difference', desc: 'The additional block difference to consider when warping to a waypoint. (0 to disable)', needsOff: ['warpByTravelTime'] },
    { id: 'ignoreYLevel', kind: 'bool', value: false, name: 'Ignore Height for Castle and Wizard', desc: 'Ignores height when picking the closest warp, for the Wizard and Castle warps that are high up.' },
    { id: 'badWarpDistance', kind: 'number', value: 0, min: 0, max: 150, step: 1, name: 'Bad Warp Distance', desc: 'Picks a good warp over a bad one when the bad one is less than this many blocks closer. Example: Castle over Crypt, getting out of the Crypt is slow. 0 turns it off.', needsOff: ['warpByTravelTime'] },
    { sub: 'Warp Title' },
    { id: 'showTitleWhenWarpAvailable', kind: 'bool', value: true, rec: true, name: 'Warp Title', desc: 'Shows a title when warping is faster than flying. Wait a moment before you warp: it updates when closer burrows show up.' },
    { id: 'warpTitleAsSubtitle', kind: 'bool', value: false, name: 'As Subtitle', desc: 'Shows the warp title as a subtitle instead of title, reducing its size on screen. This will also cause it to move down slightly.', needs: ['showTitleWhenWarpAvailable'] },
  ] },
  { id: 'raremobs', name: 'Rare Mobs', section: 'Diana', desc: 'Inquisitor, Manticore, King Minos and Sphinx: sharing, waypoints, highlights, lootshare, alerts and spawn messages.', entries: [
    { sub: 'Sharing' },
    { id: 'shareRareMob', kind: 'bool', value: true, name: 'Share Mobs', desc: 'Sends the coordinates of rare mobs to your party or public chat. (King, Manti, Sphinx, Inq)' },
    { id: 'shareRareMobInPublicChat', kind: 'bool', value: false, name: 'Public Chat', desc: 'Send rare mob coordinates to public chat instead of party chat.', needs: ['shareRareMob'] },
    { id: 'shareMobs', kind: 'multi', options: RARE, value: RARE, name: 'Mobs', desc: 'Select which mobs to share.', needs: ['shareRareMob'] },
    { id: 'receiveRareMob', kind: 'bool', value: true, name: 'Receive Mobs', desc: 'Create a waypoint when someone in your party shares a rare mob. (King, Manti, Sphinx, Inq)' },
    { id: 'receiveMobs', kind: 'multi', options: RARE, value: RARE, name: 'Mobs', desc: 'Select which mobs to receive.', needs: ['receiveRareMob'] },
    { id: 'scanWorldForRareMob', kind: 'bool', value: true, name: 'Scan for Mobs', desc: 'Create a waypoint when finding a rare mob entity in a loaded chunk automatically. (King, Manti, Sphinx, Inq)' },
    { sub: 'Highlight' },
    { id: 'highlightRareMobs', kind: 'bool', value: true, name: 'Highlight Rare Mobs', desc: 'Highlights rare mobs (King, Manti, Sphinx, Inq) with a glowing effect.' },
    { id: 'inqGlow', kind: 'color', value: '#FF59BF', name: 'Inquisitor', desc: 'Glow color for Minos Inquisitor.', needs: ['highlightRareMobs'] },
    { id: 'mantiGlow', kind: 'color', value: '#007300', name: 'Manticore', desc: 'Glow color for Manticore.', needs: ['highlightRareMobs'] },
    { id: 'kingGlow', kind: 'color', value: '#FF8C00', name: 'King Minos', desc: 'Glow color for King Minos.', needs: ['highlightRareMobs'] },
    { id: 'sphinxGlow', kind: 'color', value: '#59CCFF', name: 'Sphinx', desc: 'Glow color for Sphinx.', needs: ['highlightRareMobs'] },
    { sub: 'Lootshare' },
    { id: 'lootshareDisplay', kind: 'bool', value: true, name: 'Lootshare Display', desc: 'In a party, shows Lootshared above rare mobs you did not spawn: grey until you hit 1% of their HP, then aqua.' },
    { id: 'lootshareMessage', kind: 'bool', value: true, name: 'Lootshare Message', desc: 'Sends a party chat message once you dealt enough damage to lootshare a rare mob.' },
    { id: 'lootshareDamageMessage', kind: 'bool', value: false, since: '0.8.1-beta.5', name: 'Lootshare Damage Message', desc: 'Sends how much damage you dealt to a rare mob in party chat when it dies. Only while you are in a party.' },
    { id: 'lootsharePartyOverlay', kind: 'bool', value: false, name: 'Lootshare Party Overlay', desc: 'While a rare mob is around, lists your party in red until they sent the SBO lootshare message, then aqua. /sboguis to move it.', needs: ['lootshareDisplay', 'lootshareMessage'] },
    { sub: 'Alerts' },
    { id: 'lowHpAlert', kind: 'bool', value: false, name: 'Low HP Alert', desc: 'Warns you when a rare mob drops below an HP value: with a title, a sound or both. Set the values below.' },
    { id: 'hpAlert', kind: 'number', value: 0, step: 0.1, name: 'Title Below HP', desc: 'Shows a title when a rare mob is below this HP in million. 0 for no title.', needs: ['lowHpAlert'] },
    { id: 'soundHpAlert', kind: 'number', value: 0, step: 0.1, name: 'Sound Below HP', desc: 'Plays the low HP sound when a rare mob is below this HP in million. 0 for no sound.', needs: ['lowHpAlert'] },
    { id: 'fireFreezeTimer', kind: 'bool', value: false, wip: true, since: '0.8.1-beta.5', name: 'Fire Freeze Timer', desc: 'When you use your Fire Freeze Staff in the Hub, counts down above every Inquisitor, King Minos and Sphinx in its circle: 5s until they freeze, then the 10s they stay frozen. They do not have to be your own mobs. Nothing shows when no rare mob is in the circle, and normal Diana mobs get no timer. Manticore can not be frozen. Fire Freezes of other players do not count.' },
    { id: 'fireFreezeAlert', kind: 'bool', value: true, wip: true, since: '0.8.1-beta.5', name: 'Freeze Again Alert', desc: 'Title and sound when a frozen rare mob has 5s left. A Fire Freeze used then freezes it right when the old one ends.', needs: ['fireFreezeTimer'] },
    { id: 'mythosMobHp', kind: 'bool', value: true, name: 'Mob Info', desc: 'Displays HP and your lootshare status of mythological mobs near you, /sboguis to move it.' },
    { sub: 'Sphinx' },
    { id: 'sphinxSolver', kind: 'bool', value: true, name: 'Sphinx Solver', desc: 'Helps you solve the sphinx riddle by showing you the answer choices in chat and it automatically clicks the correct one for you when you click anywhere while the chat is open.\nTheres also the option to use a key in the Keybinds category but §c⚠ USE AT YOUR OWN RISK ⚠' },
  ] },
  { id: 'trackers', name: 'Trackers', section: 'Diana', desc: 'The loot, mob, stats and magic find trackers. You can interact with the trackers in the inventory, /sboguis moves them.', entries: [
    { id: 'openEvents', kind: 'button', text: 'Open Events', action: 'events', name: 'Open Events', desc: 'Opens the Events menu: the running Diana event, your saved trackers of previous events and the total, with details and comparisons. You can also open it with /sboevents.' },
    { sub: 'Trackers' },
    { id: 'lootTracker', kind: 'choice', options: MODES, value: 'event', name: 'Loot Tracker', desc: 'Shows your Diana loot, /sboguis to move the overlay.\n§bNOTE!: You can interact with the tracker in the inventory!!!§r\nBy clicking on a loot line you can hide/unhide it.\nHovering over some lines may display additional information.' },
    { id: 'lootPlaytimeInHours', kind: 'bool', value: false, since: '0.8.1-beta.2', name: 'Playtime in Hours', desc: "Shows Diana playtime in the Diana Loot HUD in hours and minutes for durations under a week, instead of going to days after 24h. E.g., instead of 1d 2h 30m, it will be 26h 30m to know exactly how many hours you've spent upfront. Durations over a week still turn to days to not show overly excessive amount of hours.", needs: ['lootTracker'] },
    { id: 'mobTracker', kind: 'choice', options: MODES, value: 'off', name: 'Mob Tracker', desc: 'Shows your Diana mob kills, /sboguis to move the overlay.\n§bNOTE!: You can interact with the tracker in the inventory!!!§r\nBy clicking on a mob line you can hide/unhide it.\nHovering over some lines may display additional information.' },
    { id: 'coaTracker', kind: 'choice', options: MODES, value: 'event', since: '0.7.2-beta.1', name: 'CoA Tracker', desc: 'Shows a tracker for the Crown of Avarice. \n/sboguis to move the overlay.' },
    { id: 'statsTracker', kind: 'bool', value: false, name: 'Diana Stats Tracker', desc: 'Shows stats like Mobs since Inquisitor, Inquisitors since Chimera, /sboguis to move the overlay.' },
    { id: 'magicFindTracker', kind: 'bool', value: false, name: 'Magic Find Tracker', desc: 'Shows your highest magic find for sticks and chimeras (only after you dropped it once), /sboguis to move the overlay.' },
    { sub: 'Prices' },
    { id: 'priceSource', kind: 'choice', value: 'market', since: '0.7.2-beta.2', name: 'Prices', desc: 'Where the loot prices come from, hover an option for what it does.', options: [
      { id: 'market', label: 'Bazaar & AH', desc: 'The market price of every item.' },
      { id: 'npc_items', label: 'NPC for some items', desc: 'NPC prices for the pet item drops (Cretan Urn, Dwarf Turtle Shelmet, Antique Remedies, Washed Up Souvenir, Crochet Tiger Plushie) and the Hilt of Revelations, useful if you NPC sell them.' },
      { id: 'npc_only', label: 'NPC only (Ironman)', desc: 'Only NPC prices, items without one have no value.' } ] },
    { id: 'bazaarSettingDiana', kind: 'choice', value: 'selloffer', name: 'Bazaar Setting', desc: 'Bazaar setting to set the price for loot.', options: [
      { id: 'instasell', label: 'Instasell', desc: 'What you get selling to buy orders right away.' },
      { id: 'selloffer', label: 'Sell Offer', desc: 'What you get with a sell offer.' } ] },
    { id: 'excludeCoaFromProfit', kind: 'bool', value: false, since: '0.8.1-beta.4', name: 'Exclude CoA from Profit', desc: 'Excludes the Crown of Avarice profit from the loot tracker profit, profit/h and profit/burrow. The CoA Coins line still shows it.' },
  ] },
  { id: 'drops', name: 'Drops', section: 'Diana', desc: 'What happens when you drop something: chat and screen announcements, the drop messages and Medal clips.', entries: [
    { sub: 'Announcer' },
    { id: 'dropAnnouncer', kind: 'bool', value: true, name: 'Drop Announcer', desc: 'Announces your rare drops in chat, on screen and in party chat. Pick where and which drops below.' },
    { id: 'lootAnnouncerChat', kind: 'bool', value: true, name: 'Chat', desc: 'Announces relic/shelmet/plushie/remedies in chat.', needs: ['dropAnnouncer'] },
    { id: 'hiltDropMessage', kind: 'bool', value: true, name: 'Hilt Drop Message', desc: 'Sends rare drop message for Hilt of Revelations, since Hypixel does not send one.' },
    { id: 'lootAnnouncerScreen', kind: 'bool', value: true, name: 'Screen', desc: 'Announces chimera/stick/relic on screen.', needs: ['dropAnnouncer'] },
    { id: 'announceCrownOfGreed', kind: 'bool', value: true, name: 'Crown of Greed Title', desc: 'Whether you want "§6Crown Of Greed§r" to appear on your screen when dropping one' },
    { id: 'lootAnnouncerParty', kind: 'bool', value: true, name: 'Party', desc: 'Announces chimera/wool/stinger/food in party chat.', needs: ['dropAnnouncer'] },
    { id: 'announcedDrops', kind: 'multi', options: DROPS, value: DROPS, since: '0.8.1-beta.4', name: 'Drops', desc: 'The drops that get a chat, screen and party announce. Deselected drops are still tracked.', needs: ['dropAnnouncer'] },
    { id: 'sendSinceMessage', kind: 'bool', value: true, name: 'Mobs Since Message', desc: 'Sends the chat Message with stat: [SBO] Took 120 Mobs to get a Minos Inquisitor!' },
    { sub: 'Medal Clips', desc: 'Saves Medal clips on Diana drops. Requires Medal to be running locally.' },
    { id: 'medalEnabled', kind: 'bool', value: false, name: 'Medal Clips', desc: 'Saves Medal clips on selected Diana drops' },
    { id: 'medalClips', kind: 'multi', options: MEDAL, value: MEDAL, since: '0.7.2-beta.2', name: 'Drops', desc: 'The drops that save a Medal clip.', needs: ['medalEnabled'] },
    { id: 'medalClipDurationSeconds', kind: 'slider', value: 30, min: 1, max: 120, step: 1, name: 'Length', desc: 'How long Medal clips should be', needs: ['medalEnabled'] },
    { id: 'medalCaptureDelayMs', kind: 'slider', value: 10000, min: 0, max: 60000, step: 1, name: 'Capture Delay', desc: 'Delay before Medal captures clips', needs: ['medalEnabled'] },
  ] },
  { id: 'chat', name: 'Chat', section: 'Quality of Life', desc: 'Chat messages, party commands and waypoints from coordinates in chat.', entries: null },
  { id: 'tools', name: 'Tools', section: 'Quality of Life', desc: 'Fast AOTV and the overlays.', entries: null },
  { id: 'performance', name: 'Performance', section: 'Quality of Life', desc: 'The Chunk Cache keeps the hub loaded. Recommended for Diana: with the whole hub cached, arrow guesses are false less often.', entries: [
    { sub: 'Chunk Cache' },
    { id: 'hubChunkCache', kind: 'bool', value: true, rec: true, name: 'Chunk Cache', desc: 'Keeps chunks after the server unloads them, so each chunk loads once per session. Recommended for Diana: arrow guesses see the whole hub and are false less often. Paused while Bobby is on.' },
    { id: 'chunkCacheWorkEverywhere', kind: 'bool', value: false, since: '0.7.2-beta.1', name: 'Everywhere', desc: 'Caches every SkyBlock area, Areas then does nothing.', needs: ['hubChunkCache'] },
    { id: 'chunkCacheHubIslandOnly', kind: 'bool', value: true, rec: true, name: 'Hub Island Only', desc: 'In the Hub, only caches the Hub island, not the islands you see from it. Saves memory, but those islands stop rendering past the server view distance.', needs: ['hubChunkCache'] },
    { id: 'chunkCacheRenderHubIslandOnly', kind: 'bool', value: false, rec: true, name: 'Render Hub Island Only', desc: 'In the Hub, only renders the Hub island and hides most of the islands around it. Better performance, works without Chunk Cache.' },
    { id: 'chunkCacheAboveServerOnly', kind: 'bool', value: false, name: 'Above Server Distance Only', desc: 'Only runs while your render distance is higher than the server one (8 on Hypixel). Saves a bit of performance.', needs: ['hubChunkCache'] },
    { id: 'chunkCachePersistent', kind: 'bool', value: false, since: '0.8.1-beta.4', name: 'Save to Disk', desc: 'Saves the cached chunks to disk and loads them when you join that area again, so far chunks show right away. Uses disk space.', needs: ['hubChunkCache'] },
  ] },
  { id: 'general', name: 'General', section: 'SBO', desc: 'SBO itself: Toggle Everything Off, new settings, achievements, sounds and your data.', entries: [
    { id: 'toggleEverythingOff', kind: 'bool', value: false, since: '0.8.1-beta.2', name: 'Toggle Everything Off', desc: 'Temporarily switches off boolean settings and modes with an Off option. Turn it off to resume using your saved settings.' },
    { sub: 'Achievements' },
    { id: 'achievementsButton', kind: 'bool', value: true, name: 'Pause Menu Button', desc: 'Shows the SBO Achievements button in the pause menu.' },
    { sub: 'Sounds' },
    { id: 'soundSettings', kind: 'button', text: 'Configure', action: 'toast', name: 'Sound Settings', desc: 'Open the sound GUI: sounds, volumes, master volume and the sound folder.' },
    { sub: 'Your Data' },
    { id: 'resetData', kind: 'button', text: 'Open', action: 'toast', name: 'Reset Data', desc: 'Resets settings, trackers or other data on this PC, in the cloud or both. Also /sboresetdata.' },
  ] },
  { id: 'privacy', name: 'Privacy', section: 'SBO', desc: 'What SBO sends to the SBO API. Turn something off and it is no longer sent.', entries: null },
  { id: 'keybinds', name: 'Keybinds', section: 'SBO', desc: 'Every SBO key. Click a key and press the new one (or a mouse button), Escape unbinds it.', entries: null },
  { id: 'look', name: 'Look', section: 'SBO', desc: 'The look of every SBO window. Windows with their own Theme, Font or Size setting can still pick something else there.', entries: [
    { sub: 'Theme' },
    { id: 'theme', kind: 'choice', value: 'sbo-dark', options: THEMES, name: 'Theme', desc: 'Colors of all SBO windows: party finder, settings, events, achievements, sounds, cloud sync and the hub. Hover a theme in the list to see what it does.' },
    { id: 'ownThemes', kind: 'button', text: 'Open theme folder', action: 'toast', name: 'Your own themes', desc: 'Put theme files into this folder: a .json with colors or a .css file to restyle everything. user.css there is added on top of every theme. The README explains it all, example.json and example.css are themes to copy. New files show up the next time you open the settings, changes to CSS files show up right away. Ctrl + Shift + C in any SBO window shows the CSS classes of what is under the mouse, the folder "reference" has all of SBO\'s CSS to look up.' },
    { sub: 'Window Size' },
    { id: 'uiScale', kind: 'choice', value: 'auto', options: SIZES, name: 'Window Size', desc: 'How big all SBO windows are. Auto uses your Minecraft GUI scale. Windows with their own Size setting keep it unless it is set to Global.' },
    { sub: 'Background' },
    { id: 'backgroundBlur', kind: 'bool', value: true, name: 'Background Blur', desc: 'Blurs the game behind all SBO windows. Turn it off to see the game clearly, the dark overlay stays.' },
    { sub: 'Loading' },
    { id: 'itemsLoading', kind: 'choice', value: 'simple', since: '0.7.2-beta.2', name: 'Item Loading Animation', desc: 'What the profile viewer shows while it loads the items of a player.', options: [
      { id: 'blocks', label: 'Blocks', desc: 'Blocks that fill up like memory, with the progress in percent.' },
      { id: 'simple', label: 'Simple', desc: 'A spinning icon and a progress bar.' },
      { id: 'off', label: 'Off', desc: 'No animation, the slots stay empty and the items show up while they load.' } ] },
  ] },
  { id: 'debug', name: 'Debug', section: 'SBO', desc: '', entries: null },
];

export const HUB = {
  title: 'Skyblock Overhaul', tagline: `Version ${VERSION}`, emblem: '/gui/emblem.png',
  main: [
    { id: 'settings', title: 'Settings', desc: `Search all ${SETTINGS_COUNT} settings`, cmd: '/sbosettings', icon: 'settings', cls: 'hub-featured', screen: 'settings' },
    { id: 'partyfinder', title: 'Party Finder', desc: 'Join a party or create your own', cmd: '/sbopf', icon: 'partyfinder', cls: 'hub-big' },
  ],
  tools: [
    { id: 'events', title: 'Events', desc: 'Your Diana events, trackers and comparisons', cmd: '/sboevents', icon: 'events', screen: 'events' },
    { id: 'guide', title: 'Diana Guide', desc: 'Your gear next to the Diana guide, with tips', cmd: '/sboguide', icon: 'guide' },
    { id: 'achievements', title: 'Achievements', desc: 'Everything you unlocked and what is left', cmd: '/sboachievements', icon: 'achievements' },
    { id: 'sounds', title: 'Sounds', desc: 'Your own sounds for spawns and drops', cmd: '/sbosounds', icon: 'sounds' },
    { id: 'overlays', title: 'Move Overlays', desc: 'Place and resize the on-screen overlays', cmd: '/sboguis', icon: 'overlays' },
    { id: 'commands', title: 'Commands', desc: 'Every SBO command and what it does', cmd: '/sbohelp', icon: 'commands', modal: 'commands' },
    { id: 'cloud', title: 'Cloud Sync', desc: 'Keep your settings and trackers on every PC', cmd: '/sbocloud', icon: 'cloud', supporter: 'Patreon and Ko-fi supporters and server boosters' },
    { id: 'customizer', title: 'SBO Customizer', desc: 'Your customizer, name look and player size', cmd: '/sbocustomizer', icon: 'customizer', supporter: 'Patreon and Ko-fi supporters, maintainers and moderators' },
  ],
  newsEmpty: 'No new settings since your last update.',
  releases: 'https://github.com/SkyblockOverhaul/SBO/releases',
  support: [
    { title: 'Patreon', desc: 'Support our development and keep the server running', url: 'https://www.patreon.com/Skyblock_Overhaul' },
    { title: 'Ko-fi', desc: 'Buy us a coffee', url: 'https://ko-fi.com/skyblock_overhaul' },
  ],
  community: [
    { title: 'Discord', desc: 'Support, updates and parties', url: 'https://discord.gg/QvM6b9jsJD' },
    { title: 'GitHub', desc: 'Releases and source code', url: 'https://github.com/SkyblockOverhaul/SBO/releases' },
    { title: 'Website', desc: 'Read about us and our Projects', url: '#top' },
  ],
};

export const CREDITS = {
  links: [
    { title: 'SkyHanni', desc: 'Spade Guess (bloxigus) and Arrow Guess (SidOfThe7Cs)', url: 'https://github.com/hannibal002/SkyHanni' },
    { title: 'GuiLib', desc: 'UI library for these screens (SkyblockOverhaul)', url: 'https://skyblockoverhaul.github.io/maven/guilib/' },
    { title: 'hm-api', desc: 'Hypixel Mod API wrapper (AzureAaron)', url: 'https://github.com/AzureAaron/hm-api' },
    { title: 'RenderChest', desc: 'Glow API (AzureAaron)', url: 'https://github.com/AzureAaron/RenderChest' },
    { title: 'Fabric API', desc: 'Modding API (FabricMC)', url: 'https://github.com/FabricMC/fabric-api' },
    { title: 'Stat Icons', desc: 'From the Hypixel SkyBlock Resource Pack by Hypixel Inc., via the Hypixel SkyBlock Wiki', url: 'https://github.com/skyblock-wiki/wiki-assets' },
    { title: 'NEU Repo', desc: 'Pet heads, pet lore and level tables (NotEnoughUpdates, MIT)', url: 'https://github.com/NotEnoughUpdates/NotEnoughUpdates-REPO' },
  ],
  thanks: 'Special thanks to all our supporters and contributors, the people who helped testing and gave feedback, and all open source Skyblock mods and libraries we used.',
  madeBy: 'Made by D4rkSwift, RolexDE and contributors',
};

export const COMMANDS = [
  ['sbo', 'Open the SBO start screen: settings, party finder, sounds and more'],
  ['sbosettings', 'Open the settings (or: /sbo settings, /sboconfig)'],
  ['sbohelp', 'Open this GUI'],
  ['sboguis', 'Open the GUIs and move them around (or: /sbomoveguis)'],
  ['sboclearburrows', 'Clear all burrow waypoints (or: /sbocb)'],
  ['sboimporttracker <profilename>', 'Import skyhanni tracker'],
  ['sboimporttrackerundo', 'Undo the tracker import'],
  ['sbodc <mf> <griffinrarity>', 'Diana dropchances'],
  ['sbosc', 'Diana spawnchances'],
  ['sbopartyblacklist', 'Party commands blacklisting'],
  ['sbobacktrackachievements', 'Backtrack achievements'],
  ['sboachievements', 'Opens the achievements GUI'],
  ['sboresetachievements', 'Resets all achievements (asks first)'],
  ['sboevents', 'Opens the Diana Events GUI (also /sbopde)'],
  ['sboactiveuser', 'Shows the active user of the mod'],
  ['sbopf', 'Opens the PartyFinder GUI'],
  ['sbopv [name]', 'Shows the stats of a player, or of your party with /sbopv party'],
  ['sbopartycommands', 'Displays all diana partycommands'],
  ['sboresetmftracker', 'Resets the Magic Find tracker (asks first)'],
  ['sboresetstatstracker', 'Resets the stats tracker'],
  ['sbolegacylook <yes|no>', 'Switch all trackers to the legacy look (yes) or keep the new one (no)'],
  ['sboKey', 'Set your sbokey'],
  ['sboClearKey', 'Reset your sbokey'],
  ['sbocloud', 'Opens the Cloud Sync window (also to load backups)'],
  ['sboresetdata', 'Resets settings, trackers or other data on this PC, in the cloud or both'],
  ['sbocustomizer', 'Your customizer, name look and player size (supporters, maintainers and moderators)'],
  ['sboinforeport', 'Sends your SBO settings and mods that break SBO features to the SBO team'],
  ['sbotestmedalclip [drop|all]', 'Test Medal clip saving'],
  ['sbosounds', 'Opens custom sounds setting Gui'],
  ['sboguide', 'Opens the Diana guide with your gear, pet rules and tips'],
  ['sboresetcoasession', 'Resets only the CoA session tracker'],
  ['sboresetcoaevent', 'Resets only the CoA event tracker'],
];

// Numbers from the test setup screenshot (SBO-Kotlin/versions/26.1.2-fabric/run/screenshots/guilib-1-open-step0.png)
const STATS = (p, tp, ph, ch, wo, bh, mh) => [['§ePlaytime', p], ['§6Total Profit', tp], ['§6Profit/h', ph], ['§dChimeras', ch], ['§cWools', wo], ['§7Burrows/h', bh], ['§7Mobs/h', mh]];
export const EVENTS = {
  pastCount: 3,
  sorts: [['year', 'Year'], ['profit', 'Profit'], ['profit_h', 'Profit/h'], ['chimeras', 'Chimeras']],
  total: STATS('1h 29m', '335.6m', '226.1m/h', '3', '0', '480/h', '292/h'),
  years: [{ year: 516, badges: ['Most profit', 'Best profit/h', 'Most chimeras'], stats: STATS('22m', '309.7m', '835.4m/h', '3', '0', '475/h', '278/h') }],
};

// SVGs from SBO-Kotlin/src/main/resources/assets/sbo/ui/hub/icons/*.svg and ui/themes/close.svg (verbatim).
export const ICONS = {
  settings: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>`,
  partyfinder: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14.2c2 .7 3.5 2.8 3.5 5.8"/></svg>`,
  events: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><circle cx="12" cy="15" r="1.5"/></svg>`,
  guide: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.5C10 5 7 4.5 4 5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5z"/><path d="M12 6.5v14"/></svg>`,
  achievements: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10v6a5 5 0 0 1-10 0z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3"/><path d="M12 15v3"/><path d="M8 21h8l-1-3H9z"/></svg>`,
  sounds: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="7" cy="17" r="3"/><circle cx="17" cy="15" r="3"/><path d="M10 17V5l10-2v12"/></svg>`,
  overlays: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/></svg>`,
  commands: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M12 15h5"/></svg>`,
  cloud: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.1 10.2 4 4 0 0 0 7 18z"/></svg>`,
  customizer: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 0 0 0 18c1.4 0 2-.9 2-1.9 0-1.1-.8-1.4-.8-2.3 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11.5" r="1"/><circle cx="10.5" cy="7.5" r="1"/><circle cx="15.5" cy="8" r="1"/></svg>`,
  close: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
};
