/**
 * Sample decks for "Try a sample deck". Representative lists of well-known
 * archetypes, not a live metagame feed: MTGGoldfish blocks automated access,
 * so these are curated by hand. Every card name is checked against Scryfall
 * by `scripts/check-sample-decks.mjs`; run it after editing this file.
 *
 * Main decks only, so a sample blings in seconds.
 */
export interface SampleDeck {
  name: string;
  format: string;
  list: string;
}

export const SAMPLE_DECKS: readonly SampleDeck[] = [
  {
    name: "Burn",
    format: "Modern",
    list: `4 Goblin Guide
4 Monastery Swiftspear
4 Eidolon of the Great Revel
4 Lightning Bolt
4 Lava Spike
4 Rift Bolt
4 Skewer the Critics
4 Boros Charm
4 Lightning Helix
2 Searing Blaze
2 Skullcrack
4 Inspiring Vantage
4 Sacred Foundry
4 Arid Mesa
2 Bloodstained Mire
2 Sunbaked Canyon
4 Mountain`,
  },
  {
    name: "Reanimator",
    format: "Legacy",
    list: `4 Archon of Cruelty
2 Atraxa, Grand Unifier
1 Griselbrand
4 Unmarked Grave
4 Exhume
4 Reanimate
1 Animate Dead
4 Dark Ritual
4 Lotus Petal
4 Brainstorm
4 Ponder
4 Thoughtseize
4 Force of Will
4 Polluted Delta
2 Misty Rainforest
2 Bloodstained Mire
4 Underground Sea
1 Undercity Sewers
1 Island
2 Swamp`,
  },
  {
    name: "Izzet Delver",
    format: "Legacy",
    list: `4 Delver of Secrets
4 Dragon's Rage Channeler
4 Murktide Regent
4 Brainstorm
4 Ponder
4 Lightning Bolt
4 Force of Will
4 Daze
3 Mishra's Bauble
2 Unholy Heat
2 Counterspell
3 Consider
4 Volcanic Island
4 Scalding Tarn
3 Polluted Delta
3 Misty Rainforest
3 Wasteland
1 Island`,
  },
  {
    name: "Sneak and Show",
    format: "Legacy",
    list: `4 Show and Tell
4 Sneak Attack
3 Emrakul, the Aeons Torn
2 Griselbrand
4 Brainstorm
4 Ponder
4 Force of Will
4 Lotus Petal
2 Spell Pierce
3 Daze
2 Intuition
4 Ancient Tomb
4 Volcanic Island
4 Scalding Tarn
3 Flooded Strand
1 Misty Rainforest
4 Island
4 City of Traitors`,
  },
  {
    name: "Rakdos Midrange",
    format: "Pioneer",
    list: `4 Thoughtseize
4 Fatal Push
2 Cut Down
2 Go for the Throat
4 Bloodtithe Harvester
4 Fable of the Mirror-Breaker
4 Sheoldred, the Apocalypse
3 Graveyard Trespasser
2 Bonecrusher Giant
2 Kolaghan's Command
2 Unlicensed Hearse
1 The Meathook Massacre
2 Duress
4 Blood Crypt
4 Sulfurous Springs
4 Haunted Ridge
2 Hive of the Eye Tyrant
2 Castle Locthwain
2 Takenuma, Abandoned Mire
4 Swamp
2 Mountain`,
  },
  {
    name: "Amulet Titan",
    format: "Modern",
    list: `4 Amulet of Vigor
4 Arboreal Grazer
4 Azusa, Lost but Seeking
4 Primeval Titan
4 Summoner's Pact
4 Spelunking
3 Dryad of the Ilysian Grove
2 Scapeshift
2 Cultivator Colossus
1 Aftermath Analyst
4 Urza's Saga
4 Gruul Turf
4 Simic Growth Chamber
1 Selesnya Sanctuary
2 Crumbling Vestige
4 Tolaria West
1 Slayers' Stronghold
1 Urza's Cave
1 Vesuva
2 Boseiju, Who Endures
4 Forest`,
  },
  {
    name: "Goblins",
    format: "Premodern",
    list: `4 Goblin Lackey
4 Goblin Matron
4 Goblin Piledriver
4 Goblin Ringleader
4 Goblin Warchief
4 Siege-Gang Commander
4 Gempalm Incinerator
4 Mogg Fanatic
2 Goblin Sharpshooter
2 Lightning Bolt
4 Rishadan Port
4 Wasteland
16 Mountain`,
  },
  {
    name: "Elves",
    format: "Pauper",
    list: `4 Llanowar Elves
4 Fyndhorn Elves
4 Elvish Mystic
4 Quirion Ranger
4 Birchlore Rangers
4 Lys Alana Huntmaster
4 Timberwatch Elf
4 Priest of Titania
4 Elvish Visionary
3 Distant Melody
4 Lead the Stampede
2 Wellwisher
15 Forest`,
  },
];

/** A random sample other than `exclude`, so "Another" always changes the list. */
export function randomSampleDeck(exclude?: SampleDeck): SampleDeck {
  const pool = exclude ? SAMPLE_DECKS.filter((d) => d !== exclude) : SAMPLE_DECKS;
  return pool[Math.floor(Math.random() * pool.length)];
}
