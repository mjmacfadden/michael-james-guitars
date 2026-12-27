// =========================================================================
// Michael James Guitars — Jam Session Backing Tracks Library
// =========================================================================
// To add a new backing track, append an object to window.CBG_JAM_TRACKS:
//   id:                Unique number (used in share URLs: jam.html?id=1)
//   title:             Track title shown in the library and player header
//   artist:            YouTube channel / creator name
//   youtubeId:         11-character YouTube video ID
//   key:               Musical key (e.g. 'G', 'A', 'D', 'E', 'C', 'Am', 'Cm')
//   bpm:               Tempo in beats per minute (used for timeline sync)
//   beatsPerBar:       Beats per measure (usually 4)
//   startOffset:       Seconds before Bar 1 Beat 1 begins in the video
//   style:             Genre/feel label (e.g. 'Slow Blues', 'Chicago Shuffle')
//   tags:              Filterable hashtags (e.g. '#blues #slow #12bar')
//   defaultScale:      Optional default scale id for Solo Scales tab
//                      ('blues' | 'minPent' | 'majPent' | 'mixolydian' | 'dorian' | 'major')
//   recommendedScales: Array of { id, name, notes } tips for improvising
//   bars:              Ordered list of chord symbols per bar (loops automatically)
//                      Use strings like 'G', 'C', 'D', 'G7', 'Am', etc.
//                      For split bars (2 chords in 1 bar), use an array: ['G', 'D']
// =========================================================================

window.CBG_JAM_TRACKS = [
    {
        id: 1,
        title: "Slow Blues Guitar Backing Track in G",
        artist: "BackingtrackTV",
        youtubeId: "ojCojlLfkzI",
        key: "G",
        bpm: 55,
        beatsPerBar: 4,
        startOffset: 6.0,
        style: "Slow Blues",
        tags: "#blues #slow #12bar",
        defaultScale: "blues",
        notes: "Classic 12-bar quick-change slow blues in G at 55 BPM. Great for practicing soulful bends, slide licks, and phrasing.",
        recommendedScales: [
            { id: "blues", name: "G Blues", notes: "G – Bb – C – C# – D – F" },
            { id: "minPent", name: "G Minor Pentatonic", notes: "G – Bb – C – D – F" },
            { id: "majPent", name: "G Major Pentatonic", notes: "G – A – B – D – E" }
        ],
        bars: [
            "G", "C", "G", "G",
            "C", "C", "G", "G",
            "D", "C", "G", "D"
        ]
    },
    {
        id: 2,
        title: "Fast Swing Blues Backing Track in G (Ice B.)",
        artist: "MCCD Sessions",
        youtubeId: "sXIQxqS5agw",
        key: "G",
        bpm: 190,
        beatsPerBar: 4,
        startOffset: 2.5,
        style: "Fast Swing Blues",
        tags: "#blues #swing #fast #12bar #chicago",
        defaultScale: "blues",
        notes: "Upbeat Chicago-style fast swing 12-bar blues in G. Try toggling 7th Chords for punchy swing comping, or solo with G Blues and G Mixolydian.",
        recommendedScales: [
            { id: "blues", name: "G Blues", notes: "G – Bb – C – C# – D – F" },
            { id: "minPent", name: "G Minor Pentatonic", notes: "G – Bb – C – D – F" },
            { id: "mixolydian", name: "G Mixolydian", notes: "G – A – B – C – D – E – F" }
        ],
        bars: [
            "G", "G", "G", "G",
            "C", "C", "G", "G",
            "D", "C", "G", "D"
        ]
    },
    {
        id: 3,
        title: "Slow Blues Guitar Backing Track in A",
        artist: "BackingtrackTV",
        youtubeId: "0Yu9sN7E194",
        key: "A",
        bpm: 55,
        beatsPerBar: 4,
        startOffset: 6.0,
        style: "Slow Blues",
        tags: "#blues #slow #12bar",
        defaultScale: "blues",
        notes: "Expressive 12-bar quick-change slow blues in A at 55 BPM. Ideal for 3-string Open G (barre at 2nd fret) or Open A (A-E-A) tuning.",
        recommendedScales: [
            { id: "blues", name: "A Blues", notes: "A – C – D – D# – E – G" },
            { id: "minPent", name: "A Minor Pentatonic", notes: "A – C – D – E – G" },
            { id: "majPent", name: "A Major Pentatonic", notes: "A – B – C# – E – F#" }
        ],
        bars: [
            "A", "D", "A", "A",
            "D", "D", "A", "A",
            "E", "D", "A", "E"
        ]
    },
    {
        id: 4,
        title: "Blues Shuffle Guitar Backing Track in E",
        artist: "BackingtrackTV",
        youtubeId: "1yURXpa0p4M",
        key: "E",
        bpm: 120,
        beatsPerBar: 4,
        startOffset: 10.8,
        style: "Texas Shuffle",
        tags: "#blues #shuffle #texas #fast #12bar",
        defaultScale: "blues",
        notes: "Driving 12-bar blues shuffle in E at 120 BPM (starts after a count-in + 2-bar turnaround intro). Killer groove for Open E (E-B-E) or 4-string Chicago tuning.",
        recommendedScales: [
            { id: "blues", name: "E Blues", notes: "E – G – A – Bb – B – D" },
            { id: "minPent", name: "E Minor Pentatonic", notes: "E – G – A – B – D" },
            { id: "mixolydian", name: "E Mixolydian", notes: "E – F# – G# – A – B – C# – D" }
        ],
        bars: [
            "E7", "E7", "E7", "E7",
            "A7", "A7", "E7", "E7",
            "B7", "A7", "E7", "B7"
        ]
    },
    {
        id: 5,
        title: "Slow Blues Guitar Backing Track in D",
        artist: "BackingtrackTV",
        youtubeId: "8iTpzJmY_00",
        key: "D",
        bpm: 55,
        beatsPerBar: 4,
        startOffset: 4.5,
        style: "Slow Blues",
        tags: "#blues #slow #12bar",
        defaultScale: "blues",
        notes: "Laid-back 12-bar quick-change slow blues in D at 55 BPM. Sounds huge in 3-string Open D (D-A-D) or Open G (G-D-G).",
        recommendedScales: [
            { id: "blues", name: "D Blues", notes: "D – F – G – Ab – A – C" },
            { id: "minPent", name: "D Minor Pentatonic", notes: "D – F – G – A – C" },
            { id: "majPent", name: "D Major Pentatonic", notes: "D – E – F# – A – B" }
        ],
        bars: [
            "D", "G", "D", "D",
            "G", "G", "D", "D",
            "A", "G", "D", "A"
        ]
    },
    {
        id: 6,
        title: "Shuffle Blues Jam in C (120 BPM)",
        artist: "JamTracksChannel",
        youtubeId: "zM5HysoeXu0",
        key: "C",
        bpm: 120,
        beatsPerBar: 4,
        startOffset: 2.0,
        style: "Chicago Shuffle",
        tags: "#blues #shuffle #chicago #12bar",
        defaultScale: "blues",
        notes: "Classic mid-tempo 120 BPM blues shuffle in C. Try Open C (C-G-C) or slide up to the 5th fret in Open G!",
        recommendedScales: [
            { id: "blues", name: "C Blues", notes: "C – Eb – F – F# – G – Bb" },
            { id: "minPent", name: "C Minor Pentatonic", notes: "C – Eb – F – G – Bb" },
            { id: "mixolydian", name: "C Mixolydian", notes: "C – D – E – F – G – A – Bb" }
        ],
        bars: [
            "C", "C", "C", "C",
            "F", "F", "C", "C",
            "G", "F", "C", "G"
        ]
    },
    {
        id: 7,
        title: "Sad Minor Blues Backing Track in Am",
        artist: "BackingtrackTV",
        youtubeId: "2Q1WmwhEiAg",
        key: "Am",
        bpm: 86,
        beatsPerBar: 4,
        startOffset: 9.0,
        style: "Minor Blues",
        tags: "#blues #minor #slow #12bar",
        defaultScale: "minPent",
        notes: "Moody 12-bar minor blues in A Minor featuring the classic Fmaj7 → E7 turnaround. Target the A, C, and E notes on Am and B/G# over E7.",
        recommendedScales: [
            { id: "minPent", name: "A Minor Pentatonic", notes: "A – C – D – E – G" },
            { id: "blues", name: "A Blues", notes: "A – C – D – D# – E – G" },
            { id: "dorian", name: "A Dorian", notes: "A – B – C – D – E – F# – G" }
        ],
        bars: [
            "Am", "Am", "Am", "Am",
            "Dm", "Dm", "Am", "Am",
            "Fmaj7", "E7", "Am", "E7"
        ]
    },
    {
        id: 8,
        title: "Smooth Funky Blues in C Minor (79 BPM)",
        artist: "Now YOU Shred Backing Tracks",
        youtubeId: "lgRlder2bc4",
        key: "Cm",
        bpm: 79,
        beatsPerBar: 4,
        startOffset: 5.85,
        style: "Funky Blues",
        tags: "#blues #funky #minor #dorian",
        defaultScale: "dorian",
        notes: "Groovy B.B. King-inspired funky Dorian minor blues in C Minor at 79 BPM. Mix C Dorian with C Blues for slick rhythmic licks.",
        recommendedScales: [
            { id: "dorian", name: "C Dorian", notes: "C – D – Eb – F – G – A – Bb" },
            { id: "blues", name: "C Blues", notes: "C – Eb – F – F# – G – Bb" },
            { id: "minPent", name: "C Minor Pentatonic", notes: "C – Eb – F – G – Bb" }
        ],
        bars: [
            "Cm7", "Cm7", "Cm7", "Cm7",
            "F7",  "F7",  "Cm7", "Cm7",
            "G7",  "F7",  "Cm7", "Cm7"
        ]
    }
];
