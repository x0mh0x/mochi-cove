import type { VillagerDef, VillagerId } from "../types/game";

export const VILLAGERS: Record<VillagerId, VillagerDef> = {
  biscuit: {
    id: "biscuit",
    name: "Biscuit",
    title: "Island Pastry Otter",
    speciesLabel: "Sea Otter",
    biome: "village",
    homePos: [-5.8, 2.2, -1.6],
    accentColor: "#ee7868",
    coatColor: "#c89b74",
    secondaryColor: "#fff4e6",
    lovedItems: ["berry_tart", "honey_mochi", "honeycomb"],
    likedItems: ["wild_berry", "coconut", "sunblossom", "coconut_smoothie"],
    bio: "Runs the Mochi Village Bakery with a whisk in one paw and warm cinnamon buns always cooling by the sill.",
    offlineGreetings: {
      morning: [
        "Morning, sunshine! The oven just chimed—the whole plaza smells like toasted butter and Blush Berries.",
        "Fresh dough rises best with a sea breeze! Ready to whisk up something sweet today?",
      ],
      sunset: [
        "Golden hour makes the bakery awning glow like apricot jam. Pull up a stool anytime!",
        "Just dusting off the counter after the afternoon rush. Want to bake a tart before the stars come out?",
      ],
      starlight: [
        "Shh, the sourdough starter is stargazing! Late-night mochi tastes extra cozy under lantern light.",
        "I saved a warm mug of vanilla milk by the window just in case you wandered past.",
      ],
    },
    offlineChatReplies: [
      {
        prompt: "What are you baking today?",
        reply:
          "Blush Berry Tarts! Clover dropped off a basket of berries this morning, though I think she ate half on the walk over.",
        mood: "cheerful",
      },
      {
        prompt: "Any island tips?",
        reply:
          "Try gliding from Starlight Peak down to the beach at sunset! And if you bake at my oven, villagers notice fresh treats right away.",
        mood: "helpful",
      },
      {
        prompt: "Tell me some village gossip!",
        reply:
          "Pip tried to balance a coconut on his surfboard yesterday and accidentally invented a new lagoon splash trick!",
        mood: "giggly",
      },
    ],
    offlineGiftReactions: {
      loved: [
        "Oh my whiskers!! You know my weakness—this is pure bakery perfection!",
        "My apron pockets are practically cheering! Thank you so, so much!",
      ],
      liked: [
        "Ooh, lovely! This is going straight into my special recipe tin.",
        "So thoughtful of you! You always brighten up the plaza.",
      ],
      okay: [
        "Aw, how sweet of you to bring a little keepsake by the bakery!",
        "Thank you, friend! Every little island treasure finds a home here.",
      ],
    },
    unlockMilestones: [
      { hearts: 2, label: "Bakery Bestie Badge" },
      { hearts: 5, label: "Secret Berry Tart Glaze" },
      { hearts: 8, label: "Golden Whisk Companion" },
    ],
  },

  pip: {
    id: "pip",
    name: "Pip",
    title: "Lagoon Wave Frog",
    speciesLabel: "Tree Frog",
    biome: "beach",
    homePos: [3.2, 1.35, 22.8],
    accentColor: "#4da9d6",
    coatColor: "#7dd48e",
    secondaryColor: "#e6fbec",
    lovedItems: ["coconut_smoothie", "coral_pearl", "lagoon_crab"],
    likedItems: ["seashell", "coconut", "shell_windchime", "driftwood"],
    bio: "Guards the Sunbeam Beach pier, collects tiny crab hats, and knows every tidal pool along the southern cove.",
    offlineGreetings: {
      morning: [
        "Ribbit-hey! Tide's super glassy this morning—saw three Pebble Crabs doing synchronized sideways hops!",
        "Sun's up, shells are gleaming! Grab a coconut if you need a mid-run refresher.",
      ],
      sunset: [
        "Best waves roll in when the water turns peach-pink! Have you climbed up near the Lighthouse yet?",
        "Sunset on the pier is undefeated. Even the seashells look like little coral lanterns!",
      ],
      starlight: [
        "Watch the lagoon at night—the waves ripple like spilled starlight. Super chill vibes, ribbit.",
        "Me and the crabs are having a midnight shell-polishing contest. You're winning just by hanging out!",
      ],
    },
    offlineChatReplies: [
      {
        prompt: "How's the surf?",
        reply:
          "Smooth as coconut pudding! If you wade out toward the sandbar, keep an eye out for shimmering Lagoon Pearls.",
        mood: "stoked",
      },
      {
        prompt: "What should I look for on the beach?",
        reply:
          "Coral Seashells and Driftwood wash up all along the shoreline, and Koji uses driftwood for awesome cabin lanterns.",
        mood: "chill",
      },
      {
        prompt: "What are the villagers up to?",
        reply:
          "Koji keeps squinting at my pier planks with his tape measure—pretty sure he's plotting a surprise hammock!",
        mood: "amused",
      },
    ],
    offlineGiftReactions: {
      loved: [
        "WHOA, mega score!! That's way cooler than a double-barrel wave, thank you!!",
        "Ribbit-tastic! Best gift on the whole archipelago!",
      ],
      liked: [
        "Sweet! Totally matches my beach vibe. Appreciate you!",
        "Nice find! Look how shiny it is in the sea breeze.",
      ],
      okay: [
        "Hey, thanks buddy! Always cool getting island mail from a friend.",
        "Neat! I'll keep it tucked under my surfboard fin for good luck.",
      ],
    },
    unlockMilestones: [
      { hearts: 2, label: "Pier Pal Fistbump" },
      { hearts: 5, label: "Tidal Pearl Radar" },
      { hearts: 8, label: "Lagoon Surf Buddy" },
    ],
  },

  mallow: {
    id: "mallow",
    name: "Mallow",
    title: "Peak Stargazer",
    speciesLabel: "Red Panda",
    biome: "peak",
    homePos: [20.5, 11.2, -18.8],
    accentColor: "#9c7cf0",
    coatColor: "#e67c5c",
    secondaryColor: "#fff0e2",
    lovedItems: ["starlight_tea", "star_shard", "starlight_telescope", "starlight_firefly"],
    likedItems: ["glow_mushroom", "honey_mochi", "driftwood_lantern"],
    bio: "Tends the Starlight Peak hot spring and charts constellations shaped like snacks from the hilltop gazebo.",
    offlineGreetings: {
      morning: [
        "Yaaawn... good morning! You made it all the way up the ridge! The morning mist looks like cotton candy from here.",
        "I just brewed a quiet pot of mountain tea. Look out over the village—you can see Biscuit's bakery chimney!",
      ],
      sunset: [
        "The sky turns apricot and violet up here first! Try leaping off the ridge with your leaf glider!",
        "My favorite constellation—the Sleepy Croissant—appears right above the lighthouse at dusk.",
      ],
      starlight: [
        "Look at those Starlight Fireflies dancing over the hot spring! This peak truly wakes up after dark.",
        "Welcome to the quietest bench in Mochi Cove. Every falling star feels close enough to catch.",
      ],
    },
    offlineChatReplies: [
      {
        prompt: "Do you like it up on Starlight Peak?",
        reply:
          "Oh, endlessly! The hot spring stays warm all year, and stepping off the cliff with a leaf glider feels like floating on tea steam.",
        mood: "dreamy",
      },
      {
        prompt: "What's special about Starlight Shards?",
        reply:
          "Tiny sparkles drift onto the peak at all hours. Steep one with a Glowcap Shroom at the bakery for the coziest Starlight Tea!",
        mood: "curious",
      },
      {
        prompt: "Have you heard from anyone below?",
        reply:
          "Clover waves a giant Sunblossom at me from the woods sometimes—I wave back with my brass telescope!",
        mood: "fond",
      },
    ],
    offlineGiftReactions: {
      loved: [
        "Gasp... it's positively luminous! My stargazing journal needs a whole new page for this!",
        "Oh! My fluffy tail is wagging at warp speed—thank you so much!",
      ],
      liked: [
        "How gentle and cozy! It feels right at home beside the observatory.",
        "Thank you! The mountain breeze seems warmer already.",
      ],
      okay: [
        "How kind of you to hike up here with a gift! Let's enjoy the view together.",
        "A sweet little token from down below—thank you!",
      ],
    },
    unlockMilestones: [
      { hearts: 2, label: "Constellation Sketch" },
      { hearts: 5, label: "Hot Spring Tea Recipe" },
      { hearts: 8, label: "Starlight Glider Blessing" },
    ],
  },

  clover: {
    id: "clover",
    name: "Clover",
    title: "Woods Botanist",
    speciesLabel: "Lop Bunny",
    biome: "woods",
    homePos: [-20.5, 4.3, -8.5],
    accentColor: "#5bb88a",
    coatColor: "#f7ead9",
    secondaryColor: "#ffd6df",
    lovedItems: ["flower_crown", "monarch_butterfly", "sakura_rug", "wild_berry"],
    likedItems: ["sunblossom", "glow_mushroom", "honeycomb", "berry_tart"],
    bio: "Catalogs every wildflower, berry bush, and fluttering butterfly across Whispering Woods in a ribbon-tied field book.",
    offlineGreetings: {
      morning: [
        "Oh, hello there! The morning dew makes the Glowcap Shrooms sparkle like tiny lavender teacups!",
        "My ears twitched the moment you stepped into the woods—looking for berries or butterflies?",
      ],
      sunset: [
        "Amber sunbeams slipping between the sakura trees are my favorite thing to press into my sketchbook.",
        "Careful by the mossy hollows—the wild berries look extra plump right before dusk!",
      ],
      starlight: [
        "The mushrooms light up the forest paths so gently at night. Isn't Whispering Woods peaceful?",
        "I tucked a Sunblossom behind my ear so the moths have a cozy landing pad.",
      ],
    },
    offlineChatReplies: [
      {
        prompt: "What grows in Whispering Woods?",
        reply:
          "Blush Berries, golden Clover Honey, and Glowcap Shrooms! Oh, and Sunburst Butterflies adore dancing around the clearings.",
        mood: "excited",
      },
      {
        prompt: "How do I decorate visitor cabins?",
        reply:
          "Craft lanterns, rugs, or armchairs at Koji's workbench, then walk over to one of the plaza cabin decks and press Decorate!",
        mood: "helpful",
      },
      {
        prompt: "What's Biscuit baking?",
        reply:
          "Biscuit promised to save me a warm Honey Mochi if I stop nibbling the garnish berries before arriving!",
        mood: "shy",
      },
    ],
    offlineGiftReactions: {
      loved: [
        "Eeeep! Look at the colors! I'm pressing a sketch of this into page one of my field journal!",
        "You remembered my favorites?! Oh, thank you—my ears are practically doing cartwheels!",
      ],
      liked: [
        "Oh, how lovely! Nature's finest work, right here in my paws.",
        "Thank you! It smells so fresh and peaceful.",
      ],
      okay: [
        "Aw, how thoughtful! Everything on this island has a story if you look closely.",
        "Thank you kindly, neighbor!",
      ],
    },
    unlockMilestones: [
      { hearts: 2, label: "Botanist Pressed Ribbon" },
      { hearts: 5, label: "Butterfly Whisperer Tip" },
      { hearts: 8, label: "Sakura Meadow Crown" },
    ],
  },

  koji: {
    id: "koji",
    name: "Koji",
    title: "Island Carpenter",
    speciesLabel: "Shiba Inu",
    biome: "village",
    homePos: [6.8, 2.2, -1.5],
    accentColor: "#e89b3c",
    coatColor: "#e6a766",
    secondaryColor: "#fff4e6",
    lovedItems: ["cozy_armchair", "driftwood_lantern", "driftwood", "honey_mochi"],
    likedItems: ["seashell", "star_shard", "shell_windchime", "berry_tart"],
    bio: "Master builder of Mochi Village! Keeps the Craft Workbench stocked and helps decorate the two Visitor Cabins on the plaza.",
    offlineGreetings: {
      morning: [
        "Yo, builder! Workbench is oiled, sandpaper's ready, and both Visitor Cabins are waiting for your cozy touch!",
        "Nothing beats the sound of morning hammering—except maybe Biscuit's berry tarts drifting across the plaza.",
      ],
      sunset: [
        "Nothing beats hanging a fresh Driftwood Lantern on a cabin deck right before twilight hits.",
        "Saw you exploring the island! Bring any driftwood, shells, or blossoms back here and we'll craft something iconic.",
      ],
      starlight: [
        "Evening, neighbor! The plaza lanterns look mighty fine tonight. Feel like placing a telescope on a cabin deck?",
        "Even carpenters take a break under the stars. Grab a Honey Mochi and admire our little village!",
      ],
    },
    offlineChatReplies: [
      {
        prompt: "Tell me about the Visitor Cabins!",
        reply:
          "We've got Meadow Cabin on the west plaza and Breeze Cabin on the east! Craft furniture at my bench, walk onto a cabin deck, and decorate to boost its Cozy Score!",
        mood: "proud",
      },
      {
        prompt: "What happens with Colab 3D assets?",
        reply:
          "Ooh, pro tip! Open Settings -> Asset Studio to run our Google Colab notebook and drop custom .glb buildings or villagers straight onto the island!",
        mood: "inventive",
      },
      {
        prompt: "Any gossip from the plaza?",
        reply:
          "Mallow asked if I could build an escalator up Starlight Peak. Told her leaf-gliding down is half the charm!",
        mood: "laughing",
      },
    ],
    offlineGiftReactions: {
      loved: [
        "Bark-yeah!! Now THAT is top-shelf island craftsmanship! You've got an architect's eye!",
        "Whoa, seriously?! Best gift since I finished the Sunbeam Pier!",
      ],
      liked: [
        "Solid material! Gonna put this to great use right at the workbench.",
        "Hey, much appreciated! You keep this island running smooth.",
      ],
      okay: [
        "Thanks, neighbor! Always good to swap keepsakes around the plaza.",
        "Appreciate it! Let me know whenever you want to spruce up a cabin.",
      ],
    },
    unlockMilestones: [
      { hearts: 2, label: "Carpenter Tape Measure" },
      { hearts: 5, label: "Cozy Cabin Blueprint" },
      { hearts: 8, label: "Master Builder Hammer" },
    ],
  },
};

export const VILLAGER_LIST: VillagerDef[] = Object.values(VILLAGERS);
