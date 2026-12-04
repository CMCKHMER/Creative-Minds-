/* ================================================================
   THE HOLLOW BELOW — story.js
   Pure story data: images, the scene graph, the ending list.
   Edit this file to change the book. The engine (engine.js) reads it.
   Scene schema:
     chapter, title, art, artSeed, resonance (0-5), sounds[], text[],
     image (optional URL), customArt (bool), shake (bool),
     effects: { addItems: [], setFlag: 'flag' },
     ending: 'Name' (terminates; choices should be empty), OR
     choices: [{ text, next,
                 requireItem: 'Name' | ['A','B'],   // shown only if held
                 forbidItem: 'Name' | ['A','B'],    // hidden if held
                 requireFlag: 'flag' | ['a','b'],   // shown only if flag(s) set
                 forbidFlag: 'flag' | ['a','b'],    // hidden if flag(s) set
                 hideIfFlag: 'flag',                // hidden once flag set (alias)
                 requireRes: n, maxRes: n,          // shown only if resonance in range
                 condition: function(state) {} }]   // legacy custom gate
   ================================================================ */

var BOOK_IMAGES = {
 cover: 'assets/cover.jpg',
 threshold: 'assets/threshold.jpg',
 corridor: 'assets/corridor.jpg',
 laboratory: 'assets/laboratory.jpg',
 deep: 'assets/deep.jpg',
 control: 'assets/control.jpg'
};

/* ================= STORY GRAPH ================= */

var STORY = {
 start: {
  chapter: "Chapter I",
  title: "The Threshold",
  image: BOOK_IMAGES.threshold,
  customArt: true,
  art: "dark",
  artSeed: 42,
  resonance: 1,
  sounds: [{
   type: "breathing",
   delay: 2000
  }],
  text: ["The road ended two miles back. Beyond that, nothing but dead grass and the steady push of wind from the north. You stand before a chain-link fence crowned with rusted barbed wire, behind which a concrete stairwell plunges into the earth like a wound in the ground.", "The sign \u2014 \"FACILITY 7 \u2014 AUTHORIZED PERSONNEL ONLY\" \u2014 hangs by one corner, creaking in the wind. Below it, someone has scratched words into the concrete with something sharp: DON'T GO DOWN.", "Three years ago, your father disappeared here. The official story is a structural collapse. But you've read his final notes \u2014 the ones he hid in the false bottom of his desk. They spoke of something he'd found. Something alive beneath the bedrock. Something that was growing.", "The fence has been bent outward in one place, as if something heavy pushed through from underground."],
  choices: [{
   text: "Force the heavy door at the bottom of the stairs",
   next: "force_door"
  }, {
   text: "Follow the fence line \u2014 look for another way in",
   next: "search_around"
  }, {
   text: "Turn back. This was a mistake.",
   next: "turn_back"
  }]
 },
 force_door: {
  image: BOOK_IMAGES.corridor,
  customArt: true,
  chapter: "Chapter I",
  title: "Breaking Point",
  art: "dark",
  artSeed: 77,
  resonance: 2,
  shake: true,
  sounds: [{
   type: "door",
   delay: 300
  }, {
   type: "rumble",
   delay: 1200
  }],
  text: ["You descend the stairs, each step echoing off concrete walls slick with condensation. The door at the bottom is steel, painted the dull green of military surplus, with a wheel lock seized by decades of rust.", "You brace your shoulder against it and push. For a long moment, nothing. Then a sound \u2014 a deep, organic crack, like bone breaking \u2014 and the door swings inward. The air that rushes out is warm. Wrong. It smells of copper and something sweeter underneath. Something organic.", "Red emergency lights stutter to life deep below, casting a bloody glow on the walls. Then they die. In the darkness that follows, you hear something that makes your skin crawl: a long, slow exhalation. Not yours."],
  choices: [{
   text: "Move fast \u2014 get deeper before it knows where you are",
   next: "after_entrance"
  }, {
   text: "Freeze. Press yourself flat against the wall.",
   next: "hide_wait"
  }]
 },
 search_around: {
  image: BOOK_IMAGES.threshold,
  customArt: true,
  chapter: "Chapter I",
  title: "The Long Way",
  art: "dark",
  artSeed: 33,
  resonance: 1,
  sounds: [{
   type: "drip",
   delay: 800
  }, {
   type: "drip",
   delay: 2200
  }],
  text: ["You walk the perimeter, fingers trailing the chain-link. The wind dies. In the silence, you can hear something from below \u2014 a low, rhythmic pulse, like a heartbeat amplified through rock. You feel it in your teeth.", "Halfway around the east side, you find a ventilation grate roughly two feet square. The bolts are corroded to stubs. Through the slats, cool air moves in steady gusts \u2014 the facility is still breathing.", "Something catches your eye scratched into the concrete beside the grate: a child's drawing. A circle with lines radiating from it, like a sun. Underneath, in a child's handwriting: \"The nice man under the floor.\" Your father's facility had a daycare. You'd forgotten about that."],
  choices: [{
   text: "Pull the grate free and crawl inside",
   next: "crawl_vent"
  }, {
   text: "This is wrong. Go back and try the main door.",
   next: "too_narrow"
  }]
 },
 turn_back: {
  image: BOOK_IMAGES.threshold,
  customArt: true,
  chapter: "Chapter I",
  title: "Second Thoughts",
  art: "dark",
  artSeed: 55,
  resonance: 1,
  sounds: [{
   type: "whisper",
   delay: 1500
  }],
  text: ["You take a step back. Then another. The fence seems to lean toward you, though you know it can't. The wind picks up, carrying with it a subsonic hum that vibrates in your chest like a second heartbeat.", "\"Don't go.\"", "The voice is clear. Female. Close \u2014 not from below, but from beside you. You spin, but there's no one. The dead grass stretches flat and grey in every direction. The hum intensifies, and with it comes a pressure behind your eyes, like something trying to push through from inside your skull.", "\"Please. I've been waiting so long.\""],
  choices: [{
   text: "Stop. Listen. Answer her.",
   next: "hear_voice"
  }, {
   text: "Keep walking. Don't look back.",
   next: "keep_walking"
  }]
 },
 keep_walking: {
  image: BOOK_IMAGES.threshold,
  customArt: true,
  chapter: "Ending",
  title: "The Road Home",
  art: "void",
  artSeed: 11,
  resonance: 0,
  ending: "The Road Home",
  sounds: [{
   type: "powerdown",
   delay: 500
  }],
  text: ["You walk. The hum fades. The facility grows smaller. By the time you reach your car, your hands have stopped shaking, and you tell yourself it was the wind. Just the wind.", "You drive home in silence. That night, you dream of corridors that go down forever, and a voice calling your name in the dark. You wake at 3 AM with your nose bleeding. The sheets are stained red.", "In the morning, you burn your father's notes in the backyard. The fire smells like copper. For the rest of your life, you'll hear it \u2014 just at the edge of perception, in quiet rooms and empty halls \u2014 that low, patient hum. Calling you back.", "Some doors, once opened, can never be closed again. You just learn to stop listening. Mostly."],
  choices: []
 },
 after_entrance: {
  chapter: "Chapter II",
  title: "The Throat",
  image: BOOK_IMAGES.corridor,
  customArt: true,
  art: "dark",
  artSeed: 88,
  resonance: 3,
  sounds: [{
   type: "footstep",
   delay: 200
  }, {
   type: "footstep",
   delay: 600
  }, {
   type: "footstep",
   delay: 1000
  }, {
   type: "drip",
   delay: 1800
  }, {
   type: "whisper",
   delay: 3000
  }],
  text: ["You move fast, flashlight beam bouncing off walls that glisten with moisture. The corridor ahead stretches into darkness, and the warm air grows thicker with each step \u2014 thick enough to taste, like breathing through wet cloth.", "Doors line both sides, most sealed with red tape that has faded to the color of old dried blood. Some of the tape has been torn. Behind one door, you hear a rhythmic tapping. Behind another, something that might be breathing.", "Then the lights come on \u2014 not the emergency red, but a sickly amber, flickering in a pattern that seems almost deliberate. Like a heartbeat. The corridor ends at a T-junction. Left leads deeper. Right leads to what a faded sign calls \"SUB-LEVEL 2 \u2014 LABORATORIES.\"", "On the wall beside the junction, written in something dark and smeared, are the words: IT SEES THROUGH YOUR EYES."],
  choices: [{
   text: "Go left \u2014 deeper into the facility",
   next: "dripping_tunnel"
  }, {
   text: "Go right \u2014 find the laboratories",
   next: "lab_approach"
  }]
 },
 hide_wait: {
  image: BOOK_IMAGES.corridor,
  customArt: true,
  chapter: "Chapter II",
  title: "Stillness",
  art: "void",
  artSeed: 66,
  resonance: 3,
  sounds: [{
   type: "heartbeat",
   delay: 400
  }, {
   type: "heartbeat",
   delay: 1400
  }, {
   type: "metal",
   delay: 2800
  }],
  text: ["You press yourself flat against the cold concrete and hold your breath until your lungs burn. The darkness is absolute \u2014 you've killed the flashlight, and even with your eyes adjusted, you can't see your hand in front of your face.", "A minute passes. Two. The warm air moves against your face in slow waves, and you realize with sick certainty that something is standing very close to you, breathing in the same rhythm you are.", "Then the wet dragging sound starts. Heavy. Slow. It moves past you \u2014 close enough that you feel the air displace as it passes \u2014 and continues down the corridor. You hear it stop. You hear it turn. And then, impossibly, you hear it speak in a voice that sounds like yours: \"I know you're there.\"", "It doesn't come back. It doesn't need to. It knows where you are."],
  choices: [{
   text: "Run for the laboratories \u2014 you need to find answers",
   next: "lab_approach"
  }, {
   text: "Go deeper \u2014 follow where it went",
   next: "dripping_tunnel"
  }]
 },
 crawl_vent: {
  image: BOOK_IMAGES.corridor,
  customArt: true,
  chapter: "Chapter II",
  title: "Tight Squeeze",
  art: "dark",
  artSeed: 44,
  resonance: 3,
  sounds: [{
   type: "metal",
   delay: 200
  }, {
   type: "breathing",
   delay: 1500
  }, {
   type: "static",
   delay: 3500
  }],
  text: ["The grate comes away in your hands, and you lower yourself into the shaft. It's narrower than you expected \u2014 your shoulders scrape both walls, and the metal is warm against your palms. Too warm. As if something inside the walls is generating heat.", "You crawl in darkness for what feels like ten minutes. The shaft bends, drops, bends again. And then you hear it ahead: a sound like wind chimes made of bone, delicate and wrong.", "A vent slat below you lets in amber light. You peer through into a vast laboratory space \u2014 far larger than the building above could contain. Equipment hums. Monitors glow. And in the center of the room, beneath a tarp the size of a car, something rises and falls with slow, mechanical breathing.", "On a monitor nearby, a waveform pulses in a rhythm you recognize. It's the same frequency your father described in his notes. The Resonance. And it's getting stronger."],
  choices: [{
   text: "Drop down into the lab",
   next: "lab_main"
  }, {
   text: "Keep crawling \u2014 find another way out",
   next: "dark_corridor_vent"
  }]
 },
 too_narrow: {
  image: BOOK_IMAGES.corridor,
  customArt: true,
  chapter: "Chapter I",
  title: "The Door It Is",
  art: "dark",
  artSeed: 22,
  resonance: 2,
  shake: true,
  sounds: [{
   type: "door",
   delay: 400
  }, {
   type: "rumble",
   delay: 1500
  }],
  text: ["You stare at the narrow shaft and something primal in you says no. Not that way. You return to the main entrance and descend the stairs. The steel door at the bottom is even more imposing up close \u2014 pitted with corrosion, streaked with something dark that might be rust and might not be.", "You put your weight against it. For a horrible moment, nothing happens. Then the rust gives with a sound like screaming, and the door swings open to reveal darkness and warm, copper-scented air."],
  choices: [{
   text: "Step inside",
   next: "after_entrance"
  }]
 },
 hear_voice: {
  image: BOOK_IMAGES.corridor,
  customArt: true,
  chapter: "Chapter I",
  title: "The Caller",
  art: "red",
  artSeed: 99,
  resonance: 2,
  sounds: [{
   type: "whisper",
   delay: 600
  }, {
   type: "whisper",
   delay: 2400
  }],
  text: ["\"Hello?\" Your voice comes out smaller than you intended. The hum stops. The silence that replaces it is worse \u2014 thick, expectant, like the air before a storm.", "\"You're Marcus's child.\" Not a question. A figure detaches itself from the shadow of the eastern wall \u2014 a woman in a faded lab coat, her hair white at the temples, one eye clouded with a milky film. The other eye is sharp and dark and fixed on you with an intensity that makes you want to step back.", "\"I'm Dr. Elena Voss. I worked with your father.\" She holds up her hands, palms out. The right hand is missing two fingers. \"I know what you're thinking. You're thinking that's impossible, because everyone who worked at Facility 7 is dead.\" A thin smile. \"Almost everyone.\"", "\"Your father left something for you. But to get it, you'll have to come inside. And once you see what's down there...\" She pauses. The smile fades. \"Once you see it, you can't unsee it. Trust me. I've tried.\""],
  choices: [{
   text: "Follow her inside",
   next: "follow_stranger"
  }, {
   text: "Demand to know what happened to your father first",
   next: "demand_answers"
  }]
 },
 dripping_tunnel: {
  image: BOOK_IMAGES.deep,
  customArt: true,
  chapter: "Chapter II",
  title: "The Throat",
  art: "cave",
  artSeed: 70,
  resonance: 3,
  sounds: [{
   type: "drip",
   delay: 100
  }, {
   type: "drip",
   delay: 700
  }, {
   type: "drip",
   delay: 1300
  }, {
   type: "footstep",
   delay: 2000
  }, {
   type: "footstep",
   delay: 2500
  }, {
   type: "breathing",
   delay: 3800
  }],
  text: ["The corridor descends at a steep angle. The walls change from poured concrete to raw stone, then to something in between \u2014 as if the concrete is being slowly absorbed by the rock itself. Water drips from the ceiling in a steady, irregular rhythm. Drip. Drip-drip. Drip.", "Your flashlight catches something on the wall and you stop. Handprints. Dozens of them, pressed into a dark stain that has hardened like shellac. They're all the same size \u2014 a child's hands. They go on for twenty feet, getting smaller and smaller as they descend, as if the child was being pulled deeper into the earth.", "The corridor opens into a natural cavern, and the sound changes. The dripping stops. In its place, you hear something that makes your blood freeze: the sound of many people breathing in unison. Slow. Deep. Asleep.", "Ahead, a metal walkway spans a gap in the cavern floor. Below it, in the darkness, something moves."],
  choices: [{
   text: "Cross the walkway carefully",
   next: "shadow_figure"
  }, {
   text: "There has to be another way \u2014 search the cavern walls",
   next: "cave_passage"
  }]
 },
 shadow_figure: {
  image: BOOK_IMAGES.deep,
  customArt: true,
  chapter: "Chapter III",
  title: "First Sight",
  art: "chaos",
  artSeed: 13,
  resonance: 4,
  shake: true,
  sounds: [{
   type: "heartbeat",
   delay: 200
  }, {
   type: "sting",
   delay: 1800
  }, {
   type: "breathing",
   delay: 3000
  }],
  text: ["Halfway across the walkway, your flashlight beam finds it. Standing at the far end, perfectly still, facing you. It's roughly human in shape \u2014 tall, thin, with arms too long for its body. Its skin is the color of wet stone, and it has no face. Just a smooth, pale surface where features should be.", "You stop breathing. It tilts its head, like a dog hearing a new sound. Then, slowly, features begin to push through the skin from underneath. Two dark depressions where eyes should be. A slit that opens into something like a mouth. And then \u2014 God help you \u2014 it smiles. The mouth stretches too wide, revealing rows of small, flat teeth like a fish.", "It raises one long arm and points at you. Not at your body. At your face. And then it speaks in a voice that sounds like your father's, dead and dry: \"You have his eyes.\"", "The walkway groans beneath your feet."],
  choices: [{
   text: "Run. Run back the way you came.",
   next: "lab_approach"
  }, {
   text: "Stand your ground. It hasn't attacked.",
   next: "creature_spares"
  }]
 },
 creature_spares: {
  image: BOOK_IMAGES.deep,
  customArt: true,
  chapter: "Chapter III",
  title: "Mercy",
  art: "red",
  artSeed: 37,
  resonance: 4,
  sounds: [{
   type: "whisper",
   delay: 500
  }, {
   type: "breathing",
   delay: 2000
  }],
  text: ["You force yourself to stay still. Every nerve screams at you to run, but something deeper \u2014 something instinctive \u2014 tells you that moving would be a mistake.", "The thing watches you for what feels like minutes. The face it's grown is already beginning to smooth back into featurelessness, as if maintaining it takes effort. It lowers its arm. Then it turns \u2014 not away from you, but to the side \u2014 and walks into the darkness with a strange, loping gait, like a man on stilts.", "Where it pointed, scratched into the rock wall, you see a symbol: a circle with a vertical line through it. Below it, in your father's handwriting: \"They remember. They grieve. They are not the enemy.\"", "A path opens to your right, lit by the same amber glow as the laboratories above."],
  effects: {
   setFlag: "spared_creature"
  },
  choices: [{
   text: "Follow the light to the laboratories",
   next: "lab_main"
  }]
 },
 cave_passage: {
  image: BOOK_IMAGES.deep,
  customArt: true,
  chapter: "Chapter II",
  title: "The Crack",
  art: "cave",
  artSeed: 81,
  resonance: 3,
  sounds: [{
   type: "metal",
   delay: 300
  }, {
   type: "drip",
   delay: 1200
  }],
  text: ["You press yourself against the cavern wall and feel for cracks in the stone. Your fingers find a gap just wide enough \u2014 a natural fissure that angles upward. You squeeze through, stone scraping your back and shoulders, and emerge in a maintenance tunnel that smells of machine oil and something sweeter.", "Emergency lighting runs along the floor in a sickly amber line, leading left. The walls are covered in pipes, some of which vibrate with a frequency you can feel in your bones. The Resonance. You're closer to its source.", "A door ahead reads \"SUPPLY \u2014 SUB-LEVEL 2.\""],
  choices: [{
   text: "Search the supply room",
   next: "storage_room"
  }, {
   text: "Skip it \u2014 head straight for the main lab",
   next: "lab_approach"
  }]
 },
 lab_approach: {
  image: BOOK_IMAGES.laboratory,
  customArt: true,
  chapter: "Chapter III",
  title: "Approach",
  art: "green",
  artSeed: 56,
  resonance: 3,
  sounds: [{
   type: "static",
   delay: 400
  }, {
   type: "glitch",
   delay: 2000
  }, {
   type: "heartbeat",
   delay: 3200
  }],
  text: ["The laboratory wing announces itself with a change in the air \u2014 cooler here, drier, recirculated. The amber emergency strips on the floor lead to a heavy door marked \"LAB A \u2014 RESTRICTED ACCESS.\" The electronic lock is dead, but the door is ajar.", "Through the gap, you can see monitors glowing, equipment humming. Someone has been maintaining this place. The dust on the floor shows footprints \u2014 small, deliberate, recent.", "To your left, another door: \"SUPPLY \u2014 SUB-LEVEL 2.\" It, too, stands slightly open."],
  choices: [{
   text: "Enter Lab A",
   next: "lab_main"
  }, {
   text: "Check the supply room first",
   next: "storage_room"
  }]
 },
 dark_corridor_vent: {
  image: BOOK_IMAGES.corridor,
  customArt: true,
  chapter: "Chapter II",
  title: "The Corridor",
  art: "dark",
  artSeed: 19,
  resonance: 3,
  sounds: [{
   type: "footstep",
   delay: 300
  }, {
   type: "footstep",
   delay: 800
  }, {
   type: "drip",
   delay: 1500
  }],
  text: ["You crawl past the lab vent and find another opening that drops you into a side corridor. The air here is warmer, thick with copper and ozone. Pipes line the walls, vibrating at a frequency that makes your fillings ache.", "Faded safety posters show evacuation routes that all converge on a single point deep below. Someone has drawn over them in red marker, adding a single destination to every route: DOWN.", "Ahead, a door marked \"SUPPLY\" stands ajar."],
  choices: [{
   text: "Search the supply room",
   next: "storage_room"
  }, {
   text: "Head for the main lab",
   next: "lab_approach"
  }]
 },
 lab_main: {
  image: BOOK_IMAGES.laboratory,
  customArt: true,
  chapter: "Chapter III",
  title: "Lab A",
  art: "green",
  artSeed: 91,
  resonance: 4,
  sounds: [{
   type: "static",
   delay: 300
  }, {
   type: "breathing",
   delay: 2000
  }, {
   type: "heartbeat",
   delay: 4000
  }],
  text: ["The laboratory is vast. Far too vast. You count the paces \u2014 sixty feet from wall to wall \u2014 but the building above couldn't contain more than thirty. The ceiling is lost in shadow. Equipment hums in organized rows, and monitors display cascading data that hasn't stopped in three years.", "In the center of the room, beneath a tarp stained with dark streaks, something rises and falls with slow, rhythmic breathing. The tarp pulses with each breath, and beneath the fabric you can see the suggestion of shapes \u2014 organic curves intersecting with geometric edges, as if flesh and metal have grown together.", "Your father's workstation is against the far wall. Papers are scattered everywhere, and a digital recorder sits atop the pile, its battery indicator still showing green. The tarp shifts. Something beneath it turns toward you.", "On the desk, you notice a faded photograph tucked under a keyboard: your father, younger, standing in this very lab, smiling. Behind him, the tarp is much smaller."],
  choices: [{
   text: "Go to your father's workstation",
   next: "discover_experiment"
  }, {
   text: "Pull back the tarp",
   next: "under_tarp"
  }]
 },
 storage_room: {
  image: BOOK_IMAGES.laboratory,
  customArt: true,
  chapter: "Chapter II",
  title: "Supplies",
  art: "dark",
  artSeed: 63,
  resonance: 3,
  sounds: [{
   type: "metal",
   delay: 200
  }, {
   type: "drip",
   delay: 1000
  }],
  text: ["The supply room has been ransacked \u2014 shelves overturned, containers smashed. But in the chaos, you find what someone was looking for and didn't take: a high-powered flashlight, a keycard printed with \"DR. M. HARLOW \u2014 LEVEL 3 ACCESS,\" and a first aid kit.", "Behind a fallen shelf, you find a leather journal. Your father's handwriting fills every page, growing increasingly erratic as the entries progress."],
  effects: {
   addItems: ["Flashlight", "Keycard", "Journal"]
  },
  choices: [{
   text: "Read the journal now",
   next: "read_journal"
  }, {
   text: "Take everything and move to the lab",
   next: "lab_main"
  }]
 },
 read_journal: {
  image: BOOK_IMAGES.laboratory,
  customArt: true,
  chapter: "Chapter II",
  title: "Your Father's Words",
  art: "red",
  artSeed: 48,
  resonance: 4,
  sounds: [{
   type: "whisper",
   delay: 600
  }, {
   type: "heartbeat",
   delay: 2500
  }, {
   type: "static",
   delay: 4500
  }],
  text: ["\"Day 1: The geological survey confirmed it. There's a cavity below the facility \u2014 natural, enormous, extending at least two kilometers down. And it's producing a frequency. Not geological. Biological. Something down there is singing.\"", "\"Day 47: Subject 3 responded to the frequency within 12 hours. Cellular regeneration at 400% baseline. The wounds closed. New tissue grew where there was none. Elena wants to publish. I told her not yet. There's something about the way Subject 3 looks at us now. Like it's studying us back.\"", "\"Day 103: It's not regeneration. It's replacement. The new tissue isn't human. Subject 7 broke containment at 0300. It didn't run. It stood in the corridor and smiled at the security camera for six hours. Then it spoke. It knew our names.\"", "\"Day 114: The frequency is rising. The things below are waking up. I've built an amplifier \u2014 not to strengthen the signal, but to reverse it. If I can invert the waveform, I can put them back to sleep. But the machine... it's changing. Growing. I don't think I built it anymore. I think it built me.\"", "The final entry is a single line, written in letters that shake across the page: \"THE FREQUENCY IS A DOOR. AND IT'S OPENING.\""],
  effects: {
   setFlag: "read_notes"
  },
  choices: [{
   text: "Head to the lab with this knowledge",
   next: "lab_main"
  }]
 },
 discover_experiment: {
  image: BOOK_IMAGES.laboratory,
  customArt: true,
  chapter: "Chapter III",
  title: "The Workstation",
  art: "green",
  artSeed: 74,
  resonance: 4,
  sounds: [{
   type: "static",
   delay: 300
  }, {
   type: "whisper",
   delay: 1800
  }, {
   type: "heartbeat",
   delay: 3500
  }],
  text: ["Your father's desk is a chaos of coffee-stained printouts and equations that devolve into frantic scribbling. The digital recorder sits on top. You press play.", "\"If you're hearing this, containment failed. The machine wasn't supposed to do this. The Resonance isn't just a frequency \u2014 it's a signal. Something beneath the bedrock has been broadcasting for millennia. We didn't discover it. It allowed itself to be found.\" A pause. Paper rustling. \"I've hidden the shutdown codes in the control room. Level 3 access. If you can get there, you can reverse the signal. But you need to understand: the things down here aren't monsters. They're... mourners. They've been calling out for so long that they've forgotten what they're mourning. And now they think we're the answer.\"", "Another pause. His voice drops. \"I'm going down to try to communicate one last time. If I don't come back \u2014 don't open the tarp. Whatever you do, don't open the tarp.\"", "A door at the back of the lab reads \"CONTROL ROOM \u2014 LEVEL 3 ACCESS.\""],
  choices: [{
   text: "Use your keycard and go to the control room",
   next: "control_room",
   requireItem: "Keycard"
  }, {
   text: "Force the lock and go to the control room",
   next: "control_room_nokey",
   forbidItem: "Keycard"
  }, {
   text: "Lift the recorder to the chamber and answer the signal",
   next: "answer_signal",
   requireFlag: ["read_notes", "spared_creature"]
  }, {
   text: "Go deeper \u2014 find the source of the Resonance",
   next: "ending_creature"
  }]
 },
 answer_signal: {
  image: BOOK_IMAGES.control,
  customArt: true,
  chapter: "Chapter IV",
  title: "The Reply",
  art: "cave",
  artSeed: 29,
  resonance: 5,
  sounds: [{
   type: "static",
   delay: 300
  }, {
   type: "whisper",
   delay: 1600
  }, {
   type: "heartbeat",
   delay: 2800
  }, {
   type: "breathing",
   delay: 4200
  }],
  text: [
   "You lift the recorder and hold it toward the tarp like an offering. Your father's voice fills the lab \u2014 Day 1, Day 47, Day 103 \u2014 and beneath the fabric, the breathing slows until it matches his cadence, syllable for syllable, like a congregation following a familiar hymn.",
   "When the recording ends, the silence has a shape. So you speak into it. You tell them about the drawing scratched beside the vent \u2014 the circle with lines radiating from it, the sun a child drew for the nice man under the floor. You tell them the journal called them mourners, not monsters. Your voice sounds small in the vast machine dark, and it does not echo, because something is listening too carefully to let it.",
   "Then the monitors change. The waveform stops screaming and begins to bend \u2014 not inverting, answering \u2014 folding your small voice into its ancient signal until you can't tell which frequencies are the machine's and which are yours. On the screen, the word GESTATING flickers, and for one moment it spells something else: LISTENING.",
   "The tarp sinks still. And in the warmth that spreads through the room \u2014 the wrong, sweet, floral warmth \u2014 you feel something you have not felt since you first read your father's notes. Not fear. Not grief. Recognition."
  ],
  choices: [{
   text: "Stay. Let the signal finish what it is becoming.",
   next: "ending_listener"
  }, {
   text: "Put the recorder down and step back",
   next: "lab_main"
  }]
 },
 control_room_nokey: {
  image: BOOK_IMAGES.control,
  customArt: true,
  chapter: "Chapter IV",
  title: "Forced Entry",
  art: "red",
  artSeed: 82,
  resonance: 5,
  shake: true,
  sounds: [{
   type: "metal",
   delay: 200
  }, {
   type: "sting",
   delay: 800
  }, {
   type: "scream",
   delay: 1500
  }],
  text: ["You slam your shoulder into the control room door. Once. Twice. On the third attempt, the lock mechanism shears and the door crashes inward. Alarms you didn't know were still functional scream to life \u2014 a rising, falling wail that cuts through the facility like a knife.", "Inside, the control room is a watchtower overlooking the lab below. Through reinforced glass, you can see the tarp \u2014 and the shape beneath it has stopped breathing. It's sitting up.", "Three screens glow on the console. One shows a seismic map. One shows your father's personnel file, marked DECEASED. The third shows the camera feed from the stairwell you entered through. Something is standing there, looking up at the camera with your father's face. It raises one finger to where its lips should be.", "Shhh."],
  choices: [{
   text: "Access the evacuation protocols and run",
   next: "ending_escape"
  }, {
   text: "Broadcast the data to the outside world",
   next: "ending_truth"
  }, {
   text: "Go down to confront it",
   next: "ending_creature"
  }]
 },
 under_tarp: {
  image: BOOK_IMAGES.deep,
  customArt: true,
  chapter: "Chapter III",
  title: "Revelation",
  art: "chaos",
  artSeed: 27,
  resonance: 5,
  shake: true,
  sounds: [{
   type: "heartbeat",
   delay: 200
  }, {
   type: "sting",
   delay: 1200
  }, {
   type: "scream",
   delay: 2000
  }, {
   type: "breathing",
   delay: 3500
  }],
  text: ["You grab the tarp and pull. The fabric falls away and the smell hits you \u2014 copper and ozone and something floral, something sweet, something that doesn't belong underground. The machine beneath is not what you expected.", "It's alive. Metal and flesh intertwined in a structure that pulses with bioluminescent light \u2014 blue-green veins running through dark organic mass, centered around a chamber where something floats in clear fluid. A human shape. No \u2014 several human shapes, merged, their features blurred as if they're slowly dissolving into each other.", "A screen on the machine's surface displays a single word: GESTATING. Below it, a progress bar: 87%.", "The merged faces turn toward you. Your father's eyes \u2014 you'd know them anywhere \u2014 open inside the mass. His mouth moves, and the machine speaks in a chorus of voices: \"Don't be afraid. It doesn't hurt anymore. It feels like singing.\"", "The machine shudders. Somewhere in the walls, pipes scream."],
  choices: [{
   text: "Find the control room and shut this down",
   next: "control_room"
  }, {
   text: "Destroy it now \u2014 rip out the cables",
   next: "ending_escape"
  }]
 },
 control_room: {
  image: BOOK_IMAGES.control,
  customArt: true,
  chapter: "Chapter IV",
  title: "The Nerve Center",
  art: "green",
  artSeed: 35,
  resonance: 5,
  sounds: [{
   type: "static",
   delay: 300
  }, {
   type: "glitch",
   delay: 1500
  }, {
   type: "heartbeat",
   delay: 2800
  }, {
   type: "whisper",
   delay: 4200
  }],
  text: ["The control room sits above the lab like a watchtower. Through reinforced glass, you can see the tarp below \u2014 and the shape beneath it has stopped its rhythmic rising and falling. It's still now. Waiting.", "Three screens glow on the console. The first shows a 3D seismic map of the formations beneath the facility \u2014 the frequency originates from a point nearly two kilometers below, in a space the map renders as a perfect sphere. Natural formations don't make perfect spheres.", "The second screen shows personnel files. Your father. Dr. Voss. Seventeen others. All marked DECEASED \u2014 CONTAINMENT BREACH. Except Dr. Voss. Her file reads STATUS: UNKNOWN.", "The third screen makes your blood crystallize. It's a live camera feed from the stairwell you entered through. Something is standing there, looking up at the camera. It has your father's face. It raises one finger to where its lips should be.", "Shhh."],
  choices: [{
   text: "Access evacuation protocols and run",
   next: "ending_escape"
  }, {
   text: "Broadcast everything to the outside world",
   next: "ending_truth"
  }, {
   text: "Go down to it",
   next: "ending_creature"
  }]
 },
 follow_stranger: {
  image: BOOK_IMAGES.corridor,
  customArt: true,
  chapter: "Chapter II",
  title: "The Guide",
  art: "dark",
  artSeed: 60,
  resonance: 3,
  sounds: [{
   type: "footstep",
   delay: 300
  }, {
   type: "footstep",
   delay: 700
  }, {
   type: "whisper",
   delay: 2000
  }],
  text: ["Dr. Voss leads you through a maintenance hatch hidden beneath overgrown brush. Inside, the facility is not what you expected. Clean. Powered. Soft white lights run along the floor like runway lights, leading deeper.", "\"I've been maintaining what I can,\" she says, her voice flat and practiced, as if she's explained this before. To herself, perhaps. \"Your father and I were close. Not just professionally. When containment failed, he made me promise to stay. To watch. To wait for you.\"", "She pauses at a junction. The white lights end here. Beyond, only amber. \"There are two things you need to see,\" she says. \"The machine your father built. And what the machine made.\" She looks at you with her one good eye. \"I'll warn you now \u2014 the second one will break your heart.\""],
  effects: {
   addItems: ["Lab Coat"]
  },
  choices: [{
   text: "Show me the machine first",
   next: "lab_main"
  }, {
   text: "Show me what it made",
   next: "ending_sacrifice"
  }]
 },
 demand_answers: {
  image: BOOK_IMAGES.laboratory,
  customArt: true,
  chapter: "Chapter I",
  title: "Confrontation",
  art: "red",
  artSeed: 14,
  resonance: 2,
  sounds: [{
   type: "whisper",
   delay: 800
  }, {
   type: "heartbeat",
   delay: 2200
  }],
  text: ["Voss's good eye hardens. \"Your father didn't die in the collapse. The collapse happened because he triggered it \u2014 to buy time. He could have sealed the facility from outside. Could have saved himself. Instead, he went back in.\"", "She pulls a worn photograph from her coat pocket \u2014 your father, younger, standing at this very fence, laughing. On the back, in his handwriting: \"For when they come looking. \u2014M.\"", "\"He knew you'd come. He said you had his stubbornness and his curiosity, and that one day those two things would bring you here.\" She folds the photo and holds it out. \"He left something for you in the control room. But you have to go in to get it. And Elena...\" She pauses. \"I'm tired. I've been waiting three years to stop being the only one who knows.\"", "She holds out her hand. Five fingers become three."],
  choices: [{
   text: "Take her hand",
   next: "follow_stranger"
  }, {
   text: "Go in alone",
   next: "force_door"
  }]
 },
 ending_listener: {
  image: BOOK_IMAGES.control,
  customArt: true,
  chapter: "Ending",
  title: "The Listener",
  art: "cave",
  artSeed: 21,
  resonance: 0,
  ending: "The Listener",
  sounds: [{
   type: "powerdown",
   delay: 800
  }, {
   type: "drip",
   delay: 3000
  }, {
   type: "drip",
   delay: 5200
  }],
  text: [
   "You stay. The breathing beneath the tarp slows, deepens, and finally \u2014 after three years of rising \u2014 the frequency begins to fall. On the machine's screen, the progress bar runs backward: 87%. 84%. 79%. Like a wound un-happening. Whatever was being born down there is choosing, instead, to sleep.",
   "It takes hours. You sit on the cold floor with your father's journal in your lap and watch the monitors go quiet one by one, until the only sounds left are the ones the facility was always supposed to make: water moving through pipes, stone settling, wind drawn slowly through the vents. Ordinary sounds. The cavern beneath the bedrock is not a womb tonight. It is just a cave, and the things inside it are only sleeping \u2014 the way the living sleep, because they are safe, and someone finally told them so.",
   "You walk out the way you came. Nothing stops you. In the tunnel, the small handprints on the wall are just handprints now \u2014 old paint, dried water, the marks of children who went home one day and grew up. At the bottom of the stairs, the scratched warning is still there: DON'T GO DOWN. You take out your pen and add a second line beneath it, in your steadiest hand: THEY'RE ONLY SLEEPING. LEAVE THEM BE.",
   "The journal stays behind on your father's desk, open to the last page, where you've written the final entry: \"Day 118: It was never a door. It was a question, asked for ten thousand years into the dark. Today somebody finally answered. \u2014 His kid.\"",
   "Above ground, morning light is breaking over the dead grass, and the wind from the north has gone soft. You tell no one. Some stories aren't for the world; they're for the dead, and for the one person left alive who knows them. But on quiet nights, in quiet rooms, you can still hear it \u2014 just at the edge of perception \u2014 a low, patient hum. Not calling anymore. Just singing. And at the end of it, almost too faint to hear, someone is using your name the way a lullaby does."
  ],
  choices: []
 },
 ending_truth: {
  image: BOOK_IMAGES.control,
  customArt: true,
  chapter: "Ending",
  title: "The Truth",
  art: "chaos",
  artSeed: 5,
  resonance: 5,
  ending: "The Truth",
  sounds: [{
   type: "static",
   delay: 200
  }, {
   type: "glitch",
   delay: 800
  }, {
   type: "heartbeat",
   delay: 2000
  }, {
   type: "sting",
   delay: 4000
  }, {
   type: "scream",
   delay: 5500
  }],
  text: ["You copy the data onto your phone and hit the emergency broadcast uplink. The upload bar crawls. Thirty seconds. Sixty. The progress reaches 100% and the screen flashes: TRANSMISSION COMPLETE.", "Your phone rings. An unknown number. Then another. Then five more, all at once. A text from no contact: \"We know what you found. Do not leave the facility.\"", "You look at the camera feed. The stairwell is empty. You allow yourself one breath of relief \u2014 and then the camera in the corridor outside the control room flickers to life. The thing with your father's face is standing at the door. It presses its palm flat against the reinforced glass. You can see the detail of the hand now \u2014 the skin is translucent, and beneath it, dark shapes move like fish in deep water.", "It leans close to the intercom speaker. Your father's voice, cracked and hollow: \"You shouldn't have done that, sweetheart. Now they all know where to find us.\" The door handle begins to turn.", "The truth is out. But so is the signal. And every sleeping thing beneath the earth has just heard it for the first time in ten thousand years. They're waking up. All of them."],
  choices: []
 },
 ending_escape: {
  image: BOOK_IMAGES.corridor,
  customArt: true,
  chapter: "Ending",
  title: "Out",
  art: "void",
  artSeed: 8,
  resonance: 2,
  ending: "Out",
  sounds: [{
   type: "footstep",
   delay: 200
  }, {
   type: "footstep",
   delay: 500
  }, {
   type: "footstep",
   delay: 800
  }, {
   type: "rumble",
   delay: 1500
  }, {
   type: "powerdown",
   delay: 3000
  }],
  text: ["You find the evacuation route on a faded map taped to the wall \u2014 a service tunnel that leads to the surface a quarter mile east. You run. The corridor shakes behind you, and the amber lights die one by one, as if something is eating the electricity as it follows.", "The tunnel narrows. You hear wet footsteps behind you, getting closer, and a sound like a voice trying to remember how to speak: \"Please... don't... leave...\" Your father's voice, broken into pieces.", "You don't look back. You burst through a rusted hatch into cold night air and keep running until your legs give out. You drive. You don't stop driving until the sun comes up.", "Three days later, the news reports a \"seismic event\" that has collapsed the area around the old Facility 7 site. Government sources cite unstable geological formations. You know the truth. You have the keycard, the journal, and the memory of your father's voice calling you back.", "You start writing. Anonymously at first. Then with your name. The world deserves to know what's buried beneath the earth. And somewhere, in the ruins below, the frequency continues to rise. Waiting."],
  choices: []
 },
 ending_creature: {
  image: BOOK_IMAGES.deep,
  customArt: true,
  chapter: "Ending",
  title: "The Deep",
  art: "void",
  artSeed: 1,
  resonance: 5,
  ending: "The Deep",
  sounds: [{
   type: "heartbeat",
   delay: 300
  }, {
   type: "heartbeat",
   delay: 1000
  }, {
   type: "rumble",
   delay: 2000
  }, {
   type: "breathing",
   delay: 3000
  }, {
   type: "whisper",
   delay: 4500
  }, {
   type: "scream",
   delay: 6000
  }],
  text: ["You descend. Past the lab, past the control room, down a service ladder that goes deeper than any ladder should. The air vibrates with the Resonance until you can feel your bones humming, your teeth aching, your vision blurring at the edges.", "The ladder ends at a natural cavern, and the sound stops. True silence \u2014 the first you've heard since entering the facility. And in that silence, you see them.", "Dozens of figures stand in a perfect circle, arms at their sides, faces tilted upward. Their skin is translucent, and beneath it you can see the dark shapes of organs and bones rearranging themselves in slow, deliberate patterns. They're not dead. They're not alive. They're something in between \u2014 listening.", "In the center of the circle, the rock itself is moving. Something vast, something older than the stone around it, shifts in the depths. The cavern is not a cave. It's a womb. And the thing inside it is about to be born.", "One of the figures turns. It has your father's face \u2014 not the mask you saw on the camera, but his real face, worn and kind and sad. He opens his mouth and the Resonance pours out, beautiful and terrible, and you understand: it's not a warning. It's a lullaby. And your legs are already moving, carrying you into the circle, because the lullaby is for you. It's always been for you.", "You close your eyes. You join the circle. The frequency swallows you whole, and for one perfect, infinite moment, you can hear your father singing you to sleep."],
  choices: []
 },
 ending_sacrifice: {
  image: BOOK_IMAGES.deep,
  customArt: true,
  chapter: "Ending",
  title: "What He Would Have Done",
  art: "red",
  artSeed: 3,
  resonance: 5,
  ending: "What He Would Have Done",
  sounds: [{
   type: "whisper",
   delay: 500
  }, {
   type: "breathing",
   delay: 2000
  }, {
   type: "heartbeat",
   delay: 3500
  }, {
   type: "rumble",
   delay: 5000
  }, {
   type: "powerdown",
   delay: 7000
  }],
  text: ["Dr. Voss takes you past the laboratories, past the service tunnels, down to a part of the facility you sense rather than see. The walls here are warm. Soft. The concrete has given way to something that yields slightly under your fingertips, like skin.", "\"This is where your father went,\" she says. \"The overload chamber. It sits directly above the source. If you initiate the sequence, the inverted waveform will cascade through the bedrock. It won't kill them. It'll put them back to sleep. For another ten thousand years. Maybe forever.\"", "She stops at a door unlike any other \u2014 organic, grown from the wall, with a handle made of something that looks like bone. \"There's no coming back. The chamber seals from the inside. Your father knew that. It's why he chose me to stay behind instead of doing it himself \u2014 because he knew I wasn't strong enough.\" Her voice cracks. \"He was wrong about so many things. But not about you.\"", "You think of your father, who chose to stay when he could have run. Who chose others over himself. Who spent his last moments building something to protect the world from what he'd awakened. You understand now why. Some things matter more than survival.", "\"I'll do it,\" you say. She nods, and there are tears on her weathered face. \"He knew you would. He said you had his eyes.\"", "The chamber seals behind you. The frequency rises to a scream \u2014 and then, slowly, gently, like a child finally falling asleep, it fades to nothing. True silence. The first true silence in three years. Above ground, birds startled by the quiet begin to sing again."],
  choices: []
 }
};

var ENDINGS = ["The Road Home", "The Truth", "Out", "The Deep", "What He Would Have Done", "The Listener"];
