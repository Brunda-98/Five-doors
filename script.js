/* Global error display — catches crashes and shows them on screen */
window.onerror = function(msg, src, line) {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;top:0;left:0;right:0;background:#c00;color:#fff;padding:12px 16px;font:14px monospace;z-index:99999;white-space:pre-wrap;';
  box.textContent = 'JS ERROR (line ' + line + '): ' + msg + '\nFile: ' + src;
  document.body.appendChild(box);
};

/* ═══════════════════════════════════════════════════════════════════
   ESCAPE ROOM: FIVE DOORS  ·  Phase 5 — Advanced Inventory & Items
   ═══════════════════════════════════════════════════════════════════

   SECTION MAP
   ──────────────────────────────────────────────────────────
    1.  ROOM_ORDER & ROOM_META
    2.  ITEMS DATA              (Phase 5: expanded with 7 new items)
    3.  CLUES DATA
    4.  ROOMS DATA              (Phase 5: new objects in each room)
    5.  PUZZLES DATA
    6.  COMBINATIONS            (Phase 5: combination recipes)
    7.  ITEM_EFFECTS            (Phase 5: use-item-on-object effects)
    8.  GAME STATE              (Phase 5: usedEffects field added)
    9.  STATE HELPERS           save / load / reset
   10.  UI HELPERS              toast, overlay, log
   11.  INVENTORY               (Phase 5: item detail modal + use-mode)
   12.  CLUE JOURNAL
   13.  ROOM RENDERER
   14.  OBJECT HANDLER
   15.  DOOR HANDLER
   16.  PUZZLE MANAGER
   17.  ITEM MANAGER (Phase 5)  inspect · use-mode · combine
   18.  COMBINE MANAGER (Phase 5)
   19.  ROOM NAVIGATION SYSTEM
   20.  PUZZLE PROGRESS UI
   21.  TIMER
   22.  HINTS
   23.  ENDINGS
   24.  EVENT LISTENERS
   25.  INIT
═══════════════════════════════════════════════════════════════════ */

'use strict';

/* ─────────────────────────────────────────────────────────────────
   1. ROOM ORDER & META
─────────────────────────────────────────────────────────────────── */
const TOTAL_SECONDS = 1800; /* 30-minute countdown */

const ROOM_ORDER = [
  'starting_room',
  'study_room',
  'laboratory',
  'secret_chamber',
  'exit_room',
];

const ROOM_META = {
  starting_room:  { name:'Entry Room',      icon:'🚪', mainPuzzle:'puzzle_keypad',    description:'The entry point. Find the access code to unlock the first door.' },
  study_room:     { name:'Study Room',      icon:'📚', mainPuzzle:'puzzle_desk',      description:'A Victorian library. Unlock the desk to find the way forward.' },
  laboratory:     { name:'Laboratory',      icon:'🔬', mainPuzzle:'puzzle_chemicals', description:'A cold science lab. Press the chemical symbols in the right order.' },
  secret_chamber: { name:'Secret Chamber',  icon:'🗝️', mainPuzzle:'puzzle_riddle',    description:'A hidden room. Answer the riddle to find the exit keycard.' },
  exit_room:      { name:'Exit',            icon:'🚨', mainPuzzle:'puzzle_escape',    description:'The final door. Prove you have everything to escape.' },
};

/* ─────────────────────────────────────────────────────────────────
   2. ITEMS DATA
   Phase 5 additions are marked with ★.
   Fields:
     id          — internal key
     name        — display name
     icon        — emoji
     desc        — shown in collect popup and detail modal
     hint        — usage advice shown in detail modal
     category    — 'key' | 'tool' | 'note' | 'special' | 'default'
     combinable  — true if this item can be combined with something
     combineHint — shown in detail modal when combinable
     isClue      — true if collecting auto-records a clue
     clueId      — clue to record on collect
─────────────────────────────────────────────────────────────────── */
const ITEMS = {

  /* ── existing narrative items ── */
  torn_note: {
    id:'torn_note', name:'Torn Note', icon:'📄', category:'note',
    desc:'A folded piece of paper scrawled in a hurry. The handwriting is shaking.',
    hint:'Read it carefully — it mentions a code posted somewhere in the room.',
    isClue:true, clueId:'clue_torn_note',
  },

  study_key: {
    id:'study_key', name:'Desk Key', icon:'🗝️', category:'key',
    desc:'A small brass key. A paper tag reads "Desk — Volume III".',
    hint:'Use it on the locked writing desk in the Study Room.',
  },

  cipher_page: {
    id:'cipher_page', name:'Cipher Page', icon:'📜', category:'note',
    desc:'A decoded cipher document from the locked desk. A sequence is circled.',
    hint:'Take it to the Exit Room — the document scanner needs it.',
    isClue:true, clueId:'clue_cipher_page',
  },

  lab_notebook: {
    id:'lab_notebook', name:'Lab Notebook', icon:'📔', category:'note',
    desc:'A spiral notebook with chemical experiment notes. A sequence is underlined.',
    hint:'Read it before you attempt the symbol panel in the lab.',
    isClue:true, clueId:'clue_lab_notebook',
  },

  exit_keycard: {
    id:'exit_keycard', name:'Exit Keycard', icon:'💳', category:'key',
    desc:'A magnetic keycard. Stamped: EMERGENCY EXIT — AUTHORISED.',
    hint:'Slide it into the card reader beside the final door in the Exit Room.',
  },

  /* ── ★ Phase 5 — NEW ITEMS ── */

  /* Rusty Key: found in the entry room, opens the rusted cabinet in the lab */
  rusty_key: {
    id:'rusty_key', name:'Rusty Key', icon:'🗝️', category:'key',
    desc:'An old key encrusted with rust. Corrosion has fused the bow to the blade at a slight angle.',
    hint:'Look for a rusted padlock or cabinet — the rust matches.',
  },

  /* Crowbar: found in the study room, pries open the lab bench drawer */
  crowbar: {
    id:'crowbar', name:'Crowbar', icon:'⚒️', category:'tool',
    desc:'A heavy steel crowbar. One end is bent into a claw for prying; the other is tapered for leverage.',
    hint:'Something in the laboratory is wedged shut and won\'t budge without help.',
  },

  /* Dead flashlight: found in the entry locker, must be combined with battery */
  flashlight_dead: {
    id:'flashlight_dead', name:'Flashlight (Dead)', icon:'🔦', category:'tool',
    desc:'A heavy metal flashlight. Solid construction — but the batteries are completely dead. It\'s useless as-is.',
    hint:'It needs power. Look for a battery nearby.',
    combinable:true,
    combineHint:'Combine with a battery to restore power.',
  },

  /* Battery: found in the entry room next to the vending machine */
  battery: {
    id:'battery', name:'D-Cell Battery', icon:'🔋', category:'tool',
    desc:'A large D-cell battery. Still has charge — the indicator strip shows green.',
    hint:'It could power something that\'s currently dead.',
    combinable:true,
    combineHint:'Combine with the dead flashlight.',
  },

  /* Working flashlight: RESULT of battery + flashlight_dead combination */
  flashlight_working: {
    id:'flashlight_working', name:'Working Flashlight', icon:'💡', category:'tool',
    desc:'The flashlight roars to life. The beam is strong and steady. Shadows retreat.',
    hint:'Use it to illuminate dark corners — some areas hide things in the dark.',
  },

  /* Note Fragment 1/3: on the entry room desk */
  note_fragment_1: {
    id:'note_fragment_1', name:'Note Fragment (1/3)', icon:'📄', category:'note',
    desc:'A torn piece of paper with partial text. The first line reads: "If you\'re reading this, it\'s too late —"',
    hint:'Find the other two fragments and combine all three.',
    combinable:true,
    combineHint:'Combine all three note fragments to reveal the full message.',
  },

  /* Note Fragment 2/3: in the study room bookshelf */
  note_fragment_2: {
    id:'note_fragment_2', name:'Note Fragment (2/3)', icon:'📃', category:'note',
    desc:'Another torn piece. The writing continues: "— the rooms were designed so that only —"',
    hint:'Find the other two fragments and combine all three.',
    combinable:true,
    combineHint:'Combine all three note fragments to reveal the full message.',
  },

  /* Note Fragment 3/3: inside the lab bench drawer (requires crowbar) */
  note_fragment_3: {
    id:'note_fragment_3', name:'Note Fragment (3/3)', icon:'📋', category:'note',
    desc:'The final torn piece: "— the truly observant could ever leave. Prove it."',
    hint:'Find the other two fragments and combine all three.',
    combinable:true,
    combineHint:'Combine all three note fragments to reveal the full message.',
  },

  /* Complete Note: RESULT of combining all three fragments */
  complete_note: {
    id:'complete_note', name:'Complete Note', icon:'📜', category:'note',
    desc:'The three fragments assembled into a complete warning — and a name.',
    hint:'Read it in your journal for the full message.',
    isClue:true,
    clueId:'clue_complete_note',
  },

  /* Master Key: inside the lab rusted cabinet (requires rusty_key) */
  master_key: {
    id:'master_key', name:'Master Key', icon:'🔑', category:'key',
    desc:'A heavy skeleton key. Stamped: MASTER — ALL ACCESS. This opens any standard lock in the facility.',
    hint:'Use it on the ornate locked box in the Secret Chamber.',
  },

  /* Mysterious Artifact: inside the locked box in the secret chamber (requires master_key) */
  mysterious_artifact: {
    id:'mysterious_artifact', name:'Mysterious Artifact', icon:'🔮', category:'special',
    desc:'A smooth sphere that seems to absorb the light around it. Warm to the touch. It hums faintly when held.',
    hint:'Try placing it in the stone pedestal near the final door.',
  },
};

/* ─────────────────────────────────────────────────────────────────
   3. CLUES DATA
─────────────────────────────────────────────────────────────────── */
const CLUES = {

  /* Entry Room */
  clue_torn_note: {
    id:'clue_torn_note', title:'Torn Note (Entry)',
    text:
`Scrawled in a shaking hand:

"If you're reading this, the power failed again.
 The backup access code is posted on the notice board —
 don't leave it there, PLEASE. Anyone could see it.

 Remind me to change it after Columbus Day.
 — T"

Columbus Day.  Columbus.  1492.`,
  },

  clue_notice_board: {
    id:'clue_notice_board', title:'Notice Board',
    text:
`A cork board crammed with memos and shift rosters.

One memo is circled in red marker:

  "BACKUP ACCESS CODE — EMERGENCY USE ONLY
   Code: 1 4 9 2
   (Columbus Day Protocol — change ASAP)"

Below it, a sticky note: "Still haven't changed it — T"`,
  },

  clue_calendar: {
    id:'clue_calendar', title:'Wall Calendar — October',
    text:
`A large wall calendar, still showing October.

October 12 is circled in red and labelled:
  "COLUMBUS DAY — protocol review"

In the margin, handwritten:
  "Code = year of discovery — 1 4 9 2"

Someone used this date as a PIN.`,
  },

  /* ★ Phase 5 — Complete Note (combined from 3 fragments) */
  clue_complete_note: {
    id:'clue_complete_note', title:'Complete Note (Assembled)',
    text:
`The three torn fragments, assembled into one:

"If you're reading this, it's too late —
 the rooms were designed so that only
 the truly observant could ever leave.
 Prove it.

 The one who built this place is called V.
 Dr. V designed every lock, every clue, every dead end.
 But V made one mistake: left a key inside.

 Find the artifact. Find the pedestal.
 The sphere was never meant to be decorative.

 — Anonymous"

So there is a way out. You already have the clues.
You just have to use them.`,
  },

  /* Study Room */
  clue_bookshelf_note: {
    id:'clue_bookshelf_note', title:'Bookshelf Note',
    text:
`Tucked between two encyclopaedias, a folded card:

"In case I ever forget —
 The desk key is behind Volume III of the Encyclopaedia
 Britannica, top shelf.

 The desk has the cipher document.
 The cipher shows the way to the laboratory.

 — V."`,
  },

  clue_portrait: {
    id:'clue_portrait', title:'Portrait Inscription',
    text:
`On the back of the portrait frame, etched into the wood:

"Dr. V — 1967

When knowledge must be hidden, hide the key.
The laboratory chemicals speak a language of their own.

Sequence for the chemical lock:
  Start with sight (🔬)
  Then transformation (⚗️)
  Then power (⚡)
  Then containment (🧪)

Memorise this. Destroy this. You did not."`,
  },

  clue_cipher_page: {
    id:'clue_cipher_page', title:'Decoded Cipher Document',
    text:
`Laboratory Chemical Lock Sequence — CLASSIFIED

The correct order of the four symbols:

  1st — 🔬  Microscope  (sight / observation)
  2nd — ⚗️  Flask       (transformation / reaction)
  3rd — ⚡  Lightning   (power / energy)
  4th — 🧪  Test Tube   (containment / result)

Confirmed sequence: 🔬 ⚗️ ⚡ 🧪`,
  },

  /* Laboratory */
  clue_lab_board: {
    id:'clue_lab_board', title:'Chemical Sequence Board',
    text:
`A whiteboard on the wall, half-erased. You can still read:

  "EXPERIMENT LOCK PROTOCOL
   Input the four reagent symbols in process order:

     Step 1 — OBSERVE  (🔬)
     Step 2 — REACT    (⚗️)
     Step 3 — ENERGISE (⚡)
     Step 4 — CONTAIN  (🧪)

   Incorrect sequence resets the panel."`,
  },

  clue_lab_notebook: {
    id:'clue_lab_notebook', title:'Lab Notebook',
    text:
`Experiment Log — Session 12

Sequence confirmed after 3 failed attempts:
  Microscope → Flask → Lightning → Test Tube

The secret chamber is behind the east wall panel.
Complete the chemical sequence to reach it.`,
  },

  clue_hazard_sign: {
    id:'clue_hazard_sign', title:'Hazard Warning Sign',
    text:
`CAUTION — CHEMICAL LOCK ACTIVE

To enter the inner chamber:
  Check the notebook for the reagent sequence.
  If you lost the notebook: check the cipher document.
  If you lost the cipher: check the portrait in the study.`,
  },

  /* ★ Phase 5 — Hidden lab corner (illuminated by working flashlight) */
  clue_dark_corner: {
    id:'clue_dark_corner', title:'Hidden Laboratory Writing',
    text:
`Revealed by the flashlight beam — written in marker on the wall behind a shelf:

"If the panel ever jams:

 Master override is in the rusted cabinet (West wall).
 Key is marked with an R — very rusty, hard to miss.
 Cabinet contains the master key for this wing.

 The master key opens the ornate box in the chamber.
 The box contains the sphere.
 The sphere opens the final door — from the inside.

 — V."

So the artifact in the chamber WAS intentional.`,
  },

  /* Secret Chamber */
  clue_evidence_wall: {
    id:'clue_evidence_wall', title:'Evidence Wall',
    text:
`Red string connects names, dates, and locations across the board.

At the centre: a typed note pinned under a thumb tack.

"Subject has been asking too many questions.
 The riddle was left as a final test.
 Only the truly observant will find the keycard.

 The answer to the riddle is the thing you use every day
 to communicate — but it has no voice, only keys."`,
  },

  clue_final_riddle: {
    id:'clue_final_riddle', title:'The Riddle — Solved',
    text:
`The riddle is solved. The answer: KEYBOARD.

A keyboard has keys but no locks.
It has space (the spacebar) but no room.
You can "enter" on it but cannot walk inside.

The exit keycard fell from the hidden compartment
beneath the riddle pedestal.

Take it. The final door is in the Exit Room.
You need the keycard, the cipher page, and the lab solved.`,
  },

  clue_chamber_safe: {
    id:'clue_chamber_safe', title:'Chamber Safe (Open)',
    text:
`The floor safe is open — someone left it that way.

Inside: a handwritten checklist.

"Things needed to escape:
   ✓ Exit Keycard     (solve the riddle)
   ✓ Cipher Page      (unlock the study desk)
   ✓ Lab symbols      (complete the chemical panel)
   — Use ALL THREE at the final door in the Exit Room."`,
  },

  /* Exit Room */
  clue_emergency_sign: {
    id:'clue_emergency_sign', title:'Emergency Exit Protocol',
    text:
`EMERGENCY EXIT — AUTHORISED ACCESS ONLY

To open this door:
  1. Insert EXIT KEYCARD into the card reader (left slot)
  2. Present CIPHER PAGE to the document scanner (right panel)
  3. The chemical sequence must be verified in the system
     (complete the lab symbol puzzle before attempting)

All three conditions must be satisfied simultaneously.`,
  },
};

/* ─────────────────────────────────────────────────────────────────
   4. ROOMS DATA
   Objects with a usableWith array accept items in Phase 5 use-mode.
   ★ = new Phase 5 objects
─────────────────────────────────────────────────────────────────── */
const ROOMS = {

  /* ══════════════════ ENTRY ROOM ════════════════════════════════ */
  starting_room: {
    name:'Entry Room',
    views:[

      /* View 0: North — keypad, notice board, locked door */
      {
        label:'North Wall',
        objects:[
          { id:'start_study_door', label:'Door to Study Room', type:'door', icon:'🚪',
            style:{left:'30%',top:'12%',width:'14%',height:'62%'},
            desc:'A heavy security door. A keypad is mounted on the right.',
            locked:true, leadsToRoom:'study_room',
            lockedMsg:'The door requires the correct access code.' },
          { id:'start_keypad', label:'Access Keypad', type:'puzzle', icon:'🔢',
            style:{left:'46%',top:'30%',width:'5%',height:'14%'},
            desc:'A 4-digit keypad. The display blinks: _ _ _ _. The code must be nearby.',
            puzzleId:'puzzle_keypad' },
          { id:'start_notice_board', label:'Notice Board', type:'clue', icon:'📌',
            style:{left:'62%',top:'16%',width:'22%',height:'34%'},
            desc:'A cork board covered in memos and sticky notes. Something is circled in red.',
            clueId:'clue_notice_board' },
          { id:'start_ceiling_light', label:'Flickering Light', type:'scenery', icon:'💡',
            style:{left:'43%',top:'4%',width:'12%',height:'8%'},
            desc:'A fluorescent tube strobe-flickers. It buzzes softly.' },
        ],
      },

      /* View 1: East — desk, calendar, torn note, ★ note fragment 1 */
      {
        label:'East Side — Desk',
        objects:[
          { id:'start_desk', label:'Reception Desk', type:'furniture', icon:'🖊️',
            style:{left:'18%',top:'42%',width:'55%',height:'38%'},
            desc:'A grey metal desk covered in papers, binders, and a dead computer.' },
          { id:'start_calendar', label:'Wall Calendar', type:'clue', icon:'📅',
            style:{left:'66%',top:'14%',width:'20%',height:'32%'},
            desc:'A large wall calendar. October 12 is circled in red.',
            clueId:'clue_calendar' },
          { id:'start_torn_note', label:'Torn Note', type:'item', icon:'📄',
            style:{left:'36%',top:'43%',width:'10%',height:'11%'},
            desc:'A piece of paper folded on the desk. Written in a hurry.',
            itemId:'torn_note', oneTime:true },
          /* ★ Phase 5 — Note Fragment 1 */
          { id:'start_note_frag1', label:'Torn Paper', type:'item', icon:'📄',
            style:{left:'52%',top:'45%',width:'7%',height:'8%'},
            desc:'A scrap of paper wedged under a mug. Part of a longer message.',
            itemId:'note_fragment_1', oneTime:true },
          { id:'start_terminal', label:'Dead Terminal', type:'scenery', icon:'💻',
            style:{left:'55%',top:'36%',width:'16%',height:'18%'},
            desc:'A computer terminal with a blank screen. Completely dead.' },
        ],
      },

      /* View 2: South — locker with flashlight (dead) and battery ★, map poster */
      {
        label:'South — Entry',
        objects:[
          { id:'start_entry_door', label:'Entry Door (Sealed)', type:'scenery', icon:'🚪',
            style:{left:'30%',top:'12%',width:'14%',height:'62%'},
            desc:'The outer door is sealed from outside. There is no handle on this side.' },
          { id:'start_locker', label:'Storage Locker', type:'furniture', icon:'🗄️',
            style:{left:'64%',top:'26%',width:'18%',height:'52%'},
            desc:'A metal storage locker. The latch is broken and the door hangs open.' },
          /* ★ Phase 5 — dead flashlight replaces the working one */
          { id:'start_flashlight', label:'Flashlight', type:'item', icon:'🔦',
            style:{left:'66%',top:'54%',width:'10%',height:'11%'},
            desc:'A heavy metal flashlight on the locker shelf. The batteries are dead.',
            itemId:'flashlight_dead', oneTime:true },
          /* ★ Phase 5 — battery beside the flashlight */
          { id:'start_battery', label:'D-Cell Battery', type:'item', icon:'🔋',
            style:{left:'70%',top:'66%',width:'8%',height:'8%'},
            desc:'A D-cell battery on the locker floor. The charge indicator shows green.',
            itemId:'battery', oneTime:true },
          { id:'start_map_poster', label:'Facility Map', type:'scenery', icon:'🗺️',
            style:{left:'12%',top:'20%',width:'22%',height:'36%'},
            desc:'A laminated facility map. Five rooms: Entry, Study, Lab, Chamber, Exit.' },
        ],
      },

      /* View 3: West — vending machine, ★ rusty key on floor */
      {
        label:'West Wall',
        objects:[
          { id:'start_vending', label:'Broken Vending Machine', type:'scenery', icon:'🥤',
            style:{left:'14%',top:'22%',width:'20%',height:'52%'},
            desc:'A vending machine with a smashed panel. Everything inside is gone.' },
          { id:'start_fire_extinguisher', label:'Fire Extinguisher', type:'scenery', icon:'🧯',
            style:{left:'68%',top:'42%',width:'10%',height:'22%'},
            desc:'A red fire extinguisher in a wall bracket. Pin still in.' },
          /* ★ Phase 5 — rusty key on the floor */
          { id:'start_rusty_key', label:'Rusty Key', type:'item', icon:'🗝️',
            style:{left:'22%',top:'70%',width:'7%',height:'8%'},
            desc:'An old rusty key on the floor near the vending machine. Corroded but intact.',
            itemId:'rusty_key', oneTime:true },
          { id:'start_cctv', label:'CCTV Camera', type:'scenery', icon:'📷',
            style:{left:'44%',top:'8%',width:'12%',height:'12%'},
            desc:'A CCTV camera with its indicator light off. No one is watching.' },
        ],
      },
    ],
  },

  /* ══════════════════ STUDY ROOM ═══════════════════════════════ */
  study_room: {
    name:'Study Room',
    views:[

      /* View 0: North — bookshelf, desk key, ★ note fragment 2 */
      {
        label:'Bookshelf Wall',
        objects:[
          { id:'study_shelf_main', label:'Bookshelf', type:'furniture', icon:'📚',
            style:{left:'8%',top:'6%',width:'66%',height:'80%'},
            desc:'Towering shelves of leather-bound volumes. A paper slip sticks out between two books.' },
          { id:'study_shelf_note', label:'Note Between Books', type:'clue', icon:'📋',
            style:{left:'28%',top:'42%',width:'8%',height:'14%'},
            desc:'A folded card tucked between two large encyclopaedias.',
            clueId:'clue_bookshelf_note' },
          { id:'study_key_item', label:'Volume III (Key Behind)', type:'item', icon:'🗝️',
            style:{left:'38%',top:'20%',width:'7%',height:'14%'},
            desc:'A thick volume labelled "III". Something small falls out when you tilt it.',
            itemId:'study_key', oneTime:true },
          /* ★ Phase 5 — Note Fragment 2 in bookshelf */
          { id:'study_note_frag2', label:'Torn Note (Bookshelf)', type:'item', icon:'📃',
            style:{left:'54%',top:'52%',width:'6%',height:'9%'},
            desc:'A torn piece of paper between two books. The handwriting matches the other fragment.',
            itemId:'note_fragment_2', oneTime:true },
          { id:'study_globe', label:'Antique Globe', type:'scenery', icon:'🌍',
            style:{left:'76%',top:'34%',width:'16%',height:'28%'},
            desc:'A beautiful antique globe on a mahogany stand. Labelled 1967.' },
        ],
      },

      /* View 1: East — locked desk puzzle, window */
      {
        label:'East — Writing Desk',
        objects:[
          { id:'study_locked_desk', label:'Locked Writing Desk', type:'puzzle', icon:'🗄️',
            style:{left:'20%',top:'36%',width:'46%',height:'40%'},
            desc:'A writing desk with a locked drawer. A desk key would fit perfectly.',
            puzzleId:'puzzle_desk' },
          { id:'study_window', label:'Arched Window', type:'scenery', icon:'🪟',
            style:{left:'70%',top:'8%',width:'22%',height:'40%'},
            desc:'A tall arched window with warped glass. Outside: a dark courtyard.' },
          { id:'study_inkwell', label:'Inkwell & Quill', type:'scenery', icon:'✒️',
            style:{left:'24%',top:'36%',width:'10%',height:'12%'},
            desc:'An ornate inkwell and quill on the desk top. The ink is dried out.' },
        ],
      },

      /* View 2: South — portrait clue, back door, lab door (locked) */
      {
        label:'South Wall',
        objects:[
          { id:'study_back_door', label:'Door Back to Entry Room', type:'door', icon:'🚪',
            style:{left:'10%',top:'12%',width:'13%',height:'62%'},
            desc:'The door back to the Entry Room.',
            locked:false, leadsToRoom:'starting_room' },
          { id:'study_lab_door', label:'Door to Laboratory', type:'door', icon:'🚪',
            style:{left:'68%',top:'12%',width:'13%',height:'62%'},
            desc:'A reinforced door marked "LABORATORY — AUTHORISED ACCESS ONLY".',
            locked:true, leadsToRoom:'laboratory',
            lockedMsg:'The lab door is sealed. Solve the study puzzle first.' },
          { id:'study_portrait', label:'Portrait of Dr. V', type:'clue', icon:'🖼️',
            style:{left:'36%',top:'10%',width:'24%',height:'46%'},
            desc:'A formal oil portrait. Something is etched into the back of the frame.',
            clueId:'clue_portrait' },
        ],
      },

      /* View 3: West — armchair, ★ crowbar */
      {
        label:'West — Reading Corner',
        objects:[
          { id:'study_armchair', label:'Velvet Armchair', type:'furniture', icon:'🛋️',
            style:{left:'14%',top:'34%',width:'36%',height:'46%'},
            desc:'A deep red velvet armchair. A reading lamp behind it is switched off.' },
          /* ★ Phase 5 — Crowbar leaning against the wall */
          { id:'study_crowbar', label:'Crowbar', type:'item', icon:'⚒️',
            style:{left:'48%',top:'48%',width:'6%',height:'20%'},
            desc:'A steel crowbar leaning against the wall behind the armchair.',
            itemId:'crowbar', oneTime:true },
          { id:'study_clock', label:'Grandfather Clock', type:'scenery', icon:'🕰️',
            style:{left:'72%',top:'8%',width:'18%',height:'68%'},
            desc:'A grandfather clock stopped at 3:47. The pendulum is perfectly still.' },
        ],
      },
    ],
  },

  /* ══════════════════ LABORATORY ═══════════════════════════════ */
  laboratory: {
    name:'Laboratory',
    views:[

      /* View 0: North — symbol panel, chemical board */
      {
        label:'North — Chemical Panel',
        objects:[
          { id:'lab_symbol_panel', label:'Chemical Sequence Panel', type:'puzzle', icon:'🔮',
            style:{left:'34%',top:'18%',width:'30%',height:'42%'},
            desc:'A panel with four chemical symbols. Lit from within. "ENTER SEQUENCE".',
            puzzleId:'puzzle_chemicals' },
          { id:'lab_chem_board', label:'Chemical Sequence Board', type:'clue', icon:'📋',
            style:{left:'70%',top:'12%',width:'22%',height:'40%'},
            desc:'A whiteboard with a partial chemical process diagram.',
            clueId:'clue_lab_board' },
          { id:'lab_fume_hood', label:'Fume Hood', type:'scenery', icon:'💨',
            style:{left:'8%',top:'16%',width:'20%',height:'38%'},
            desc:'A glass-fronted fume hood. Inside: beakers with dark residue. The fan hums.' },
        ],
      },

      /* View 1: East — lab bench, notebook, ★ stuck drawer, ★ dark corner */
      {
        label:'East — Lab Bench',
        objects:[
          { id:'lab_bench', label:'Central Lab Bench', type:'furniture', icon:'⚗️',
            style:{left:'10%',top:'38%',width:'70%',height:'36%'},
            desc:'A long stainless-steel bench covered with experiment equipment.' },
          { id:'lab_notebook_item', label:'Lab Notebook', type:'item', icon:'📔',
            style:{left:'66%',top:'39%',width:'10%',height:'13%'},
            desc:'A spiral notebook at the end of the bench. Session notes inside.',
            itemId:'lab_notebook', oneTime:true },
          { id:'lab_hazard_sign', label:'Hazard Warning Sign', type:'clue', icon:'⚠️',
            style:{left:'74%',top:'12%',width:'16%',height:'22%'},
            desc:'A yellow hazard sign. There\'s a longer notice below the standard warning.',
            clueId:'clue_hazard_sign' },
          /* ★ Phase 5 — Stuck bench drawer (needs crowbar) */
          { id:'lab_stuck_drawer', label:'Stuck Bench Drawer', type:'furniture', icon:'🗄️',
            style:{left:'8%',top:'44%',width:'14%',height:'20%'},
            desc:'A bench drawer, wedged shut. Something small glints inside the gap.',
            usableWith:[ { itemId:'crowbar', effect:'pry_open_drawer' } ] },
          /* ★ Phase 5 — Dark corner (needs working flashlight) */
          { id:'lab_dark_corner', label:'Dark Corner', type:'scenery', icon:'🌑',
            style:{left:'78%',top:'54%',width:'12%',height:'22%'},
            desc:'A very dark corner. Something might be written on the wall, but you can\'t read it without a light.',
            usableWith:[ { itemId:'flashlight_working', effect:'illuminate_corner' } ] },
          { id:'lab_microscope', label:'Microscope', type:'scenery', icon:'🔬',
            style:{left:'12%',top:'34%',width:'14%',height:'18%'},
            desc:'A high-powered laboratory microscope. A slide is still loaded under the lens.' },
        ],
      },

      /* View 2: South — doors */
      {
        label:'South — Doors',
        objects:[
          { id:'lab_back_door', label:'Door Back to Study Room', type:'door', icon:'🚪',
            style:{left:'10%',top:'12%',width:'13%',height:'62%'},
            desc:'The reinforced door back to the Study Room.',
            locked:false, leadsToRoom:'study_room' },
          { id:'lab_chamber_door', label:'Door to Secret Chamber', type:'door', icon:'🚪',
            style:{left:'68%',top:'12%',width:'13%',height:'62%'},
            desc:'A stone door inlaid with symbols. Sealed.',
            locked:true, leadsToRoom:'secret_chamber',
            lockedMsg:'The stone door is sealed by the chemical panel. Solve the symbol puzzle first.' },
          { id:'lab_safety_cabinet', label:'Safety Cabinet', type:'scenery', icon:'🧯',
            style:{left:'36%',top:'30%',width:'22%',height:'44%'},
            desc:'A green safety cabinet. Open and stocked with gloves and goggles.' },
        ],
      },

      /* View 3: West — chemical storage, ★ rusted cabinet */
      {
        label:'West — Chemical Storage',
        objects:[
          { id:'lab_chem_shelf', label:'Chemical Storage Shelf', type:'scenery', icon:'🧪',
            style:{left:'8%',top:'12%',width:'48%',height:'60%'},
            desc:'Floor-to-ceiling metal shelving with labelled chemical bottles.' },
          { id:'lab_periodic_table', label:'Periodic Table Poster', type:'scenery', icon:'📊',
            style:{left:'62%',top:'12%',width:'28%',height:'44%'},
            desc:'A periodic table poster pinned slightly crooked. Four elements are circled.' },
          /* ★ Phase 5 — Rusted cabinet (needs rusty key → master key) */
          { id:'lab_rusted_cabinet', label:'Rusted Cabinet', type:'furniture', icon:'🔒',
            style:{left:'58%',top:'56%',width:'12%',height:'22%'},
            desc:'A chemical storage cabinet sealed with a corroded padlock. Something is inside.',
            usableWith:[ { itemId:'rusty_key', effect:'unlock_rusted_cabinet' } ] },
          { id:'lab_centrifuge', label:'Centrifuge', type:'scenery', icon:'⚙️',
            style:{left:'10%',top:'62%',width:'18%',height:'18%'},
            desc:'A centrifuge still spinning very slowly — someone left in a hurry.' },
        ],
      },
    ],
  },

  /* ══════════════════ SECRET CHAMBER ══════════════════════════════ */
  secret_chamber: {
    name:'Secret Chamber',
    views:[

      /* View 0: North — evidence wall, ★ locked box */
      {
        label:'Evidence Wall',
        objects:[
          { id:'chamber_evidence_wall', label:'Evidence Wall', type:'clue', icon:'📎',
            style:{left:'10%',top:'8%',width:'62%',height:'60%'},
            desc:'Newspaper clippings, photographs, and red string. A typed note at the centre.',
            clueId:'clue_evidence_wall' },
          /* ★ Phase 5 — Ornate locked box (needs master key → artifact) */
          { id:'chamber_locked_box', label:'Ornate Locked Box', type:'furniture', icon:'📦',
            style:{left:'76%',top:'36%',width:'14%',height:'18%'},
            desc:'A small ornate wooden box with a standard keyhole. Deliberately placed apart from everything else.',
            usableWith:[ { itemId:'master_key', effect:'open_locked_box' } ] },
          { id:'chamber_photographs', label:'Photographs', type:'scenery', icon:'📷',
            style:{left:'68%',top:'8%',width:'16%',height:'22%'},
            desc:'A row of black-and-white photographs. Faces without names. Each numbered.' },
        ],
      },

      /* View 1: East — riddle pedestal, floor safe clue */
      {
        label:'East — Riddle Pedestal',
        objects:[
          { id:'chamber_riddle_book', label:'Riddle Pedestal', type:'puzzle', icon:'📖',
            style:{left:'30%',top:'20%',width:'24%',height:'44%'},
            desc:'A stone pedestal with an open book. A single riddle in elegant script.',
            puzzleId:'puzzle_riddle' },
          { id:'chamber_safe_clue', label:'Floor Safe (Open)', type:'clue', icon:'🔓',
            style:{left:'68%',top:'58%',width:'18%',height:'20%'},
            desc:'A small floor safe, left open. A handwritten list inside.',
            clueId:'clue_chamber_safe' },
          { id:'chamber_candelabra', label:'Candelabra', type:'scenery', icon:'🕯️',
            style:{left:'70%',top:'18%',width:'14%',height:'32%'},
            desc:'An ornate seven-armed candelabra. One candle still flickers.' },
        ],
      },

      /* View 2: South — doors */
      {
        label:'South — Doors',
        objects:[
          { id:'chamber_back_door', label:'Door Back to Laboratory', type:'door', icon:'🚪',
            style:{left:'10%',top:'12%',width:'13%',height:'62%'},
            desc:'The stone door back to the Laboratory.',
            locked:false, leadsToRoom:'laboratory' },
          { id:'chamber_exit_door', label:'Door to Exit Room', type:'door', icon:'🚪',
            style:{left:'68%',top:'12%',width:'13%',height:'62%'},
            desc:'A heavy metal door with emergency-bar hardware. A keycard reader glows red.',
            locked:true, leadsToRoom:'exit_room',
            lockedMsg:'The exit door requires the keycard. Solve the riddle to find it.' },
          { id:'chamber_tapestry', label:'Faded Tapestry', type:'scenery', icon:'🎨',
            style:{left:'34%',top:'8%',width:'28%',height:'50%'},
            desc:'A large tapestry, moth-eaten and faded. It might once have been a map.' },
        ],
      },

      /* View 3: West — symbols wall, altar */
      {
        label:'West — Ancient Symbols',
        objects:[
          { id:'chamber_symbols_wall', label:'Symbol-Carved Wall', type:'scenery', icon:'🔮',
            style:{left:'8%',top:'10%',width:'48%',height:'58%'},
            desc:'The wall is carved with hundreds of interlocking symbols. No single one repeats.' },
          { id:'chamber_altar', label:'Stone Altar', type:'scenery', icon:'⛩️',
            style:{left:'62%',top:'32%',width:'28%',height:'38%'},
            desc:'A stone altar, bare and clean. Less dusty than everything else — used recently.' },
        ],
      },
    ],
  },

  /* ══════════════════ EXIT ROOM ════════════════════════════════ */
  exit_room: {
    name:'Exit Room',
    views:[

      /* View 0: North — final door puzzle, ★ artifact pedestal */
      {
        label:'North — Final Door',
        objects:[
          { id:'exit_final_door', label:'Emergency Exit Door', type:'puzzle', icon:'🚪',
            style:{left:'28%',top:'6%',width:'16%',height:'72%'},
            desc:'A heavy steel emergency door. Keycard reader and document scanner flank it.',
            puzzleId:'puzzle_escape' },
          { id:'exit_keycard_slot', label:'Keycard Reader', type:'scenery', icon:'💳',
            style:{left:'17%',top:'30%',width:'8%',height:'16%'},
            desc:'A magnetic keycard reader. LED is red. Needs the Exit Keycard.' },
          { id:'exit_doc_scanner', label:'Document Scanner', type:'scenery', icon:'📄',
            style:{left:'47%',top:'30%',width:'8%',height:'16%'},
            desc:'A document scanner blinking amber. Needs the Cipher Page.' },
          /* ★ Phase 5 — Artifact pedestal */
          { id:'exit_artifact_slot', label:'Stone Pedestal', type:'furniture', icon:'⛩️',
            style:{left:'68%',top:'32%',width:'10%',height:'24%'},
            desc:'A small stone pedestal to the right of the exit door. A circular depression on top — exactly the size of a sphere.',
            usableWith:[ { itemId:'mysterious_artifact', effect:'place_artifact' } ] },
          { id:'exit_emergency_light', label:'Emergency Light', type:'scenery', icon:'🚨',
            style:{left:'14%',top:'8%',width:'12%',height:'14%'},
            desc:'A red emergency light, strobing slowly.' },
        ],
      },

      /* View 1: East — control panel, emergency note */
      {
        label:'East — Control Panel',
        objects:[
          { id:'exit_control_panel', label:'Control Panel', type:'scenery', icon:'🎛️',
            style:{left:'10%',top:'16%',width:'58%',height:'52%'},
            desc:'A large control panel with switches and status lights. Most lights are red.' },
          { id:'exit_emergency_note', label:'Emergency Protocol Sign', type:'clue', icon:'⚠️',
            style:{left:'72%',top:'18%',width:'20%',height:'34%'},
            desc:'An official laminated sign mounted beside the control panel.',
            clueId:'clue_emergency_sign' },
          { id:'exit_generator', label:'Backup Generator', type:'scenery', icon:'⚙️',
            style:{left:'14%',top:'66%',width:'24%',height:'22%'},
            desc:'A diesel backup generator. Running. A tag reads "DO NOT SWITCH OFF".' },
        ],
      },

      /* View 2: South — back door */
      {
        label:'South — Back',
        objects:[
          { id:'exit_back_door', label:'Door Back to Secret Chamber', type:'door', icon:'🚪',
            style:{left:'34%',top:'12%',width:'13%',height:'62%'},
            desc:'The door back to the Secret Chamber.',
            locked:false, leadsToRoom:'secret_chamber' },
          { id:'exit_tool_rack', label:'Tool Rack', type:'scenery', icon:'🔧',
            style:{left:'64%',top:'22%',width:'22%',height:'44%'},
            desc:'A wall rack with tools — neatly arranged, as if someone was coming back.' },
          { id:'exit_first_aid', label:'First Aid Station', type:'scenery', icon:'🩺',
            style:{left:'10%',top:'24%',width:'18%',height:'32%'},
            desc:'A white first aid station, open and fully stocked.' },
        ],
      },

      /* View 3: West — escape route signs */
      {
        label:'West — Escape Route',
        objects:[
          { id:'exit_route_signs', label:'Escape Route Signs', type:'scenery', icon:'➡️',
            style:{left:'8%',top:'12%',width:'58%',height:'24%'},
            desc:'Green escape route signs. "EXIT — 12 METRES". Almost there.' },
          { id:'exit_final_window', label:'Reinforced Window', type:'scenery', icon:'🪟',
            style:{left:'64%',top:'14%',width:'24%',height:'40%'},
            desc:'Through the wire-embedded glass: trees. Sky. Freedom.' },
          { id:'exit_last_sign', label:'"Almost There" Sign', type:'scenery', icon:'🏁',
            style:{left:'22%',top:'42%',width:'42%',height:'22%'},
            desc:'Hand-drawn on paper: "ALMOST THERE. DON\'T GIVE UP." Someone left this for you.' },
        ],
      },
    ],
  },
};

/* ─────────────────────────────────────────────────────────────────
   5. PUZZLES DATA
─────────────────────────────────────────────────────────────────── */
const PUZZLES = {
  puzzle_keypad: {
    id:'puzzle_keypad', number:'1 of 4', title:'Entry Keypad', type:'number_lock',
    desc:'Enter the 4-digit access code. The answer is posted somewhere in this room.',
    code:'1492', maxDigits:4, rewardItem:null,
    unlocksRoom:'study_room', unlocksDoor:'start_study_door',
    solvedDesc:'✅ Code accepted. Study room access granted.',
  },
  puzzle_desk: {
    id:'puzzle_desk', number:'2 of 4', title:'Locked Writing Desk', type:'hidden_key',
    desc:'The desk drawer is locked. The key is hidden somewhere in this room.',
    visual:'🗄️', stateText:'The desk drawer is locked. A small keyhole is visible.',
    useButtonText:'🗝️ Use Desk Key', requiredItems:['study_key'],
    rewardItem:'cipher_page', unlocksRoom:'laboratory', unlocksDoor:'study_lab_door',
    solvedDesc:'✅ Desk unlocked. Cipher page found inside.',
  },
  puzzle_chemicals: {
    id:'puzzle_chemicals', number:'3 of 4', title:'Chemical Sequence', type:'symbol_match',
    desc:'Press the four chemical symbols in the correct process order. The lab notebook shows the sequence.',
    requiredItems:['lab_notebook'],
    symbols:['⚗️','🧪','🔬','⚡'], correctOrder:[2,0,3,1],
    unlocksRoom:'secret_chamber', unlocksDoor:'lab_chamber_door',
    solvedDesc:'✅ Sequence accepted. Stone door unlocked.',
  },
  puzzle_riddle: {
    id:'puzzle_riddle', number:'4 of 4', title:'The Riddle', type:'riddle',
    desc:'A riddle is inscribed on the open page. Answer correctly to open the hidden compartment.',
    question:'I have keys but no locks,\nI have space but no room,\nYou can enter — but you cannot go inside.\n\nWhat am I?',
    answers:['keyboard','a keyboard'],
    rewardItem:'exit_keycard', rewardClue:'clue_final_riddle',
    unlocksRoom:'exit_room', unlocksDoor:'chamber_exit_door',
    solvedDesc:'✅ Riddle solved. Exit keycard recovered.',
  },
  puzzle_escape: {
    id:'puzzle_escape', number:'FINAL', title:'Emergency Exit', type:'final_escape',
    desc:'Three conditions must all be satisfied before the door will open.',
    requiredItems:['exit_keycard','cipher_page'], requiredPuzzles:['puzzle_chemicals'],
    solvedDesc:'✅ All conditions met. Escape initiated.',
  },
};

/* ─────────────────────────────────────────────────────────────────
   6. COMBINATIONS  (★ Phase 5)
   Each recipe lists the required ingredient item IDs, the result
   item ID, and the display info for the success overlay.
   removeIngredients: true means ingredients are consumed on combine.
─────────────────────────────────────────────────────────────────── */
const COMBINATIONS = [
  {
    id:       'make_flashlight',
    /* Either order is accepted */
    ingredients: ['flashlight_dead', 'battery'],
    result:   'flashlight_working',
    title:    'Working Flashlight!',
    body:     'The battery clicks into place. The flashlight flickers — then blazes to life. The beam is strong and steady.',
    removeIngredients: true,
  },
  {
    id:       'make_complete_note',
    ingredients: ['note_fragment_1', 'note_fragment_2', 'note_fragment_3'],
    result:   'complete_note',
    title:    'Note Assembled!',
    body:     'The three torn pieces align perfectly. A complete message emerges — a warning, a name, and a hint about the artifact.',
    removeIngredients: true,
  },
];

/* ─────────────────────────────────────────────────────────────────
   7. ITEM EFFECTS  (★ Phase 5)
   One function per effect id, referenced by usableWith in ROOMS.
   Each effect receives the objectId the item was used on.
─────────────────────────────────────────────────────────────────── */
const ITEM_EFFECTS = {

  /* Crowbar → stuck bench drawer → note_fragment_3 */
  pry_open_drawer(objId) {
    logEntry('Bench drawer pried open with the crowbar.', 'item');
    toast('⚒️ The drawer splinters open! Something inside…');
    gameState.collectedItems.push(objId);

    /* Drop note_fragment_3 on top of the bench */
    const benchView = ROOMS.laboratory.views[1]; /* East view */
    const existing  = benchView.objects.find(o => o.id === 'lab_drawer_frag3');
    if (!existing) {
      benchView.objects.push({
        id:'lab_drawer_frag3', label:'Note Fragment (inside drawer)', type:'item', icon:'📋',
        style:{ left:'10%', top:'36%', width:'8%', height:'9%' },
        desc:'A torn piece of paper that was inside the drawer. The final fragment.',
        itemId:'note_fragment_3', oneTime:true,
      });
    }
    renderRoom();
    saveGame();
    setTimeout(() => toast('📋 Note Fragment (3/3) found in the drawer.'), 800);
  },

  /* Working flashlight → dark corner → clue_dark_corner */
  illuminate_corner(objId) {
    logEntry('Hidden writing illuminated by flashlight.', 'clue');
    toast('💡 The beam reveals writing on the wall!');
    gameState.collectedItems.push(objId);
    recordClue('clue_dark_corner');
    setTimeout(() => showCluePopup('clue_dark_corner'), 400);
    renderRoom();
    saveGame();
  },

  /* Rusty key → rusted cabinet → master_key */
  unlock_rusted_cabinet(objId) {
    logEntry('Rusted cabinet opened with the rusty key.', 'door');
    toast('🗝️ The rusty key turns! The cabinet swings open.');
    gameState.collectedItems.push(objId);
    addItemToInventory('master_key');
    renderRoom();
    saveGame();
  },

  /* Master key → ornate locked box → mysterious_artifact */
  open_locked_box(objId) {
    logEntry('Locked box opened with the master key.', 'item');
    toast('🔑 The master key opens the ornate box!');
    gameState.collectedItems.push(objId);
    addItemToInventory('mysterious_artifact');
    renderRoom();
    saveGame();
  },

  /* Mysterious artifact → stone pedestal → bonus flavour + flag */
  place_artifact(objId) {
    logEntry('Mysterious artifact placed on the pedestal.', 'success');
    toast('🔮 The sphere settles into the depression. A warm hum fills the room…');
    gameState.collectedItems.push(objId);
    gameState.artifactPlaced = true;

    /* Consume the artifact from inventory */
    const idx = gameState.inventory.indexOf('mysterious_artifact');
    if (idx > -1) gameState.inventory.splice(idx, 1);
    renderInventory();
    renderRoom();
    saveGame();

    setTimeout(() => toast('🔮 A hidden panel slides open beside the door. Something shifts inside the lock.'), 1800);
  },
};

/* ─────────────────────────────────────────────────────────────────
   8. GAME STATE
─────────────────────────────────────────────────────────────────── */
const gameState = {
  currentRoom:    'starting_room',
  currentView:    0,
  inventory:      [],
  cluesFound:     [],
  solvedPuzzles:  [],
  unlockedDoors:  [],
  unlockedRooms:  ['starting_room'],
  visitedRooms:   ['starting_room'],
  collectedItems: [],
  usedEffects:          [],      /* ★ Phase 5 — tracks "itemId_on_objId" strings */
  artifactPlaced:       false,   /* ★ Phase 5 — bonus flag for True Escape ending */
  hintUsage:            {},      /* ★ Phase 7 — { puzzleId: { levelsShown: n } } */
  totalHintPenalty:     0,       /* ★ Phase 7 — running penalty total */
  timerSeconds:         30 * 60, /* ★ Phase 6 — 30 minutes */
  timerRunning:         false,
  isPaused:             false,   /* ★ Phase 6 — explicit pause state */
  timerMilestonesHit:   [],      /* ★ Phase 6 — ['warning10','warning5'] */
  selectedItem:         null,
  startTime:            null,
};

/* ─────────────────────────────────────────────────────────────────
   ★ PHASE 7 — PUZZLE HINTS DATA
   Three levels per puzzle. Level penalty is charged once per level.
   Level 1 = Small Hint   −25 pts
   Level 2 = Medium Hint  −50 pts
   Level 3 = Full Solution −100 pts
─────────────────────────────────────────────────────────────────── */
const PUZZLE_HINTS = {
  puzzle_keypad: {
    name: 'Entry Keypad',
    icon: '🔢',
    levels: [
      { level:1, label:'Small Hint',    penalty:25,
        text: 'The code is a famous historical year. Look for clues about dates and events in the entry room.' },
      { level:2, label:'Medium Hint',   penalty:50,
        text: 'The notice board has a memo circled in red marker. It mentions Columbus Day — think about the year Columbus arrived in the Americas.' },
      { level:3, label:'Full Solution', penalty:100,
        text: 'CODE: 1 4 9 2\nChristopher Columbus reached the Americas in 1492. Enter this on the keypad (North wall, right of the security door).' },
    ],
  },

  puzzle_desk: {
    name: 'Locked Writing Desk',
    icon: '🗄️',
    levels: [
      { level:1, label:'Small Hint',    penalty:25,
        text: 'The writing desk requires a specific key. The key is hidden somewhere inside the study room itself — look carefully at every object.' },
      { level:2, label:'Medium Hint',   penalty:50,
        text: 'The note tucked in the bookshelf (North wall) tells you exactly where the key is hidden. Check the encyclopaedias on the top shelf.' },
      { level:3, label:'Full Solution', penalty:100,
        text: 'SOLUTION:\n1. Click Volume III on the top bookshelf (North wall) — the desk key falls out.\n2. Pick up the Desk Key.\n3. Click the locked writing desk (East wall) — use the key when prompted.' },
    ],
  },

  puzzle_chemicals: {
    name: 'Chemical Sequence Panel',
    icon: '🔬',
    levels: [
      { level:1, label:'Small Hint',    penalty:25,
        text: 'The four symbols must be pressed in a specific process order. Collect the lab notebook from the bench first — it shows the correct sequence.' },
      { level:2, label:'Medium Hint',   penalty:50,
        text: 'The process follows scientific method: observe → react → energise → contain. Match each step to one of the four symbols on the panel.' },
      { level:3, label:'Full Solution', penalty:100,
        text: 'SEQUENCE (left to right in process order):\n🔬 Microscope → ⚗️ Flask → ⚡ Lightning → 🧪 Test Tube\nA wrong symbol resets the sequence — go slowly.' },
    ],
  },

  puzzle_riddle: {
    name: 'The Riddle',
    icon: '📖',
    levels: [
      { level:1, label:'Small Hint',    penalty:25,
        text: 'The answer is a common everyday object. It has multiple "keys" but none of them unlock a door. Think about what you use to type.' },
      { level:2, label:'Medium Hint',   penalty:50,
        text: 'You can "enter" on it. It has a spacebar but you cannot stand inside it. It lets you communicate — but it has no voice of its own.' },
      { level:3, label:'Full Solution', penalty:100,
        text: 'ANSWER: KEYBOARD\nA keyboard has keys (keycaps), a spacebar (space), and an Enter key — but you cannot walk inside it or lock anything with it.' },
    ],
  },

  puzzle_escape: {
    name: 'Emergency Exit',
    icon: '🚪',
    levels: [
      { level:1, label:'Small Hint',    penalty:25,
        text: 'Three completely separate conditions must ALL be satisfied simultaneously before the emergency door will open. Check what you are still missing.' },
      { level:2, label:'Medium Hint',   penalty:50,
        text: 'You need: (1) the Exit Keycard from the Secret Chamber riddle, (2) the Cipher Page from the Study Room locked desk, and (3) the chemical symbol panel in the Lab must be solved.' },
      { level:3, label:'Full Solution', penalty:100,
        text: 'FULL CHECKLIST:\n① Solve the riddle in the Secret Chamber → keycard falls out.\n② Unlock the study desk with the desk key → cipher page inside.\n③ Complete the chemical symbol sequence (🔬⚗️⚡🧪) in the Lab.\nAll three → click the final door → ESCAPE NOW button activates.' },
    ],
  },
};

/* ─────────────────────────────────────────────────────────────────
   9. ★ PHASE 11 — SAVE MANAGER + STATE HELPERS
─────────────────────────────────────────────────────────────────── */

const SAVE_KEY      = 'fivedoors_v5';
const SAVE_META_KEY = 'fivedoors_v5_meta';

/* ── Core save / load / reset ─────────────────────────────────── */

function saveGame(silent = false) {
  const now = new Date().toISOString();
  localStorage.setItem(SAVE_KEY, JSON.stringify({ ...gameState, savedAt: now }));

  /* Write a lightweight metadata snapshot for the Load screen */
  const meta = {
    savedAt:      now,
    roomName:     ROOM_META[gameState.currentRoom]?.name || 'Unknown',
    timeRemaining:gameState.timerSeconds,
    solvedCount:  gameState.solvedPuzzles.filter(p => p !== 'puzzle_escape').length,
    clueCount:    gameState.cluesFound.length,
    inventoryCount:gameState.inventory.length,
    visitedCount: gameState.visitedRooms.length,
  };
  localStorage.setItem(SAVE_META_KEY, JSON.stringify(meta));

  if (!silent) SaveManager.flashSaveDot();
}

function loadGame() {
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return false;
  try {
    const saved = JSON.parse(raw);
    Object.keys(saved).forEach(k => { if (k in gameState) gameState[k] = saved[k]; });
    return true;
  } catch(e) { console.warn('Save data unreadable.', e); return false; }
}

function resetGame() {
  Object.assign(gameState, {
    currentRoom:'starting_room', currentView:0,
    inventory:[], cluesFound:[], solvedPuzzles:[], unlockedDoors:[],
    unlockedRooms:['starting_room'], visitedRooms:['starting_room'],
    collectedItems:[], usedEffects:[], artifactPlaced:false,
    hintUsage:{}, totalHintPenalty:0,
    timerSeconds:30*60, timerRunning:false,
    isPaused:false, timerMilestonesHit:[],
    selectedItem:null, startTime:Date.now(),
  });
  document.body.classList.remove('timer-warning','timer-critical','is-paused');
}

/* ── SaveManager ──────────────────────────────────────────────── */
const SaveManager = {

  hasSave() {
    return !!localStorage.getItem(SAVE_KEY);
  },

  getMeta() {
    try {
      const raw = localStorage.getItem(SAVE_META_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch(e) { return null; }
  },

  /* Brief green dot pulse on the HUD save button */
  flashSaveDot() {
    const dot = $('save-dot');
    if (!dot) return;
    dot.classList.remove('pulse');
    void dot.offsetWidth;
    dot.classList.add('pulse');
  },

  /* Update the "Last saved …" line in the pause menu */
  updateMenuTimestamp() {
    const el = $('menu-save-ts');
    if (!el) return;
    const meta = this.getMeta();
    if (meta?.savedAt) {
      const d = new Date(meta.savedAt);
      el.textContent = `Last saved: ${d.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}`;
    } else {
      el.textContent = 'Not saved yet this session';
    }
  },

  /* Populate the load-save card with metadata rows */
  renderLoadCard() {
    const card = $('load-save-card');
    const meta = this.getMeta();

    if (!meta) {
      card.innerHTML = '<p class="lsc-empty">No saved game found.</p>';
      $('load-save-confirm').disabled = true;
      $('load-save-delete').disabled  = true;
      return;
    }

    $('load-save-confirm').disabled = false;
    $('load-save-delete').disabled  = false;

    const fmt    = s => `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
    const urgent = meta.timeRemaining < 300 ? ' ⚠️' : '';
    const savedDate = meta.savedAt ? new Date(meta.savedAt) : null;
    const dateStr = savedDate
      ? savedDate.toLocaleString([], {month:'short', day:'numeric', hour:'2-digit', minute:'2-digit'})
      : '—';

    const rows = [
      ['Current Room',    meta.roomName || '—'],
      ['Time Remaining',  fmt(meta.timeRemaining || 0) + urgent],
      ['Puzzles Solved',  `${meta.solvedCount || 0} / 4`],
      ['Clues Found',     `${meta.clueCount || 0} / ${Object.keys(CLUES).length}`],
      ['Items Held',      `${meta.inventoryCount || 0}`],
      ['Rooms Visited',   `${meta.visitedCount || 0} / 5`],
    ];

    card.innerHTML = rows.map(([k, v]) => `
      <div class="lsc-row">
        <span class="lsc-key">${k}</span>
        <span class="lsc-val">${v}</span>
      </div>
    `).join('') + `<p class="lsc-date">Saved ${dateStr}</p>`;
  },

  /* Refresh the title-screen save preview strip */
  renderTitlePreview() {
    const strip = $('title-save-preview');
    const meta  = this.getMeta();

    if (!meta) { strip.style.display = 'none'; return; }

    const fmt = s => `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
    $('tsp-text').textContent =
      `${meta.roomName} — ${fmt(meta.timeRemaining || 0)} left · ${meta.solvedCount || 0}/4 puzzles`;
    strip.style.display = 'flex';
  },

  /* Delete the game save (keeps achievements + high scores) */
  deleteSave() {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(SAVE_META_KEY);
  },

  /* Full wipe — save + achievements + scores */
  deleteAll() {
    this.deleteSave();
    localStorage.removeItem(AchievementManager.KEY);
    localStorage.removeItem(HighScoreManager.KEY);
  },

  /* Auto-save on a per-action basis (called from key game events) */
  autoSave() {
    if (!gameState.timerRunning && !gameState.isPaused) return; /* don't save on title screen */
    saveGame(true); /* silent — no toast, dot pulses briefly */
    SaveManager.flashSaveDot();
  },
};

/* ─────────────────────────────────────────────────────────────────
   10. UI HELPERS
─────────────────────────────────────────────────────────────────── */
const $  = id  => document.getElementById(id);
const $$ = sel => document.querySelectorAll(sel);

const toast = (() => {
  const el = $('toast');
  let timer;
  return (msg, ms=2600) => {
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => el.classList.remove('show'), ms);
  };
})();

/* ── Simple overlay helpers ──────────────────────────────── */
function openOverlay(id)  { $(id).style.display = 'flex'; }
function closeOverlay(id) { $(id).style.display = 'none'; }

$$('[data-close]').forEach(btn =>
  btn.addEventListener('click', () => closeOverlay(btn.dataset.close))
);
$$('.overlay').forEach(ov =>
  ov.addEventListener('click', e => {
    if (e.target !== ov) return;
    closeOverlay(ov.id);
    /* Clicking outside the hint modal also resumes the game */
    if (ov.id === 'overlay-hint') resumeGame();
  })
);

function logEntry(text, type='system') {
  const log  = $('event-log');
  const line = document.createElement('p');
  line.className   = `log-entry log-${type}`;
  line.textContent = text;
  log.appendChild(line);
  log.scrollTop = log.scrollHeight;
}

function showScreen(name) {
  $$('.screen').forEach(s => s.classList.remove('active'));
  $(`screen-${name}`).classList.add('active');
}

/* ── Screen-reader announcement helper ──────────────────── */
function srAnnounce(msg, priority = 'polite') {
  const el = $(priority === 'assertive' ? 'sr-announce' : 'sr-status');
  if (!el) return;
  el.textContent = '';
  requestAnimationFrame(() => { el.textContent = msg; });
}

/* ── Wrong-answer VFX + audio helper (refactored, Phase 12) */
function wrongAnswerFeedback() {
  AudioManager.play('wrong');
  VFXManager.flashScreen('rgba(224,85,85,.2)', true);
  VFXManager.shakeRoom();
}

/* ─────────────────────────────────────────────────────────────────
   11. INVENTORY SYSTEM  (Phase 5 — richer rendering + item detail)
─────────────────────────────────────────────────────────────────── */
const INVENTORY_SIZE = 8;

/* Determine category color key for an item */
function itemCat(itemId) {
  return ITEMS[itemId]?.category || 'default';
}

function renderInventory() {
  const grid = $('inventory-grid');
  grid.innerHTML = '';

  for (let i = 0; i < INVENTORY_SIZE; i++) {
    const itemId = gameState.inventory[i] || null;
    const slot   = document.createElement('div');
    slot.className = `inv-slot ${itemId ? 'has-item' : 'empty'}`;

    if (itemId) {
      const item = ITEMS[itemId];
      slot.textContent        = item.icon;
      slot.dataset.itemId     = itemId;
      slot.dataset.cat        = item.category || 'default';

      /* Use-mode armed slot */
      if (ItemManager.useModeItemId === itemId)  slot.classList.add('armed');
      /* Regular selection (legacy, kept for clarity) */
      else if (gameState.selectedItem === itemId) slot.classList.add('selected');

      /* Category colour strip */
      const strip = document.createElement('span');
      strip.className = 'cat-strip';
      slot.appendChild(strip);

      /* Combinable dot */
      if (item.combinable) {
        const dot = document.createElement('span');
        dot.className = 'combine-dot';
        dot.title     = 'Combinable';
        slot.appendChild(dot);
      }

      /* Tooltip */
      const tip = document.createElement('span');
      tip.className   = 'inv-tooltip';
      tip.textContent = item.name;
      slot.appendChild(tip);

      /* Click → open item detail modal */
      slot.addEventListener('click', () => ItemManager.inspect(itemId));
    }

    grid.appendChild(slot);
  }

  $('inv-count').textContent = `${gameState.inventory.length} / ${INVENTORY_SIZE}`;

  /* Show use-mode tip when armed */
  const tip = $('inv-use-tip');
  tip.style.display = ItemManager.useModeItemId ? 'block' : 'none';
}

function addItemToInventory(itemId) {
  if (!itemId || !ITEMS[itemId]) return;
  if (gameState.inventory.includes(itemId)) return;
  if (gameState.inventory.length >= INVENTORY_SIZE) { toast('Inventory is full!'); return; }

  gameState.inventory.push(itemId);
  const item = ITEMS[itemId];
  logEntry(`Picked up: ${item.name}`, 'item');
  srAnnounce(`Picked up: ${item.name}`);           /* ★ Phase 12 */
  AudioManager.play('pickup');                                  /* ★ Phase 8 */
  VFXManager.invSlotPop(gameState.inventory.length - 1);       /* ★ Phase 8 */

  $('item-collect-icon').textContent = item.icon;
  $('item-collect-name').textContent = item.name;
  $('item-collect-desc').textContent = item.desc + (item.isClue ? ' (Added to journal.)' : '');
  openOverlay('overlay-item');

  if (item.isClue && item.clueId) recordClue(item.clueId);
  renderInventory();
  saveGame();
}

$('item-collect-ok').addEventListener('click', () => closeOverlay('overlay-item'));

/* ─────────────────────────────────────────────────────────────────
   12. CLUE JOURNAL
─────────────────────────────────────────────────────────────────── */
function recordClue(clueId) {
  if (!clueId || !CLUES[clueId] || gameState.cluesFound.includes(clueId)) return;
  gameState.cluesFound.push(clueId);
  const clue  = CLUES[clueId];
  logEntry(`Clue found: "${clue.title}"`, 'clue');
  const badge = $('clue-count-badge');
  badge.style.display = 'flex';
  badge.textContent   = gameState.cluesFound.length;
  saveGame();
}

function showCluePopup(clueId) {
  const clue = CLUES[clueId];
  if (!clue) return;
  $('clue-modal-title').textContent = clue.title;
  $('clue-modal-text').textContent  = clue.text;
  openOverlay('overlay-clue');
}

function renderJournal() {
  const list  = $('journal-list');
  const empty = $('journal-empty');
  list.innerHTML = '';
  if (!gameState.cluesFound.length) { empty.style.display='block'; return; }
  empty.style.display = 'none';
  gameState.cluesFound.forEach(clueId => {
    const clue = CLUES[clueId];
    if (!clue) return;
    const entry = document.createElement('div');
    entry.className = 'journal-entry';
    const preview = clue.text.split('\n').find(l=>l.trim()) || '…';
    entry.innerHTML = `<div class="journal-entry-title">${clue.title}</div><div class="journal-entry-preview">${preview.trim()}</div>`;
    entry.addEventListener('click', () => { closeOverlay('overlay-journal'); showCluePopup(clueId); });
    list.appendChild(entry);
  });
}

$('btn-journal').addEventListener('click', () => { renderJournal(); openOverlay('overlay-journal'); });

/* ─────────────────────────────────────────────────────────────────
   13. ROOM RENDERER
─────────────────────────────────────────────────────────────────── */
function navigateTo(roomId, viewIndex) {
  const fade = $('room-fade');
  fade.classList.add('active');
  setTimeout(() => {
    gameState.currentRoom = roomId;
    gameState.currentView = viewIndex;
    if (!gameState.visitedRooms.includes(roomId)) gameState.visitedRooms.push(roomId);
    renderRoom();
    renderInventory();
    renderPuzzleProgress();
    renderRoomNavBar();
    $('hud-room-name').textContent = ROOM_META[roomId]?.name || ROOMS[roomId].name;
    closeExaminePanel();
    fade.classList.remove('active');
    saveGame();             /* ★ Phase 11: auto-save on room change */
    SaveManager.updateMenuTimestamp();
  }, 260);
}

function renderRoom() {
  const room = ROOMS[gameState.currentRoom];
  const view = room.views[gameState.currentView];
  const wall = $('room-wall');

  wall.setAttribute('data-room', gameState.currentRoom);
  $('room-scene').setAttribute('data-room', gameState.currentRoom); /* ★ Phase 8 — atmosphere CSS selector */
  wall.querySelectorAll('.obj').forEach(el => el.remove());

  /* ★ Phase 5 — add class to viewport when use-mode is active */
  const vp = wall.closest('.room-viewport') || wall.parentElement;
  if (ItemManager.useModeItemId) {
    vp.classList.add('use-mode-active');
  } else {
    vp.classList.remove('use-mode-active');
  }

  view.objects.forEach(objData => {
    if (objData.oneTime && gameState.collectedItems.includes(objData.id)) return;
    /* Also hide usable objects that have already been used */
    const effectKey = objData.usableWith?.[0] ? `${objData.usableWith[0].itemId}_on_${objData.id}` : null;
    if (effectKey && gameState.usedEffects.includes(effectKey) && !objData.keepAfterUse) return;
    wall.appendChild(buildObjectElement(objData));
  });

  $('view-label').textContent = view.label;
}

function buildObjectElement(objData) {
  const el = document.createElement('div');
  el.className     = `obj obj-${objData.type}`;
  el.dataset.objId = objData.id;
  Object.assign(el.style, {
    left:objData.style.left, top:objData.style.top,
    width:objData.style.width, height:objData.style.height,
  });

  if (objData.type === 'door') {
    const isOpen = !objData.locked || gameState.unlockedDoors.includes(objData.id);
    if (!isOpen) el.classList.add('is-locked');
    el.innerHTML = `
      <div class="obj-body">
        <div class="door-panel"><div class="door-knob"></div></div>
        ${!isOpen ? '<div class="door-lock-icon">🔒</div>' : ''}
      </div>
      <span class="obj-tooltip">${objData.label}</span>`;
  } else if (objData.type === 'puzzle') {
    const isSolved = PuzzleManager.isSolved(objData.puzzleId);
    if (isSolved) el.classList.add('is-solved');
    el.innerHTML = `
      <div class="obj-body">${objData.icon||'?'}</div>
      <span class="obj-tooltip">${objData.label}${isSolved?' ✅':''}</span>`;
  } else {
    /* ★ Phase 5 — tag usable objects for visual hint in use-mode */
    if (objData.usableWith?.length) el.classList.add('accepts-item');
    el.innerHTML = `
      <div class="obj-body">${objData.icon||''}</div>
      <span class="obj-tooltip">${objData.label}</span>`;
  }

  el.addEventListener('click', () => handleObjectClick(objData.id));
  return el;
}

$('nav-left').addEventListener('click',  () => rotateView(-1));
$('nav-right').addEventListener('click', () => rotateView(+1));

function rotateView(dir) {
  const room     = ROOMS[gameState.currentRoom];
  const numViews = room.views.length;
  navigateTo(gameState.currentRoom, (gameState.currentView + dir + numViews) % numViews);
}

/* ─────────────────────────────────────────────────────────────────
   14. OBJECT HANDLER
─────────────────────────────────────────────────────────────────── */
function findObjectData(objId) {
  for (const room of Object.values(ROOMS))
    for (const view of room.views) {
      const found = view.objects.find(o => o.id === objId);
      if (found) return found;
    }
  return null;
}

function handleObjectClick(objId) {
  const objData = findObjectData(objId);
  if (!objData) return;

  /* ★ Phase 5 — if use-mode is armed, try using the item first */
  if (ItemManager.useModeItemId) {
    ItemManager.tryUseOn(objId);
    return;
  }

  switch (objData.type) {
    case 'door':   handleDoorClick(objData);   break;
    case 'item':   handleItemClick(objData);   break;
    case 'clue':   handleClueClick(objData);   break;
    case 'puzzle': handlePuzzleClick(objData); break;
    default:       showExaminePanel(objData);  break;
  }
}

function showExaminePanel(objData, extraActions=[]) {
  const tag = $('examine-type-tag');
  tag.textContent = objData.type.charAt(0).toUpperCase() + objData.type.slice(1);
  tag.className   = `examine-type-tag type-${objData.type}`;
  $('examine-title').textContent = objData.label;
  $('examine-desc').textContent  = objData.desc;
  const actionsEl = $('examine-actions');
  actionsEl.innerHTML = '';
  extraActions.forEach(a => {
    const btn = document.createElement('button');
    btn.className   = `btn ${a.style||'btn-ghost'}`;
    btn.textContent = a.label;
    btn.addEventListener('click', a.fn);
    actionsEl.appendChild(btn);
  });
  $('examine-box').style.display = 'block';
}

function closeExaminePanel() { $('examine-box').style.display = 'none'; }
$('examine-close').addEventListener('click', closeExaminePanel);

function handleItemClick(objData) {
  if (gameState.collectedItems.includes(objData.id)) { toast('Nothing more here.'); return; }
  gameState.collectedItems.push(objData.id);
  const el = document.querySelector(`[data-obj-id="${objData.id}"]`);
  if (el) { el.classList.add('collected'); setTimeout(() => el.remove(), 400); }
  if (objData.clueId) recordClue(objData.clueId);
  addItemToInventory(objData.itemId);
  closeExaminePanel();
  saveGame();
}

function handleClueClick(objData) {
  recordClue(objData.clueId);
  AudioManager.play('clue');    /* ★ Phase 8 */
  showCluePopup(objData.clueId);
  showExaminePanel(objData, [
    { label:'Read Again', style:'btn-ghost', fn:() => showCluePopup(objData.clueId) },
  ]);
  saveGame();
}

function handlePuzzleClick(objData) {
  if (!objData.puzzleId) { showExaminePanel(objData); return; }
  if (PuzzleManager.isSolved(objData.puzzleId)) {
    showExaminePanel(objData);
    $('examine-desc').textContent = PUZZLES[objData.puzzleId].solvedDesc || '✅ Already solved.';
    toast('Already solved.');
    return;
  }
  PuzzleManager.open(objData.puzzleId);
}

/* ─────────────────────────────────────────────────────────────────
   15. DOOR HANDLER
─────────────────────────────────────────────────────────────────── */
function handleDoorClick(objData) {
  const destRoom = objData.leadsToRoom || (objData.leadsTo?.room);
  const physicallyOpen = !objData.locked || gameState.unlockedDoors.includes(objData.id);

  if (!physicallyOpen) {
    if (objData.requiresItem && gameState.inventory.includes(objData.requiresItem)) {
      unlockDoor(objData); return;
    }
    denyDoorAccess(objData); return;
  }

  if (destRoom && !canAccessRoom(destRoom)) { showRoomLockedMessage(destRoom); return; }

  logEntry(`You move through: ${objData.label}.`, 'door');
  closeExaminePanel();
  gameState.selectedItem = null;
  ItemManager.deactivateUseMode();
  renderInventory();
  if (destRoom) navigateTo(destRoom, 0);
  else if (objData.leadsTo) navigateTo(objData.leadsTo.room, objData.leadsTo.view);
}

function unlockDoor(objData) {
  gameState.unlockedDoors.push(objData.id);
  logEntry(`${ITEMS[objData.requiresItem].name} used — door unlocked.`, 'door');
  toast(`🔓 ${objData.label} unlocked!`);
  const el = document.querySelector(`[data-obj-id="${objData.id}"]`);
  if (el) { el.classList.remove('is-locked'); el.querySelector('.door-lock-icon')?.remove(); }
  AudioManager.play('unlock');   /* ★ Phase 8 */
  VFXManager.doorOpenAnim(el);   /* ★ Phase 8 */
  closeExaminePanel();
  gameState.selectedItem = null;
  renderInventory();
  saveGame();
  const destRoom = objData.leadsToRoom || objData.leadsTo?.room;
  setTimeout(() => {
    if (destRoom) navigateTo(destRoom, 0);
    else if (objData.leadsTo) navigateTo(objData.leadsTo.room, objData.leadsTo.view);
  }, 500);
}

function denyDoorAccess(objData) {
  $('locked-title').textContent = objData.label;
  $('locked-msg').textContent   = objData.lockedMsg || 'This door is locked.';
  openOverlay('overlay-locked');
  const el = document.querySelector(`[data-obj-id="${objData.id}"]`);
  if (el) {
    el.classList.remove('shake');
    requestAnimationFrame(() => el.classList.add('shake'));
    el.addEventListener('animationend', () => el.classList.remove('shake'), {once:true});
  }
  logEntry(`Locked: ${objData.label}.`, 'danger');
  AudioManager.play('wrong');    /* ★ Phase 8 */
}

/* ─────────────────────────────────────────────────────────────────
   16. PUZZLE MANAGER
─────────────────────────────────────────────────────────────────── */
const PuzzleManager = {
  currentPuzzleId: null,
  nlInput:         '',
  symSequence:     [],

  isSolved(pid) { return gameState.solvedPuzzles.includes(pid); },

  open(puzzleId) {
    if (this.isSolved(puzzleId)) { toast('Already solved.'); return; }
    const puzzle = PUZZLES[puzzleId];
    if (!this.checkPrerequisites(puzzle)) return;

    this.currentPuzzleId = puzzleId;
    $$('.puzzle-panel').forEach(p => p.style.display = 'none');
    $('puzzle-modal-title').textContent = puzzle.title;
    $('puzzle-modal-desc').textContent  = puzzle.desc;
    $('puzzle-tag-label').textContent   = `PUZZLE ${puzzle.number}`;
    this.clearFeedback();

    switch(puzzle.type) {
      case 'hidden_key':   this.initHiddenKey(puzzle);   break;
      case 'number_lock':  this.initNumberLock(puzzle);  break;
      case 'riddle':       this.initRiddle(puzzle);      break;
      case 'symbol_match': this.initSymbols(puzzle);     break;
      case 'final_escape': this.initFinalEscape(puzzle); break;
    }
    openOverlay('overlay-puzzle');
  },

  markSolved(puzzleId, msg) {
    if (!this.isSolved(puzzleId)) gameState.solvedPuzzles.push(puzzleId);
    const puzzle = PUZZLES[puzzleId];
    logEntry(`Puzzle solved: ${puzzle.title}`, 'puzzle');

    if (puzzle.unlocksDoor && !gameState.unlockedDoors.includes(puzzle.unlocksDoor)) {
      gameState.unlockedDoors.push(puzzle.unlocksDoor);
      logEntry('Door unlocked.', 'door');
    }
    if (puzzle.unlocksRoom && !gameState.unlockedRooms.includes(puzzle.unlocksRoom)) {
      gameState.unlockedRooms.push(puzzle.unlocksRoom);
      logEntry(`New area unlocked: ${ROOM_META[puzzle.unlocksRoom].name}`, 'success');
      $('solved-unlock').style.display = 'block';
      $('unlock-badge').textContent = `🔓 ${ROOM_META[puzzle.unlocksRoom].name} Unlocked!`;
    } else {
      $('solved-unlock').style.display = 'none';
    }

    saveGame();
    SaveManager.updateMenuTimestamp();             /* ★ Phase 11 */
    srAnnounce(`Puzzle solved: ${puzzle.title}`, 'assertive'); /* ★ Phase 12 */
    AudioManager.play('solved');                   /* ★ Phase 8 */
    VFXManager.flashScreen('rgba(76,175,118,.2)'); /* ★ Phase 8 */
    VFXManager.spawnParticlesBurst('#5EC0A0');      /* ★ Phase 8 */
    closeOverlay('overlay-puzzle');
    $('solved-title').textContent = puzzle.title + ' — Solved!';
    $('solved-body').textContent  = msg || 'Puzzle complete.';
    openOverlay('overlay-solved');
    renderRoom();
    renderPuzzleProgress();
    renderRoomNavBar();
  },

  checkPrerequisites(puzzle) {
    if (puzzle.requiredItems) {
      for (const itemId of puzzle.requiredItems) {
        if (!gameState.inventory.includes(itemId)) {
          this.showPrereqFail(`You need the ${ITEMS[itemId].icon} ${ITEMS[itemId].name} first.\n\nSearch the current room carefully.`);
          return false;
        }
      }
    }
    if (puzzle.requiredPuzzles) {
      for (const pid of puzzle.requiredPuzzles) {
        if (!this.isSolved(pid)) {
          this.showPrereqFail(`Complete the "${PUZZLES[pid].title}" puzzle first.`);
          return false;
        }
      }
    }
    return true;
  },

  showPrereqFail(msg) { $('prereq-msg').textContent = msg; openOverlay('overlay-prereq'); },

  setFeedback(type, msg) {
    const el = $('puzzle-feedback');
    el.textContent = msg; el.className = `puzzle-feedback ${type}`;
  },
  clearFeedback() {
    const el = $('puzzle-feedback'); el.textContent = ''; el.className = 'puzzle-feedback';
  },

  /* Hidden Key */
  initHiddenKey(puzzle) {
    $('panel-hidden-key').style.display = 'block';
    $('hk-visual').textContent  = puzzle.visual    || '🗄️';
    $('hk-state').textContent   = puzzle.stateText || 'Sealed. The right key would open it.';
    $('hk-use-btn').textContent = puzzle.useButtonText || '🗝️ Use Key';
    $('hk-warning').textContent = '';
    $('hk-use-btn').disabled    = false;
  },
  useHiddenKey() {
    const puzzle = PUZZLES[this.currentPuzzleId];
    $('hk-visual').textContent = '✨';
    $('hk-use-btn').disabled   = true;
    this.setFeedback('success', '✓ The key turns smoothly…');
    setTimeout(() => {
      $('hk-visual').textContent = puzzle.rewardItem ? ITEMS[puzzle.rewardItem].icon : '📄';
      $('hk-state').textContent  = 'The drawer opens. Something is inside.';
      setTimeout(() => {
        if (puzzle.rewardItem) addItemToInventory(puzzle.rewardItem);
        this.markSolved(this.currentPuzzleId,
          `The locked drawer opened.${puzzle.rewardItem?' '+ITEMS[puzzle.rewardItem].name+' found inside.':''}`);
      }, 800);
    }, 700);
  },

  /* Number Lock */
  initNumberLock(puzzle) {
    $('panel-numlock').style.display = 'block';
    this.nlInput = '';
    this.updateNlDisplay();
  },
  nlPressDigit(digit) {
    const puzzle = PUZZLES[this.currentPuzzleId];
    if (!puzzle || puzzle.type !== 'number_lock') return;
    if (this.nlInput.length >= puzzle.maxDigits) return;
    this.nlInput += digit;
    this.updateNlDisplay();
    if (this.nlInput.length === puzzle.maxDigits) setTimeout(() => this.checkNumberLock(), 250);
  },
  nlClear() { this.nlInput = ''; this.updateNlDisplay(); this.clearFeedback(); },
  nlEnter() { if (this.nlInput.length > 0) this.checkNumberLock(); },
  updateNlDisplay() {
    const puzzle = PUZZLES[this.currentPuzzleId];
    const max    = puzzle ? puzzle.maxDigits : 4;
    $('numlock-display').textContent = this.nlInput.padEnd(max, '_').split('').join(' ');
    $('numlock-display').classList.remove('error-flash');
  },
  checkNumberLock() {
    const puzzle = PUZZLES[this.currentPuzzleId];
    if (this.nlInput === puzzle.code) {
      this.setFeedback('success', '✓ Code accepted!');
      $('numlock-display').style.color = 'var(--success)';
      setTimeout(() => {
        if (puzzle.rewardItem) addItemToInventory(puzzle.rewardItem);
        $('numlock-display').style.color = '';
        this.markSolved(this.currentPuzzleId, 'The correct code was entered. Access granted.');
      }, 900);
    } else {
      this.setFeedback('error', '✗ Wrong code.');
      wrongAnswerFeedback();                           /* ★ Phase 12 */
      const disp = $('numlock-display');
      disp.classList.add('error-flash');
      this.nlInput = '';
      setTimeout(() => { this.updateNlDisplay(); this.clearFeedback(); }, 700);
    }
  },

  /* Riddle */
  initRiddle(puzzle) {
    $('panel-riddle').style.display  = 'block';
    $('riddle-question').textContent = puzzle.question;
    $('riddle-input').value          = '';
    $('riddle-input').className      = 'riddle-input';
    $('riddle-input').onkeydown = e => { if (e.key==='Enter') this.checkRiddle(); };
    setTimeout(() => $('riddle-input').focus(), 100);
  },
  checkRiddle() {
    const puzzle = PUZZLES[this.currentPuzzleId];
    const input  = $('riddle-input');
    const answer = input.value.trim().toLowerCase();
    if (!answer) return;
    if (puzzle.answers.includes(answer)) {
      input.className = 'riddle-input correct';
      this.setFeedback('success', '✓ Correct!');
      setTimeout(() => {
        if (puzzle.rewardItem) addItemToInventory(puzzle.rewardItem);
        if (puzzle.rewardClue) recordClue(puzzle.rewardClue);
        this.markSolved(this.currentPuzzleId, 'The riddle is solved. A hidden compartment opens.');
      }, 900);
    } else {
      input.className = 'riddle-input wrong';
      this.setFeedback('error', '✗ That\'s not it. Think again.');
      wrongAnswerFeedback();                           /* ★ Phase 12 */
      setTimeout(() => { input.value=''; input.className='riddle-input'; this.clearFeedback(); }, 1000);
    }
  },

  /* Symbol Match */
  initSymbols(puzzle) {
    $('panel-symbols').style.display = 'block';
    this.symSequence = [];
    this.renderSymbolProgress(puzzle);
    this.renderSymbolButtons(puzzle);
    this.clearFeedback();
  },
  renderSymbolProgress(puzzle) {
    $('symbol-progress').innerHTML = puzzle.correctOrder.map((_,i) =>
      `<div class="sym-slot" id="sym-slot-${i}">·</div>`
    ).join('');
  },
  renderSymbolButtons(puzzle) {
    const grid = $('symbol-grid');
    grid.innerHTML = puzzle.symbols.map((sym,i) =>
      `<button class="sym-btn" data-sym-idx="${i}">${sym}</button>`
    ).join('');
    grid.querySelectorAll('.sym-btn').forEach(btn =>
      btn.addEventListener('click', () => this.handleSymbolPress(parseInt(btn.dataset.symIdx), puzzle))
    );
  },
  handleSymbolPress(symIndex, puzzle) {
    const step     = this.symSequence.length;
    const expected = puzzle.correctOrder[step];
    if (symIndex === expected) {
      this.symSequence.push(symIndex);
      const slot = $(`sym-slot-${step}`);
      if (slot) { slot.textContent = puzzle.symbols[symIndex]; slot.classList.add('filled'); }
      if (this.symSequence.length === puzzle.correctOrder.length) {
        this.setFeedback('success', '✓ Sequence complete!');
        $$('.sym-btn').forEach(b => b.classList.add('disabled-sym'));
        setTimeout(() => this.markSolved(this.currentPuzzleId, 'The chemical sequence is correct. The sealed door clicks open.'), 900);
      }
    } else {
      this.setFeedback('error', '✗ Wrong symbol. Resetting…');
      wrongAnswerFeedback();                              /* ★ Phase 12 */
      const grid = $('symbol-grid');
      grid.classList.remove('shake');
      requestAnimationFrame(() => grid.classList.add('shake'));
      for (let i=0; i<this.symSequence.length; i++) $(`sym-slot-${i}`)?.classList.add('error');
      setTimeout(() => {
        this.symSequence = [];
        this.renderSymbolProgress(puzzle);
        grid.classList.remove('shake');
        this.clearFeedback();
      }, 900);
    }
  },

  /* Final Escape */
  initFinalEscape(puzzle) {
    $('panel-final').style.display = 'block';
    this.renderFinalChecklist(puzzle);
  },
  renderFinalChecklist(puzzle) {
    const conditions = [
      { label:`${ITEMS['exit_keycard'].icon} ${ITEMS['exit_keycard'].name}`, met:gameState.inventory.includes('exit_keycard'), hint:'Solve the riddle in the Secret Chamber.' },
      { label:`${ITEMS['cipher_page'].icon} ${ITEMS['cipher_page'].name}`,  met:gameState.inventory.includes('cipher_page'),  hint:'Unlock the writing desk in the Study Room.' },
      { label:'🔬 Chemical Sequence Solved', met:this.isSolved('puzzle_chemicals'), hint:'Complete the symbol panel in the Laboratory.' },
    ];
    const list = $('final-checklist');
    list.innerHTML = '';
    conditions.forEach(c => {
      const row = document.createElement('div');
      row.className = `final-check ${c.met?'met':'unmet'}`;
      row.innerHTML = `<span class="check-icon">${c.met?'✅':'⬜'}</span><div>${c.label}${!c.met?`<div style="font-size:.7rem;color:var(--text-faint);margin-top:.1rem">${c.hint}</div>`:''}</div>`;
      list.appendChild(row);
    });
    const allMet = conditions.every(c=>c.met);
    $('final-escape-btn').disabled = !allMet;
    if (allMet) this.setFeedback('success', '✓ All conditions met. The door is ready.');
    else { $('puzzle-feedback').textContent = `${conditions.filter(c=>!c.met).length} condition(s) still needed.`; $('puzzle-feedback').className='puzzle-feedback'; }
  },
  triggerFinalEscape() {
    this.setFeedback('success', '✓ Escape initiated…');
    $('final-escape-btn').disabled = true;
    setTimeout(() => {
      closeOverlay('overlay-puzzle');
      this.markSolved('puzzle_escape', 'All conditions satisfied. The emergency door opens.');
      setTimeout(() => triggerEnding(determineEndingType()), 1400); /* ★ Phase 10 */
    }, 1000);
  },
};

/* Wire puzzle controls */
$('puzzle-modal-close').addEventListener('click', () => closeOverlay('overlay-puzzle'));
$('hk-use-btn').addEventListener('click', () => PuzzleManager.useHiddenKey());
$$('.pk-btn[data-digit]').forEach(btn =>
  btn.addEventListener('click', () => PuzzleManager.nlPressDigit(btn.dataset.digit))
);
$('pk-clear').addEventListener('click',   () => PuzzleManager.nlClear());
$('pk-enter').addEventListener('click',   () => PuzzleManager.nlEnter());
$('riddle-submit').addEventListener('click', () => PuzzleManager.checkRiddle());
$('final-escape-btn').addEventListener('click', () => PuzzleManager.triggerFinalEscape());
$('solved-continue').addEventListener('click', () => closeOverlay('overlay-solved'));

/* ─────────────────────────────────────────────────────────────────
   17. ITEM MANAGER  (★ Phase 5)
   Controls the item detail modal and use-mode.

   inspect(itemId)
     Opens the detail modal for a given item. Populates icon,
     category badge, description, usage hint, combine hint.
     Shows Use and Combine buttons as appropriate.

   activateUseMode(itemId)
     Arms an item for use on room objects. Shows the use-mode bar,
     adds .use-mode-active to the viewport so eligible objects
     show a dashed outline. Re-renders inventory so armed slot glows.

   deactivateUseMode()
     Cancels use-mode. Hides bar, removes armed class.

   tryUseOn(objId)
     Called when any room object is clicked while use-mode is active.
     Checks if the armed item has an entry in the object's usableWith
     array. If yes: fires the effect and records it. If no: toast msg.
─────────────────────────────────────────────────────────────────── */
const ItemManager = {
  currentItemId:  null,
  useModeItemId:  null,

  inspect(itemId) {
    const item = ITEMS[itemId];
    if (!item) return;
    this.currentItemId = itemId;

    /* Populate modal */
    $('item-detail-icon').textContent  = item.icon;
    $('item-detail-name').textContent  = item.name;

    const badge = $('item-category-badge');
    badge.textContent          = (item.category || 'item').toUpperCase();
    badge.setAttribute('data-cat', item.category || 'default');

    $('item-detail-desc').textContent = item.desc;

    /* Usage hint */
    if (item.hint) {
      $('item-detail-hint').style.display = 'flex';
      $('item-detail-hint-text').textContent = item.hint;
    } else {
      $('item-detail-hint').style.display = 'none';
    }

    /* Combine hint */
    if (item.combinable && item.combineHint) {
      $('item-combine-hint').style.display = 'flex';
      $('item-combine-hint-text').textContent = item.combineHint;
    } else {
      $('item-combine-hint').style.display = 'none';
    }

    /* Show/hide Combine button */
    const combineBtn = $('item-combine-btn');
    combineBtn.style.display = item.combinable ? 'inline-flex' : 'none';

    /* Hide combine grid initially */
    $('combine-section').style.display = 'none';
    $('combine-feedback').textContent  = '';

    openOverlay('overlay-item-detail');
  },

  activateUseMode(itemId) {
    const item = ITEMS[itemId];
    if (!item) return;
    this.useModeItemId = itemId;
    closeOverlay('overlay-item-detail');

    /* Update use-mode bar */
    $('use-mode-icon').textContent     = item.icon;
    $('use-mode-item-name').textContent = item.name;
    $('use-mode-bar').style.display    = 'flex';

    logEntry(`Using: ${item.name} — click a room object to apply.`, 'item');
    toast(`🎯 ${item.name} armed. Click any object in the room.`);

    renderInventory();
    renderRoom();
  },

  deactivateUseMode() {
    this.useModeItemId = null;
    $('use-mode-bar').style.display = 'none';
    renderInventory();
    renderRoom();
  },

  tryUseOn(objId) {
    const armed   = this.useModeItemId;
    const objData = findObjectData(objId);

    if (!armed || !objData) { this.deactivateUseMode(); return; }

    /* Check if this object accepts the armed item */
    const match = objData.usableWith?.find(u => u.itemId === armed);

    if (!match) {
      const item = ITEMS[armed];
      toast(`The ${item.name} can't be used on ${objData.label}.`);
      logEntry(`${item.name} does not work on ${objData.label}.`, 'danger');
      return;
    }

    /* Check if this effect was already applied */
    const key = `${armed}_on_${objId}`;
    if (gameState.usedEffects.includes(key)) {
      toast('Already done here.');
      this.deactivateUseMode();
      return;
    }

    /* Record and fire the effect */
    gameState.usedEffects.push(key);
    this.deactivateUseMode();

    const effectFn = ITEM_EFFECTS[match.effect];
    if (effectFn) effectFn(objId);
    else console.warn(`Unknown effect: ${match.effect}`);
  },
};

/* Wire item detail buttons */
$('item-use-btn').addEventListener('click', () => {
  if (ItemManager.currentItemId) ItemManager.activateUseMode(ItemManager.currentItemId);
});

$('item-combine-btn').addEventListener('click', () => {
  const section = $('combine-section');
  if (section.style.display === 'none') {
    section.style.display = 'block';
    CombineManager.renderGrid(ItemManager.currentItemId);
  } else {
    section.style.display = 'none';
  }
});

$('use-mode-cancel').addEventListener('click', () => ItemManager.deactivateUseMode());

/* ─────────────────────────────────────────────────────────────────
   18. COMBINE MANAGER  (★ Phase 5)
   Handles item-to-item combination.

   renderGrid(focusedItemId)
     Fills the combine-grid inside the detail modal with all other
     held items. Each is a clickable combine-slot.

   tryCombine(focusedItemId, otherItemId)
     Searches COMBINATIONS for a recipe that contains both item IDs
     (regardless of order — ingredients is treated as a set).
     If found: removes ingredients, adds result, shows success overlay.
     If not found: shows an error message in combine-feedback.

   Note: three-item combinations (all three note fragments) are also
   supported — the grid just lets you click any one; the logic checks
   if ALL ingredients are in inventory.
─────────────────────────────────────────────────────────────────── */
const CombineManager = {
  renderGrid(focusedItemId) {
    const grid = $('combine-grid');
    grid.innerHTML = '';
    $('combine-feedback').textContent = '';
    $('combine-feedback').className   = 'combine-feedback';

    const others = gameState.inventory.filter(id => id !== focusedItemId);
    if (!others.length) {
      $('combine-feedback').textContent = 'No other items in inventory.';
      return;
    }

    others.forEach(itemId => {
      const item = ITEMS[itemId];
      if (!item) return;
      const slot = document.createElement('div');
      slot.className = 'combine-slot';
      slot.textContent = item.icon;

      const tip = document.createElement('span');
      tip.className   = 'combine-slot-tip';
      tip.textContent = item.name;
      slot.appendChild(tip);

      slot.addEventListener('click', () => this.tryCombine(focusedItemId, itemId));
      grid.appendChild(slot);
    });
  },

  tryCombine(itemA, itemB) {
    /* Find a recipe whose ingredients are a subset of the current inventory
       AND include both itemA and itemB */
    const recipe = COMBINATIONS.find(c => {
      const hasA   = c.ingredients.includes(itemA);
      const hasB   = c.ingredients.includes(itemB);
      const allHeld = c.ingredients.every(id => gameState.inventory.includes(id));
      return hasA && hasB && allHeld;
    });

    const fb = $('combine-feedback');

    if (!recipe) {
      fb.textContent = `${ITEMS[itemA].name} + ${ITEMS[itemB].name} — nothing happens.`;
      fb.className   = 'combine-feedback error';
      return;
    }

    /* Success — perform the combination */
    if (recipe.removeIngredients) {
      recipe.ingredients.forEach(id => {
        const idx = gameState.inventory.indexOf(id);
        if (idx > -1) gameState.inventory.splice(idx, 1);
      });
    }
    addItemToInventory(recipe.result);

    /* Show success overlay */
    closeOverlay('overlay-item-detail');
    $('combine-ing-a').textContent     = ITEMS[recipe.ingredients[0]].icon;
    $('combine-ing-b').textContent     = ITEMS[recipe.ingredients[recipe.ingredients.length-1]].icon;
    $('combine-result-icon').textContent = ITEMS[recipe.result].icon;
    $('combine-result-title').textContent = recipe.title;
    $('combine-result-body').textContent  = recipe.body;
    openOverlay('overlay-combine');
    AudioManager.play('combine');                     /* ★ Phase 8 */
    VFXManager.flashScreen('rgba(94,192,160,.18)');   /* ★ Phase 8 */

    logEntry(`Combined: ${recipe.ingredients.map(id=>ITEMS[id].name).join(' + ')} → ${ITEMS[recipe.result].name}`, 'combine');
    saveGame();
  },
};

$('combine-ok').addEventListener('click', () => closeOverlay('overlay-combine'));

/* ─────────────────────────────────────────────────────────────────
   18b. ★ PHASE 7 — HINT MANAGER
   Opens a progressive hint modal per puzzle.
   Hints are unlimited but each level levies a score penalty.
─────────────────────────────────────────────────────────────────── */
const HintManager = {
  activePuzzleId: null,

  /* Open — defaults to the current room's main puzzle */
  open() {
    const roomPuzzle = ROOM_META[gameState.currentRoom]?.mainPuzzle;
    this.activePuzzleId = roomPuzzle || Object.keys(PUZZLE_HINTS)[0];
    pauseGame();
    this.renderModal();
    openOverlay('overlay-hint');
  },

  selectPuzzle(puzzleId) {
    this.activePuzzleId = puzzleId;
    this.renderModal();
  },

  renderModal() {
    this.renderTabs();
    this.renderPuzzleInfo();
    this.renderCards();
    this.renderNextAction();
    this.renderFooter();
  },

  renderTabs() {
    const wrap = $('hint-tabs');
    wrap.innerHTML = '';
    Object.entries(PUZZLE_HINTS).forEach(([pid, data]) => {
      const usage    = gameState.hintUsage[pid] || { levelsShown: 0 };
      const isActive = pid === this.activePuzzleId;
      const isSolved = PuzzleManager.isSolved(pid);
      const btn = document.createElement('button');
      btn.className = `hint-tab${isActive ? ' active' : ''}${isSolved ? ' solved' : ''}`;
      btn.innerHTML = `
        <span class="ht-icon">${data.icon}</span>
        <span class="ht-name">${data.name}</span>
        <span class="ht-count">${usage.levelsShown}/3</span>`;
      btn.addEventListener('click', () => this.selectPuzzle(pid));
      wrap.appendChild(btn);
    });
  },

  renderPuzzleInfo() {
    const data    = PUZZLE_HINTS[this.activePuzzleId];
    const usage   = gameState.hintUsage[this.activePuzzleId] || { levelsShown: 0 };
    const isSolved = PuzzleManager.isSolved(this.activePuzzleId);
    $('hint-puzzle-name').textContent    = data.name;
    $('hint-puzzle-status').textContent  = `${usage.levelsShown} of 3 hints shown`;
    const badge = $('hint-puzzle-solved-badge');
    badge.style.display = isSolved ? 'inline-block' : 'none';
  },

  renderCards() {
    const data  = PUZZLE_HINTS[this.activePuzzleId];
    const usage = gameState.hintUsage[this.activePuzzleId] || { levelsShown: 0 };
    const wrap  = $('hint-cards');
    wrap.innerHTML = '';
    for (let i = 0; i < usage.levelsShown; i++) {
      const lvl  = data.levels[i];
      const card = document.createElement('div');
      card.className = `hint-card level-${lvl.level}`;
      card.innerHTML = `
        <div class="hint-card-header">
          <span class="hint-card-lvl-badge">${lvl.label}</span>
          <span class="hint-card-penalty">−${lvl.penalty} pts</span>
        </div>
        <p class="hint-card-text">${lvl.text}</p>`;
      wrap.appendChild(card);
    }
  },

  renderNextAction() {
    const data  = PUZZLE_HINTS[this.activePuzzleId];
    const usage = gameState.hintUsage[this.activePuzzleId] || { levelsShown: 0 };
    const next  = data.levels[usage.levelsShown];
    const revealWrap = $('hint-reveal-wrap');
    const allDone    = $('hint-all-done');

    if (!next) {
      revealWrap.style.display = 'none';
      allDone.style.display    = 'block';
      return;
    }
    revealWrap.style.display = 'flex';
    allDone.style.display    = 'none';
    $('hint-next-lvl-badge').textContent = `Level ${next.level}`;
    $('hint-next-label').textContent     = next.label;
    $('hint-next-penalty').textContent   = `−${next.penalty} pts`;
    $('hint-reveal-btn').textContent     = `🔍 Reveal ${next.label}`;
  },

  renderFooter() {
    const totalUsed = Object.values(gameState.hintUsage)
      .reduce((sum, u) => sum + (u.levelsShown || 0), 0);
    $('hint-total-used-display').textContent    = `${totalUsed} hint${totalUsed !== 1 ? 's' : ''} used`;
    $('hint-total-penalty-display').textContent = `−${gameState.totalHintPenalty} pts`;
  },

  revealNextHint() {
    const data  = PUZZLE_HINTS[this.activePuzzleId];
    const usage = gameState.hintUsage[this.activePuzzleId];
    const next  = data.levels[usage ? usage.levelsShown : 0];
    if (!next) return;

    if (!gameState.hintUsage[this.activePuzzleId])
      gameState.hintUsage[this.activePuzzleId] = { levelsShown: 0 };
    gameState.hintUsage[this.activePuzzleId].levelsShown++;
    gameState.totalHintPenalty += next.penalty;
    AudioManager.play('hint');   /* ★ Phase 8 */

    /* Update HUD hint badge */
    const totalUsed = Object.values(gameState.hintUsage)
      .reduce((sum, u) => sum + (u.levelsShown || 0), 0);
    const badge = $('hint-count');
    badge.style.display = 'flex';
    badge.textContent   = totalUsed;

    logEntry(`Hint revealed: ${data.name} — ${next.label} (−${next.penalty} pts)`, 'danger');
    saveGame();
    this.renderModal();
  },
};

/* Wire hint modal */
$('btn-hints').addEventListener('click', () => HintManager.open());
$('hint-modal-close').addEventListener('click', () => {
  closeOverlay('overlay-hint');
  resumeGame();
});
$('hint-reveal-btn').addEventListener('click', () => HintManager.revealNextHint());


/* ─────────────────────────────────────────────────────────────────
   18c. ★ PHASE 7 — SCORE CALCULATOR
   ★ Phase 9: added hiddenItemBonus component.
─────────────────────────────────────────────────────────────────── */

/* Items that require non-obvious actions to obtain (combine / use-on-object) */
const HIDDEN_ITEMS = [
  'flashlight_working',  /* combine: flashlight_dead + battery */
  'complete_note',       /* combine: all 3 note fragments */
  'master_key',          /* use: rusty_key on lab cabinet */
  'mysterious_artifact', /* use: master_key on locked box */
];

function countHiddenItemsFound() {
  return HIDDEN_ITEMS.filter(id =>
    gameState.inventory.includes(id) || gameState.collectedItems.includes(id)
  ).length;
}

function computeScore() {
  const base            = 1000;
  const timeBonus       = Math.floor(gameState.timerSeconds * 0.5);
  const clueBonus       = gameState.cluesFound.length * 15;
  const puzzleBonus     = gameState.solvedPuzzles.filter(p => p !== 'puzzle_escape').length * 50;
  const artifactBonus   = gameState.artifactPlaced ? 150 : 0;
  const hiddenItemBonus = countHiddenItemsFound() * 30;   /* ★ Phase 9 */
  const penalty         = gameState.totalHintPenalty || 0;
  const total           = Math.max(0, base + timeBonus + clueBonus + puzzleBonus + artifactBonus + hiddenItemBonus - penalty);
  return { total, base, timeBonus, clueBonus, puzzleBonus, artifactBonus, hiddenItemBonus, penalty };
}

/* ─────────────────────────────────────────────────────────────────
   ★ PHASE 9 — ACHIEVEMENTS
─────────────────────────────────────────────────────────────────── */
const ACHIEVEMENTS = {
  escape_artist: {
    id:'escape_artist', icon:'🚪',
    name:'Escape Artist',
    desc:'Successfully escaped the facility.',
    check: (type) => type !== 'timeout',
  },
  puzzle_master: {
    id:'puzzle_master', icon:'🧩',
    name:'Puzzle Master',
    desc:'Solved all puzzles without using any hints.',
    check: () => gameState.solvedPuzzles.filter(p => p !== 'puzzle_escape').length >= 4
              && gameState.totalHintPenalty === 0,
  },
  speed_runner: {
    id:'speed_runner', icon:'⚡',
    name:'Speed Runner',
    desc:'Escaped with more than 20 minutes remaining on the clock.',
    check: (type) => type !== 'timeout' && gameState.timerSeconds >= 1200,
  },
  detective: {
    id:'detective', icon:'🔍',
    name:'Detective',
    desc:'Discovered every clue hidden in the facility.',
    check: () => gameState.cluesFound.length >= Object.keys(CLUES).length,
  },
  collector: {
    id:'collector', icon:'🎒',
    name:'Collector',
    desc:'Found every hidden item — each one required a clever combination or deduction.',
    check: () => countHiddenItemsFound() >= HIDDEN_ITEMS.length,
  },
  /* ★ Phase 10 — tied to the perfect_escape ending */
  perfectionist: {
    id:'perfectionist', icon:'⭐',
    name:'Perfectionist',
    desc:'Achieved a Perfect Escape — all clues, all puzzles, artifact placed, zero hints.',
    check: (type) => type === 'perfect_escape',
  },
  /* ★ Phase 10 — tied to the secret_escape ending */
  truth_seeker: {
    id:'truth_seeker', icon:'🔮',
    name:'Truth Seeker',
    desc:'Uncovered the Secret Ending by finding all hidden items and placing the artifact.',
    check: (type) => type === 'secret_escape',
  },
};

/* ─────────────────────────────────────────────────────────────────
   ★ PHASE 9 — HIGH SCORE MANAGER
─────────────────────────────────────────────────────────────────── */
const HighScoreManager = {
  KEY: 'fivedoors_highscores',
  MAX: 5,

  load() {
    try {
      const raw = localStorage.getItem(this.KEY);
      return raw ? JSON.parse(raw) : [];
    } catch(e) { return []; }
  },

  add(score, endingType) {
    const list = this.load();
    list.push({ score, endingType, date: new Date().toLocaleDateString() });
    list.sort((a,b) => b.score - a.score);
    const trimmed = list.slice(0, this.MAX);
    try { localStorage.setItem(this.KEY, JSON.stringify(trimmed)); } catch(e){}
    return trimmed;
  },

  renderInto(container) {
    const list = this.load();
    if (!list.length) {
      container.innerHTML = '<p class="ach-empty">No scores yet — complete the game to set a record!</p>';
      return;
    }
    container.innerHTML = '';
    const medals = ['gold','silver','bronze'];
    list.forEach((entry, i) => {
      const row    = document.createElement('div');
      row.className = 'hs-row';
      const medal  = medals[i] || '';
      const endingLabel = ENDINGS[entry.endingType]
        ? `${ENDINGS[entry.endingType].icon} ${ENDINGS[entry.endingType].badge}`
        : '🚪 Escaped';
      row.innerHTML = `
        <span class="hs-rank ${medal}">${medal==='gold'?'🥇':medal==='silver'?'🥈':medal==='bronze'?'🥉':'#'+(i+1)}</span>
        <span class="hs-score">${entry.score.toLocaleString()}</span>
        <span class="hs-ending">${endingLabel}</span>
        <span class="hs-date">${entry.date || ''}</span>
      `;
      container.appendChild(row);
    });
  },
};

/* ─────────────────────────────────────────────────────────────────
   ★ PHASE 9 — ACHIEVEMENT MANAGER
─────────────────────────────────────────────────────────────────── */
const AchievementManager = {
  KEY: 'fivedoors_achievements',

  load() {
    try {
      const raw = localStorage.getItem(this.KEY);
      return raw ? JSON.parse(raw) : {};
    } catch(e) { return {}; }
  },

  save(data) {
    try { localStorage.setItem(this.KEY, JSON.stringify(data)); } catch(e){}
  },

  /* Check all achievements for the just-completed run; return newly unlocked array */
  checkAndUnlock(endingType) {
    const data          = this.load();
    const newlyUnlocked = [];
    for (const ach of Object.values(ACHIEVEMENTS)) {
      if (!data[ach.id] && ach.check(endingType)) {
        data[ach.id] = true;
        newlyUnlocked.push(ach);
      }
    }
    this.save(data);
    return newlyUnlocked;
  },

  /* Staggered slide-in notifications (top-right) */
  showUnlockNotifications(achievements) {
    achievements.forEach((ach, i) => {
      setTimeout(() => this._spawnNotif(ach), i * 900);
    });
  },

  _spawnNotif(ach) {
    const container = $('ach-notif-container');
    const el = document.createElement('div');
    el.className = 'ach-notif';
    el.innerHTML = `
      <span class="ach-notif-icon">${ach.icon}</span>
      <span class="ach-notif-text">
        <span class="ach-notif-eyebrow">Achievement Unlocked</span>
        <span class="ach-notif-name">${ach.name}</span>
        <span class="ach-notif-desc">${ach.desc}</span>
      </span>
    `;
    container.appendChild(el);
    /* Remove after animation completes (3.2s slide + 0.4s fade-out) */
    setTimeout(() => el.remove(), 3700);
  },

  /* Render the achievement screen overlay content */
  renderScreen() {
    const data      = this.load();
    const grid      = $('ach-grid');
    const countEl   = $('ach-count-label');
    const hsEl      = $('ach-highscores');

    /* High scores */
    HighScoreManager.renderInto(hsEl);

    /* Achievement cards */
    grid.innerHTML = '';
    let unlockCount = 0;
    for (const ach of Object.values(ACHIEVEMENTS)) {
      const isUnlocked = !!data[ach.id];
      if (isUnlocked) unlockCount++;
      const card = document.createElement('div');
      card.className = `ach-card ${isUnlocked ? 'unlocked' : 'locked'}`;
      card.innerHTML = `
        <span class="ach-card-icon">${ach.icon}</span>
        <span class="ach-card-text">
          <span class="ach-card-name">${ach.name}</span>
          <span class="ach-card-desc">${isUnlocked ? ach.desc : '???'}</span>
          <span class="ach-card-status">${isUnlocked ? '✓ Unlocked' : '— Locked'}</span>
        </span>
      `;
      grid.appendChild(card);
    }
    countEl.textContent = `${unlockCount} / ${Object.keys(ACHIEVEMENTS).length}`;
  },

  open() {
    this.renderScreen();
    openOverlay('overlay-achievements');
  },
};

/* ─────────────────────────────────────────────────────────────────
   ★ PHASE 8 — AUDIO MANAGER (Web Audio API synthesis, no files)
─────────────────────────────────────────────────────────────────── */
const AudioManager = {
  ctx:    null,
  muted:  false,

  /* Lazily create AudioContext on first user interaction */
  _getCtx() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },

  /* Master gain helper — routes everything through one gain node */
  _play(buildFn) {
    if (this.muted) return;
    try {
      const ctx    = this._getCtx();
      const master = ctx.createGain();
      master.gain.value = 0.55;
      master.connect(ctx.destination);
      buildFn(ctx, master, ctx.currentTime);
    } catch(e) { /* silence audio errors — never break game */ }
  },

  /* ── Individual sound generators ─────────────────────────── */

  /* Item picked up — ascending teal chime (C5-E5-G5) */
  pickup() {
    this._play((ctx, out, t) => {
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator(); const g = ctx.createGain();
        osc.type = 'sine'; osc.frequency.value = freq;
        g.gain.setValueAtTime(0, t + i*.08);
        g.gain.linearRampToValueAtTime(.35, t + i*.08 + .03);
        g.gain.exponentialRampToValueAtTime(.001, t + i*.08 + .28);
        osc.connect(g); g.connect(out);
        osc.start(t + i*.08); osc.stop(t + i*.08 + .3);
      });
    });
  },

  /* Door unlocked — satisfying two-click clunk */
  unlock() {
    this._play((ctx, out, t) => {
      /* click transient */
      const buf = ctx.createBuffer(1, ctx.sampleRate * .08, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i=0; i<d.length; i++) d[i] = (Math.random()*2-1) * Math.exp(-i/(d.length*.15));
      const src = ctx.createBufferSource(); src.buffer = buf; src.connect(out); src.start(t);
      /* low thud */
      const osc = ctx.createOscillator(); const g = ctx.createGain();
      osc.type = 'sine'; osc.frequency.setValueAtTime(140, t + .05);
      osc.frequency.exponentialRampToValueAtTime(70, t + .22);
      g.gain.setValueAtTime(.5, t + .05); g.gain.exponentialRampToValueAtTime(.001, t + .3);
      osc.connect(g); g.connect(out); osc.start(t+.05); osc.stop(t+.32);
    });
  },

  /* Puzzle solved — triumphant 4-note fanfare (C-E-G-C') */
  solved() {
    this._play((ctx, out, t) => {
      [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
        const osc = ctx.createOscillator(); const g = ctx.createGain();
        osc.type = 'triangle'; osc.frequency.value = freq;
        g.gain.setValueAtTime(0, t + i*.1);
        g.gain.linearRampToValueAtTime(.42, t + i*.1 + .04);
        g.gain.exponentialRampToValueAtTime(.001, t + i*.1 + .55);
        osc.connect(g); g.connect(out);
        osc.start(t + i*.1); osc.stop(t + i*.1 + .6);
      });
      /* shimmer on top */
      const osc2 = ctx.createOscillator(); const g2 = ctx.createGain();
      osc2.type='sine'; osc2.frequency.value = 2093;
      g2.gain.setValueAtTime(0, t+.38); g2.gain.linearRampToValueAtTime(.18, t+.42);
      g2.gain.exponentialRampToValueAtTime(.001, t+.9);
      osc2.connect(g2); g2.connect(out); osc2.start(t+.38); osc2.stop(t+.95);
    });
  },

  /* Wrong answer — descending buzz */
  wrong() {
    this._play((ctx, out, t) => {
      const osc = ctx.createOscillator(); const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240, t);
      osc.frequency.exponentialRampToValueAtTime(80, t + .22);
      g.gain.setValueAtTime(.3, t); g.gain.exponentialRampToValueAtTime(.001, t+.28);
      osc.connect(g); g.connect(out); osc.start(t); osc.stop(t+.3);
    });
  },

  /* Escape / game-won — ascending major-scale arpeggio */
  escape() {
    this._play((ctx, out, t) => {
      [261.63,329.63,392,523.25,659.25,783.99,1046.50].forEach((freq,i) => {
        const osc = ctx.createOscillator(); const g = ctx.createGain();
        osc.type = 'sine'; osc.frequency.value = freq;
        g.gain.setValueAtTime(0, t+i*.07);
        g.gain.linearRampToValueAtTime(.32, t+i*.07+.04);
        g.gain.exponentialRampToValueAtTime(.001, t+i*.07+.48);
        osc.connect(g); g.connect(out); osc.start(t+i*.07); osc.stop(t+i*.07+.5);
      });
    });
  },

  /* Item combination — two-note merge chime */
  combine() {
    this._play((ctx, out, t) => {
      [[440,.36],[554.37,.18]].forEach(([freq,dt]) => {
        const osc = ctx.createOscillator(); const g = ctx.createGain();
        osc.type = 'sine'; osc.frequency.value = freq;
        g.gain.setValueAtTime(0, t+dt); g.gain.linearRampToValueAtTime(.38, t+dt+.03);
        g.gain.exponentialRampToValueAtTime(.001, t+dt+.4);
        osc.connect(g); g.connect(out); osc.start(t+dt); osc.stop(t+dt+.45);
      });
    });
  },

  /* Hint revealed — soft ding (A4) */
  hint() {
    this._play((ctx, out, t) => {
      const osc = ctx.createOscillator(); const g = ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = 440;
      g.gain.setValueAtTime(.28, t); g.gain.exponentialRampToValueAtTime(.001, t+.45);
      osc.connect(g); g.connect(out); osc.start(t); osc.stop(t+.5);
    });
  },

  /* Clue discovered — mysterious minor-third swell */
  clue() {
    this._play((ctx, out, t) => {
      [[392,0],[466.16,.12],[523.25,.22]].forEach(([freq,dt]) => {
        const osc = ctx.createOscillator(); const g = ctx.createGain();
        osc.type = 'sine'; osc.frequency.value = freq;
        g.gain.setValueAtTime(0, t+dt); g.gain.linearRampToValueAtTime(.22, t+dt+.06);
        g.gain.exponentialRampToValueAtTime(.001, t+dt+.5);
        osc.connect(g); g.connect(out); osc.start(t+dt); osc.stop(t+dt+.55);
      });
    });
  },

  /* Timer warning — two-pulse alarm (square, 880 Hz) */
  warning() {
    this._play((ctx, out, t) => {
      [0, .28].forEach(dt => {
        const osc = ctx.createOscillator(); const g = ctx.createGain();
        osc.type = 'square'; osc.frequency.value = 880;
        g.gain.setValueAtTime(.18, t+dt); g.gain.exponentialRampToValueAtTime(.001, t+dt+.22);
        osc.connect(g); g.connect(out); osc.start(t+dt); osc.stop(t+dt+.25);
      });
    });
  },

  /* Timeout / game over — three-note descending doom (sawtooth) */
  timeout() {
    this._play((ctx, out, t) => {
      [[220,0],[174.61,.22],[146.83,.44]].forEach(([freq,dt]) => {
        const osc = ctx.createOscillator(); const g = ctx.createGain();
        osc.type = 'sawtooth'; osc.frequency.value = freq;
        g.gain.setValueAtTime(.4, t+dt); g.gain.exponentialRampToValueAtTime(.001, t+dt+.6);
        osc.connect(g); g.connect(out); osc.start(t+dt); osc.stop(t+dt+.65);
      });
    });
  },

  /* Convenience dispatcher */
  play(name) {
    if (typeof this[name] === 'function') this[name]();
  },

  toggleMute() {
    this.muted = !this.muted;
    const btn = $('btn-sound');
    btn.classList.toggle('muted', this.muted);
    btn.title = this.muted ? 'Sound Off' : 'Toggle Sound';
    /* persist preference */
    try { localStorage.setItem('fivedoors_sound_muted', this.muted ? '1' : '0'); } catch(e){}
  },

  init() {
    try {
      const saved = localStorage.getItem('fivedoors_sound_muted');
      if (saved === '1') { this.muted = true; $('btn-sound').classList.add('muted'); }
    } catch(e){}
  },
};

/* ─────────────────────────────────────────────────────────────────
   ★ PHASE 8 — VFX MANAGER (DOM particles, screen flash, shake)
─────────────────────────────────────────────────────────────────── */
const VFXManager = {

  /* Brief full-screen colour wash */
  flashScreen(color = 'rgba(94,192,160,.25)', isWrong = false) {
    const el = $('screen-flash');
    el.style.background = color;
    el.classList.remove('active', 'flash-wrong');
    void el.offsetWidth; /* force reflow to restart animation */
    el.classList.add(isWrong ? 'flash-wrong' : 'active');
  },

  /* Particle burst at (cx, cy) in viewport coordinates */
  spawnParticles(cx, cy, count = 18, color = '#5EC0A0') {
    const container = $('particle-container');
    for (let i = 0; i < count; i++) {
      const p     = document.createElement('div');
      const angle = (Math.PI * 2 * i) / count + (Math.random() - .5) * .8;
      const dist  = 60 + Math.random() * 90;
      const size  = 5 + Math.random() * 7;
      const dur   = .5 + Math.random() * .4;
      p.className = 'particle';
      p.style.cssText = [
        `left:${cx}px`, `top:${cy}px`,
        `--dx:${Math.cos(angle)*dist}px`, `--dy:${Math.sin(angle)*dist}px`,
        `--dur:${dur}s`, `--size:${size}px`,
        `background:${color}`,
      ].join(';');
      container.appendChild(p);
      setTimeout(() => p.remove(), (dur + .1) * 1000);
    }
  },

  /* Burst at screen centre (no coordinate needed) */
  spawnParticlesBurst(color) {
    this.spawnParticles(window.innerWidth / 2, window.innerHeight * .45, 22, color);
  },

  /* Shake the room viewport */
  shakeRoom() {
    const scene = $('room-scene');
    scene.classList.remove('shake-scene');
    void scene.offsetWidth;
    scene.classList.add('shake-scene');
    scene.addEventListener('animationend', () => scene.classList.remove('shake-scene'), {once:true});
  },

  /* Pop the last inventory slot (newly added item) */
  invSlotPop(slotIndex) {
    /* Wait one frame so renderInventory() has finished building the DOM */
    requestAnimationFrame(() => {
      const slots = $$('#inventory-grid .inv-slot');
      if (slots[slotIndex]) {
        slots[slotIndex].classList.remove('item-added');
        void slots[slotIndex].offsetWidth;
        slots[slotIndex].classList.add('item-added');
        slots[slotIndex].addEventListener('animationend',
          () => slots[slotIndex].classList.remove('item-added'), {once:true});
      }
    });
  },

  /* Door-opening animation on the door element */
  doorOpenAnim(doorEl) {
    if (!doorEl) return;
    doorEl.classList.add('door-opening');
    setTimeout(() => doorEl.classList.remove('door-opening'), 700);
  },

  /* Occasional random flicker burst */
  triggerFlicker() {
    const fl = $('room-flicker');
    if (!fl) return;
    fl.classList.remove('flicker-intense');
    void fl.offsetWidth;
    fl.classList.add('flicker-intense');
    fl.addEventListener('animationend', () => fl.classList.remove('flicker-intense'), {once:true});
  },
};

/* Periodic random flicker (once every 15–35 s) */
function startRoomAtmosphere() {
  function scheduleFlicker() {
    const delay = 15000 + Math.random() * 20000;
    setTimeout(() => { VFXManager.triggerFlicker(); scheduleFlicker(); }, delay);
  }
  scheduleFlicker();
}

/* ─────────────────────────────────────────────────────────────────
   19. ROOM NAVIGATION SYSTEM
─────────────────────────────────────────────────────────────────── */
function canAccessRoom(roomId) { return gameState.unlockedRooms.includes(roomId); }

function showRoomLockedMessage(roomId) {
  const meta      = ROOM_META[roomId];
  const prevIndex = ROOM_ORDER.indexOf(roomId) - 1;
  let hint = '';
  if (prevIndex >= 0) {
    const prevMeta   = ROOM_META[ROOM_ORDER[prevIndex]];
    const prevPuzzle = PUZZLES[prevMeta.mainPuzzle];
    hint = `Complete the ${prevPuzzle ? `"${prevPuzzle.title}"` : 'main'} puzzle in the ${prevMeta.name}.`;
  }
  $('room-locked-title').textContent = `${meta.name} — Locked`;
  $('room-locked-msg').textContent   = 'This room is not yet accessible.';
  $('room-locked-hint').textContent  = hint;
  openOverlay('overlay-room-locked');
}

function navigateToRoom(roomId) {
  if (roomId === gameState.currentRoom) { toast(`Already in ${ROOM_META[roomId].name}.`); return; }
  if (!canAccessRoom(roomId)) { showRoomLockedMessage(roomId); return; }
  logEntry(`Travelling to ${ROOM_META[roomId].name}.`, 'door');
  navigateTo(roomId, 0);
}

function renderRoomNavBar() {
  const bar = $('room-nav-bar');
  bar.innerHTML = '';
  ROOM_ORDER.forEach((roomId, index) => {
    if (index > 0) {
      const arrow = document.createElement('div');
      arrow.className = 'rnb-connector';
      arrow.textContent = '→';
      bar.appendChild(arrow);
    }
    const meta      = ROOM_META[roomId];
    const isCurrent   = roomId === gameState.currentRoom;
    const isLocked    = !canAccessRoom(roomId);
    const isCompleted = PuzzleManager.isSolved(meta.mainPuzzle);

    let stateClass = '';
    let statusText = '';
    if (isCurrent)        { stateClass='rnb-current';   statusText='▶'; }
    else if (isLocked)    { stateClass='rnb-locked';    statusText='🔒'; }
    else if (isCompleted) { stateClass='rnb-completed'; statusText='✓'; }

    const btn = document.createElement('button');
    btn.className = `rnb-btn ${stateClass}`;
    btn.innerHTML = `
      <span class="rnb-num">ROOM ${index+1}</span>
      <span class="rnb-icon">${meta.icon}</span>
      <span class="rnb-name">${meta.name}</span>
      ${statusText ? `<span class="rnb-status">${statusText}</span>` : ''}
    `;
    btn.addEventListener('click', () =>
      isLocked ? showRoomLockedMessage(roomId) : navigateToRoom(roomId)
    );
    bar.appendChild(btn);
  });
}

function renderRoomMap() {
  const grid = $('map-room-grid');
  grid.innerHTML = '';
  let completedCount = 0;

  ROOM_ORDER.forEach((roomId, index) => {
    const meta        = ROOM_META[roomId];
    const isCurrent   = roomId === gameState.currentRoom;
    const isLocked    = !canAccessRoom(roomId);
    const isCompleted = PuzzleManager.isSolved(meta.mainPuzzle);
    if (isCompleted) completedCount++;

    let statusText = '', statusClass = '', cardClass = '', badge = '';
    if (isCurrent)        { statusText='▶ You are here'; statusClass='status-current';   cardClass='map-current';   badge=''; }
    else if (isCompleted) { statusText='✓ Cleared';       statusClass='status-completed'; cardClass='map-completed'; badge='✅'; }
    else if (isLocked)    { statusText='🔒 Locked';        statusClass='status-locked';   cardClass='map-locked';    badge='🔒'; }
    else                  { statusText='Unlocked';         statusClass='status-unlocked'; cardClass='';              badge=''; }

    const puzzleData = PUZZLES[meta.mainPuzzle];
    const card = document.createElement('div');
    card.className = `map-room-card ${cardClass}`;
    card.innerHTML = `
      ${badge ? `<span class="map-card-badge">${badge}</span>` : ''}
      <span class="map-card-num">ROOM ${index+1}</span>
      <span class="map-card-icon">${meta.icon}</span>
      <span class="map-card-name">${meta.name}</span>
      <span class="map-card-status ${statusClass}">${statusText}</span>
      <span class="map-card-puzzle">${puzzleData ? puzzleData.title : 'Final Escape'}</span>
    `;
    card.addEventListener('click', () => {
      closeOverlay('overlay-map');
      isLocked ? showRoomLockedMessage(roomId) : navigateToRoom(roomId);
    });
    grid.appendChild(card);
  });

  const pct = Math.round((completedCount / ROOM_ORDER.length) * 100);
  $('map-prog-fill').style.width  = `${pct}%`;
  $('map-prog-label').textContent = `${completedCount} of ${ROOM_ORDER.length} rooms cleared`;
}

$('btn-map').addEventListener('click', () => { renderRoomMap(); openOverlay('overlay-map'); });

/* ─────────────────────────────────────────────────────────────────
   20. PUZZLE PROGRESS UI
─────────────────────────────────────────────────────────────────── */
const PROGRESS_PUZZLES = [
  { id:'puzzle_keypad',    label:'Entry Keypad',      dot:0 },
  { id:'puzzle_desk',      label:'Study Desk Lock',   dot:1 },
  { id:'puzzle_chemicals', label:'Chemical Sequence', dot:2 },
  { id:'puzzle_riddle',    label:'Chamber Riddle',    dot:3 },
];

function renderPuzzleProgress() {
  const list = $('puzzle-progress-list');
  list.innerHTML = '';
  let solved = 0;
  PROGRESS_PUZZLES.forEach(p => {
    const isSolved = PuzzleManager.isSolved(p.id);
    if (isSolved) solved++;
    const row = document.createElement('div');
    row.className = `puzzle-progress-item ${isSolved?'solved':''}`;
    row.innerHTML = `<span class="pip"></span>${p.label}`;
    row.addEventListener('click', () =>
      toast(isSolved ? `✅ ${p.label} — solved` : `🔒 ${p.label} — not yet solved`)
    );
    list.appendChild(row);
    const dot = $(`ptd-${p.dot}`);
    if (dot) isSolved ? dot.classList.add('solved') : dot.classList.remove('solved');
  });
  $('puzzle-count').textContent = `${solved} / 4`;
}

/* ─────────────────────────────────────────────────────────────────
   21. TIMER  (★ Phase 6 — 30 min, milestones, urgency, pause)
─────────────────────────────────────────────────────────────────── */
const CIRCUMFERENCE = 2 * Math.PI * 26;
let timerInterval = null;

/* ── Urgency body-class management ── */
function applyTimerUrgency(s) {
  const body = document.body;
  if (s <= 300) {
    body.classList.remove('timer-warning');
    body.classList.add('timer-critical');
    $('timer-status-label').textContent = 'CRITICAL!';
  } else if (s <= 600) {
    body.classList.remove('timer-critical');
    body.classList.add('timer-warning');
    $('timer-status-label').textContent = 'WARNING!';
  } else {
    body.classList.remove('timer-warning','timer-critical');
    $('timer-status-label').textContent = 'TIME LEFT';
  }
}

/* ── Milestone popups (10 min → warning, 5 min → critical) ── */
function checkTimerMilestones(s) {
  if (s === 600 && !gameState.timerMilestonesHit.includes('warning10')) {
    gameState.timerMilestonesHit.push('warning10');
    showTimerWarning('warning');
  }
  if (s === 300 && !gameState.timerMilestonesHit.includes('warning5')) {
    gameState.timerMilestonesHit.push('warning5');
    showTimerWarning('critical');
  }
}

function showTimerWarning(type) {
  AudioManager.play('warning');  /* ★ Phase 8 */
  pauseGame();   /* freeze the clock while modal is open */
  const isCritical = type === 'critical';
  const modal = $('timer-warning-modal');
  modal.classList.toggle('critical', isCritical);

  $('tw-icon').textContent  = isCritical ? '🚨' : '⏰';
  $('tw-title').textContent = isCritical ? '5 Minutes Left!' : '10 Minutes Remaining!';
  $('tw-body').textContent  = isCritical
    ? 'Time is almost up — complete the remaining puzzles NOW!'
    : 'You have 10 minutes left. Keep collecting clues and solving puzzles.';

  const btn = $('tw-ok');
  btn.className   = `btn tw-btn ${isCritical ? 'tw-btn-critical' : 'tw-btn-warning'}`;
  btn.textContent = isCritical ? '🚨 Push Through!' : '⚡ Keep Going!';

  logEntry(
    isCritical ? '🚨 CRITICAL — only 5 minutes remaining!' : '⚠️ Warning — 10 minutes remaining!',
    'danger'
  );
  openOverlay('overlay-timer-warning');
}

$('tw-ok').addEventListener('click', () => {
  closeOverlay('overlay-timer-warning');
  resumeGame();
});

/* ── Core display update ── */
function updateTimerDisplay() {
  const s   = gameState.timerSeconds;
  const min = String(Math.floor(s / 60)).padStart(2,'0');
  const sec = String(s % 60).padStart(2,'0');
  $('hud-timer').textContent = `${min}:${sec}`;

  const ratio  = Math.max(0, s / TOTAL_SECONDS);
  const offset = CIRCUMFERENCE * (1 - ratio);
  $('timer-ring-fill').style.strokeDashoffset = offset;
  /* stroke colour controlled by CSS urgency classes */
  $('timer-ring-fill').style.stroke = '';

  applyTimerUrgency(s);
}

/* ── Pause / Resume ── */
function pauseGame() {
  if (gameState.isPaused) return;
  gameState.isPaused = true;
  clearInterval(timerInterval); timerInterval = null;
  document.body.classList.add('is-paused');
  logEntry('Game paused.', 'system');
}

function resumeGame() {
  if (!gameState.isPaused) return;
  gameState.isPaused = false;
  document.body.classList.remove('is-paused');
  startTimer();
  logEntry('Game resumed.', 'system');
}

/* ── startTimer / stopTimer ── */
function startTimer() {
  if (timerInterval) return;          /* already ticking */
  gameState.timerRunning = true;
  gameState.isPaused     = false;
  document.body.classList.remove('is-paused');
  updateTimerDisplay();
  timerInterval = setInterval(() => {
    if (gameState.timerSeconds <= 0) {
      clearInterval(timerInterval); timerInterval = null;
      gameState.timerRunning = false;
      triggerEnding('timeout');
      return;
    }
    gameState.timerSeconds--;
    checkTimerMilestones(gameState.timerSeconds);
    updateTimerDisplay();
    if (gameState.timerSeconds % 60 === 0) {   /* ★ Phase 11: auto-save each minute silently */
      saveGame(true);
      SaveManager.updateMenuTimestamp();
    }
  }, 1000);
}

function stopTimer() {
  clearInterval(timerInterval); timerInterval = null;
  gameState.timerRunning = false;
}

/* ─────────────────────────────────────────────────────────────────
   22. HINTS  (★ Phase 7 — HintManager wired above in section 18b)
─────────────────────────────────────────────────────────────────── */
/* HintManager listeners are already attached in section 18b. */

/* ─────────────────────────────────────────────────────────────────
   23. ENDINGS  (★ Phase 5 — True Escape ending if artifact placed)
─────────────────────────────────────────────────────────────────── */
/* ─────────────────────────────────────────────────────────────────
   ★ PHASE 10 — FIVE ENDINGS
   Each ending has: icon, badge label, title, tagline, body,
   theme key (maps to CSS data-ending attribute), and audio cue.
─────────────────────────────────────────────────────────────────── */
const ENDINGS = {

  /* ── 1. Perfect Escape ───────────────────────────────────────── */
  perfect_escape: {
    icon:    '⭐',
    badge:   'PERFECT ESCAPE',
    title:   'Perfect Escape',
    tagline: 'Flawless. Every secret uncovered. Every clue decoded.',
    theme:   'perfect_escape',
    audio:   'escape',
    body:
`The final door swings open without resistance. You didn't rush — you studied, you listened, you solved.

Every clue on the wall. Every item in your hands. Every puzzle cracked without a whisper of help.

Dr. V's notes said this facility had never been beaten clean. The security log will disagree.

You didn't just escape Five Doors.
You mastered it.`,
  },

  /* ── 2. Secret Ending ────────────────────────────────────────── */
  secret_escape: {
    icon:    '🔮',
    badge:   'SECRET ENDING',
    title:   'The Truth Revealed',
    tagline: 'You found what they tried to bury.',
    theme:   'secret_escape',
    audio:   'escape',
    body:
`The artifact hums as you press it into the stone pedestal. The walls respond — panels slide, concealed drawers unlock, a seam of light traces the shape of a door that wasn't there before.

Behind it: a server room. Drives stacked floor to ceiling. Files marked CLASSIFIED — PROJECT FIVE DOORS — DO NOT RETRIEVE.

Dr. V didn't build an escape room. This was a selection process. They were watching for someone exactly like you.

Now you have everything.
What you do next is up to you.`,
  },

  /* ── 3. Detective Ending ─────────────────────────────────────── */
  detective_escape: {
    icon:    '🔍',
    badge:   'DETECTIVE',
    title:   'The Detective\'s Exit',
    tagline: 'No clue escaped your notice.',
    theme:   'detective_escape',
    audio:   'escape',
    body:
`The exit door opens, but you pause before crossing it.

You've read every note, studied every wall, pieced together a picture that the room was never supposed to give you.

You know Dr. V's name. You know the project codename. You know this wasn't an accident — the rooms were designed by someone who expected you to fail quietly.

You step outside and pull out your phone.
There are calls to make.`,
  },

  /* ── 4. Normal Escape ────────────────────────────────────────── */
  escape: {
    icon:    '🚪',
    badge:   'ESCAPED',
    title:   'You Escaped',
    tagline: 'Freedom — hard-won, but earned.',
    theme:   'escape',
    audio:   'escape',
    body:
`The emergency door hits the wall with a crack and cool night air floods the corridor.

You don't look back. Past the trees, past the fence, past the sign you didn't stop to read on the way in.

Five rooms. Five locks. One way out.

You found it.`,
  },

  /* ── 5. Timeout Ending ───────────────────────────────────────── */
  timeout: {
    icon:    '💀',
    badge:   'GAME OVER',
    title:   'Time\'s Up',
    tagline: 'The lock clicks. The lights go out.',
    theme:   'timeout',
    audio:   'timeout',
    body:
`The last digit on the clock rolls to zero.

The overhead lights shut off in sequence — one room at a time, moving toward you. Every electronic lock re-engages with a sound like something being sealed permanently.

In the dark you hear footsteps. Calm. Deliberate. Certain.

They've done this before.
They know exactly where to look.`,
  },
};

/* ─────────────────────────────────────────────────────────────────
   ★ PHASE 10 — ENDING DETERMINATION
   Evaluates game state at escape time to select the best ending.
   Called instead of passing 'true_escape' / 'escape' manually.
─────────────────────────────────────────────────────────────────── */
function determineEndingType() {
  const allPuzzlesSolved  = gameState.solvedPuzzles.filter(p => p !== 'puzzle_escape').length >= 4;
  const allCluesFound     = gameState.cluesFound.length >= Object.keys(CLUES).length;
  const allHiddenFound    = countHiddenItemsFound() >= HIDDEN_ITEMS.length;
  const noHintsUsed       = gameState.totalHintPenalty === 0;
  const artifactPlaced    = gameState.artifactPlaced;
  const timeRemaining     = gameState.timerSeconds;

  /* Perfect: all puzzles + all clues + artifact + no hints + still has time */
  if (allPuzzlesSolved && allCluesFound && artifactPlaced && noHintsUsed && timeRemaining > 0)
    return 'perfect_escape';

  /* Secret: all 4 hidden items found + artifact placed */
  if (allHiddenFound && artifactPlaced)
    return 'secret_escape';

  /* Detective: all clues found (escape with full journal) */
  if (allCluesFound)
    return 'detective_escape';

  /* Normal: escaped but conditions for above not met */
  return 'escape';
}

function triggerEnding(type) {
  stopTimer();
  document.body.classList.remove('timer-warning','timer-critical','is-paused');

  const e = ENDINGS[type] || ENDINGS.escape;

  /* ★ Phase 8 — play ending sound */
  AudioManager.play(e.audio || (type === 'timeout' ? 'timeout' : 'escape'));

  /* ★ Phase 10 — apply theme + populate new badge / tagline elements */
  const modalEl = $('modal-ending');
  modalEl.setAttribute('data-ending', e.theme || type);

  $('ending-badge-icon').textContent  = e.icon  || '🚪';
  $('ending-badge-label').textContent = e.badge || 'ESCAPED';
  $('ending-title').textContent       = e.title;
  $('ending-tagline').textContent     = e.tagline || '';
  $('ending-body').textContent        = e.body;

  /* ── ★ Phase 7 — score calculation ── */
  const score = computeScore();
  $('score-value').textContent = score.total.toLocaleString();

  /* ★ Phase 9 — score breakdown rows (now includes hidden item bonus) */
  const bd = $('score-breakdown');
  bd.innerHTML = '';
  const rows = [
    { label:'Base',           val:`+${score.base}`,              cls:'sr-pos'    },
    { label:'Time left',      val:`+${score.timeBonus}`,         cls:'sr-pos'    },
    { label:'Clues',          val:`+${score.clueBonus}`,         cls:'sr-pos'    },
    { label:'Puzzles',        val:`+${score.puzzleBonus}`,       cls:'sr-pos'    },
    { label:'Artifact',       val: score.artifactBonus > 0 ? `+${score.artifactBonus}` : '—', cls: score.artifactBonus > 0 ? 'sr-pos' : '' },
    { label:'Hidden items',   val: score.hiddenItemBonus > 0 ? `+${score.hiddenItemBonus}` : '—', cls: score.hiddenItemBonus > 0 ? 'sr-hidden' : '' },
    { label:'Hint penalty',   val: score.penalty > 0 ? `−${score.penalty}` : '—', cls: score.penalty > 0 ? 'sr-neg' : '' },
  ];
  rows.forEach(r => {
    const span = document.createElement('span');
    span.className = 'score-row';
    span.innerHTML = `${r.label}: <span class="sr-val ${r.cls}">${r.val}</span>`;
    bd.appendChild(span);
  });

  /* Ending stats grid */
  const elapsed = TOTAL_SECONDS - gameState.timerSeconds;
  const em = String(Math.floor(elapsed/60)).padStart(2,'0');
  const es = String(elapsed%60).padStart(2,'0');
  const psv = gameState.solvedPuzzles.filter(p => p !== 'puzzle_escape').length;
  const totalHintsUsed = Object.values(gameState.hintUsage)
    .reduce((sum, u) => sum + (u.levelsShown || 0), 0);
  const hiddenFound = countHiddenItemsFound();

  $('ending-stats').innerHTML = `
    <span>Time taken</span>       <span>${em}:${es}</span>
    <span>Items found</span>      <span>${gameState.inventory.length}</span>
    <span>Clues found</span>      <span>${gameState.cluesFound.length} / ${Object.keys(CLUES).length}</span>
    <span>Puzzles solved</span>   <span>${psv} / 4</span>
    <span>Rooms visited</span>    <span>${gameState.visitedRooms.length} / 5</span>
    <span>Hidden items</span>     <span>${hiddenFound} / ${HIDDEN_ITEMS.length}</span>
    <span>Artifact placed</span>  <span>${gameState.artifactPlaced ? '✅ Yes' : '❌ No'}</span>
    <span>Hints used</span>       <span>${totalHintsUsed} (−${score.penalty} pts)</span>
    <span>Ending</span>           <span>${(ENDINGS[type] ? ENDINGS[type].badge : 'Escaped')}</span>
  `;

  /* ★ Phase 9 — save high score */
  HighScoreManager.add(score.total, type);

  /* ★ Phase 9 — check + unlock achievements */
  const newlyUnlocked = AchievementManager.checkAndUnlock(type);

  /* Show newly unlocked achievements inline on the ending card */
  const enaSection = $('ending-new-ach');
  if (newlyUnlocked.length) {
    const enaCards = $('ena-cards');
    enaCards.innerHTML = '';
    newlyUnlocked.forEach(ach => {
      const card = document.createElement('div');
      card.className = 'ena-card';
      card.innerHTML = `
        <span class="ena-icon">${ach.icon}</span>
        <span class="ena-text">
          <span class="ena-name">${ach.name}</span>
          <span class="ena-desc">${ach.desc}</span>
        </span>
      `;
      enaCards.appendChild(card);
    });
    enaSection.style.display = 'block';
  } else {
    enaSection.style.display = 'none';
  }

  openOverlay('overlay-ending');

  /* Fire staggered notification toasts after modal opens */
  if (newlyUnlocked.length) {
    setTimeout(() => AchievementManager.showUnlockNotifications(newlyUnlocked), 1200);
  }

  /* ★ Phase 10 — ending-specific VFX */
  if (type === 'perfect_escape') {
    setTimeout(() => {
      VFXManager.spawnParticlesBurst('#e8b84b');
      setTimeout(() => VFXManager.spawnParticlesBurst('#fff'), 350);
      setTimeout(() => VFXManager.spawnParticlesBurst('#e8b84b'), 700);
    }, 700);
  } else if (type === 'secret_escape') {
    setTimeout(() => {
      VFXManager.spawnParticlesBurst('#9b72cf');
      setTimeout(() => VFXManager.spawnParticlesBurst('#e8b84b'), 500);
    }, 700);
  } else if (type === 'detective_escape') {
    setTimeout(() => VFXManager.spawnParticlesBurst('#4fc3f7'), 700);
  } else if (type === 'escape') {
    setTimeout(() => VFXManager.spawnParticlesBurst('#5ec0a0'), 600);
  } else if (type === 'timeout') {
    setTimeout(() => VFXManager.flashScreen('rgba(224,85,85,.35)', true), 300);
  }

  SaveManager.deleteSave();  /* ★ Phase 11: clear both save + meta */
}

$('ending-replay').addEventListener('click', () => {
  closeOverlay('overlay-ending');
  resetGame();
  showScreen('title');
  SaveManager.renderTitlePreview(); /* ★ Phase 11: update strip (no save after end) */
});
$('btn-ending-achievements').addEventListener('click', () => AchievementManager.open()); /* ★ Phase 9 */

/* ─────────────────────────────────────────────────────────────────
   24. EVENT LISTENERS — HUD & MENU
─────────────────────────────────────────────────────────────────── */
$('btn-sound').addEventListener('click', () => AudioManager.toggleMute()); /* ★ Phase 8 */
/* ★ Phase 9 — achievement screen */
$('btn-title-achievements').addEventListener('click', () => AchievementManager.open());
$('ach-modal-close').addEventListener('click', () => closeOverlay('overlay-achievements'));
$('btn-save').addEventListener('click', () => { saveGame(); toast('💾 Game saved.'); });
/* ── Pause menu ─────────────────────────────────────────────── */
$('btn-menu').addEventListener('click', () => {
  pauseGame();
  SaveManager.updateMenuTimestamp();
  openOverlay('overlay-menu');
});
$('menu-resume').addEventListener('click', () => { closeOverlay('overlay-menu'); resumeGame(); });
$('menu-save').addEventListener('click', () => {
  saveGame();
  SaveManager.updateMenuTimestamp();
  toast('💾 Game saved.');
  closeOverlay('overlay-menu');
  resumeGame();
});
$('menu-map').addEventListener('click', () => { closeOverlay('overlay-menu'); renderRoomMap(); openOverlay('overlay-map'); });
$('menu-journal').addEventListener('click', () => { closeOverlay('overlay-menu'); renderJournal(); openOverlay('overlay-journal'); });
$('menu-title').addEventListener('click', () => {
  stopTimer();
  document.body.classList.remove('timer-warning','timer-critical','is-paused');
  closeOverlay('overlay-menu');
  showScreen('title');
  SaveManager.renderTitlePreview();   /* refresh strip when returning to title */
});

/* ★ Phase 11 — Restart (in-game via menu) */
$('menu-restart').addEventListener('click', () => {
  closeOverlay('overlay-menu');
  openOverlay('overlay-restart-confirm');
});
$('restart-confirm-yes').addEventListener('click', () => {
  closeOverlay('overlay-restart-confirm');
  SaveManager.deleteSave();
  resetGame();
  beginGame();
});
$('restart-confirm-no').addEventListener('click', () => {
  closeOverlay('overlay-restart-confirm');
  openOverlay('overlay-menu');
});

/* ★ Phase 11 — Delete save (in-game via menu) */
$('menu-delete').addEventListener('click', () => {
  closeOverlay('overlay-menu');
  openOverlay('overlay-delete-confirm');
});
$('delete-confirm-yes').addEventListener('click', () => {
  SaveManager.deleteSave();
  closeOverlay('overlay-delete-confirm');
  toast('🗑 Save deleted.');
  stopTimer();
  document.body.classList.remove('timer-warning','timer-critical','is-paused');
  showScreen('title');
  SaveManager.renderTitlePreview();
});
$('delete-confirm-no').addEventListener('click', () => {
  closeOverlay('overlay-delete-confirm');
  openOverlay('overlay-menu');
});

/* ── Title screen buttons ────────────────────────────────────── */
/* New Game — check for existing save first */
$('btn-new-game').addEventListener('click', () => {
  try {
    if (SaveManager.hasSave()) {
      openOverlay('overlay-new-game-confirm');
    } else {
      resetGame();
      beginGame();
    }
  } catch(err) {
    alert('CRASH: ' + err.message + '\n\n' + err.stack);
  }
});
$('new-game-confirm-yes').addEventListener('click', () => {
  closeOverlay('overlay-new-game-confirm');
  SaveManager.deleteSave();
  resetGame();
  beginGame();
});
$('new-game-confirm-no').addEventListener('click', () => {
  closeOverlay('overlay-new-game-confirm');
});

/* Load Save — open metadata preview modal */
$('btn-load-game').addEventListener('click', () => {
  if (!SaveManager.hasSave()) { toast('No saved game found.'); return; }
  SaveManager.renderLoadCard();
  openOverlay('overlay-load-save');
});
$('load-save-confirm').addEventListener('click', () => {
  closeOverlay('overlay-load-save');
  if (loadGame()) { beginGame(); toast('Save loaded — keep going!'); }
  else            { toast('Could not load save.'); }
});
$('load-save-delete').addEventListener('click', () => {
  closeOverlay('overlay-load-save');
  openOverlay('overlay-delete-confirm');
});
$('load-save-close').addEventListener('click', () => closeOverlay('overlay-load-save'));
$('load-save-cancel').addEventListener('click', () => closeOverlay('overlay-load-save'));

/* ★ Phase 11 — Quick delete from title-screen save strip */
$('tsp-del').addEventListener('click', () => {
  openOverlay('overlay-delete-confirm');
});

/* ─────────────────────────────────────────────────────────────────
   25. INIT
─────────────────────────────────────────────────────────────────── */
function beginGame() {
  showScreen('game');
  $('hud-room-name').textContent = ROOM_META[gameState.currentRoom]?.name || '';

  /* Restore hint badge if any hints were used in a loaded save */
  const totalHintsUsed = Object.values(gameState.hintUsage || {})
    .reduce((sum, u) => sum + (u.levelsShown || 0), 0);
  if (totalHintsUsed > 0) {
    $('hint-count').style.display = 'flex';
    $('hint-count').textContent   = totalHintsUsed;
  }

  if (gameState.cluesFound.length > 0) {
    $('clue-count-badge').style.display = 'flex';
    $('clue-count-badge').textContent   = gameState.cluesFound.length;
  }

  navigateTo(gameState.currentRoom, gameState.currentView);
  renderInventory();
  renderPuzzleProgress();
  renderRoomNavBar();
  applyTimerUrgency(gameState.timerSeconds);   /* restore urgency visuals on load */
  AudioManager.init();        /* ★ Phase 8 — restore mute preference */
  startRoomAtmosphere();      /* ★ Phase 8 — start periodic flicker */
  startTimer();

  logEntry('The door locks behind you.', 'system');
  logEntry('Five rooms. Collect items, combine tools, solve puzzles. Escape.', 'system');
  logEntry('Tip: click inventory items to inspect, use, or combine them.', 'system');
}

/* loading screen removed */

showScreen('title');
SaveManager.renderTitlePreview();  /* ★ Phase 11: show save strip on first page load */
