window.registerCBGTab('bad-moon-rising', {
    title: 'Bad Moon Rising',
    artist: 'Creedence Clearwater Revival',
    key: 'D',
    bpm: 179,
    difficulty: 'Absolute Beginner',
    capo: 'No capo',
    defaultTuning3: 'GDG',
    defaultTuning4: 'GDGB',
    strumming: [
        { label: 'Main Groove', pattern: '↓   ↓ ↑   ↑ ↓ ↑' },
        { label: 'Driving Rock (Easy)', pattern: '↓   ↓ ↑ ↓ ↑' }
    ],
    // Easy 1-finger barre rhythm in 3-string Open G (G-D-G):
    // 7th fret = D, 2nd fret = A, Open (0) = G
    cbgTab: [
        '    D           A     G     D           D',
        'G|--7-7--7-7--|-2-2---0-0-|-7-7--7-7--|-7-7--7-7--|',
        'D|--7-7--7-7--|-2-2---0-0-|-7-7--7-7--|-7-7--7-7--|',
        'G|--7-7--7-7--|-2-2---0-0-|-7-7--7-7--|-7-7--7-7--|'
    ],
    sections: [
        {
            name: 'Intro',
            lines: [
                '| [D]        | [A]    [G] | [D]        | [D]        |'
            ]
        },
        {
            name: 'Verse 1',
            lines: [
                '[D]I see the...      [A]  [G]       [D]',
                '[D]I see trouble...  [A]  [G]       [D]',
                '[D]I see earth...    [A]  [G]       [D]',
                '[D]I see bad...      [A]  [G]       [D]'
            ]
        },
        {
            name: 'Chorus',
            lines: [
                '[G]Don\'t go around...',
                '[D]Well, it\'s bound...',
                '[A]There\'s a [G]bad moon...  [D]'
            ]
        },
        {
            name: 'Verse 2',
            lines: [
                '[D]I hear hurri...   [A]  [G]       [D]',
                '[D]I know the...     [A]  [G]       [D]',
                '[D]I fear rivers...  [A]  [G]       [D]',
                '[D]I hear the...     [A]  [G]       [D]'
            ]
        },
        {
            name: 'Chorus',
            lines: [
                '[G]Don\'t go around...',
                '[D]Well, it\'s bound...',
                '[A]There\'s a [G]bad moon...  [D]'
            ]
        },
        {
            name: 'Solo',
            lines: [
                '| [D]        | [A]    [G] | [D]        | [D]        |  (x2)',
                '| [G]        | [G]        | [D]        | [D]        |',
                '| [A]        | [G]        | [D]        | [D]        |'
            ]
        },
        {
            name: 'Verse 3',
            lines: [
                '[D]Hope you got...   [A]  [G]       [D]',
                '[D]Hope you are...   [A]  [G]       [D]',
                '[D]Looks like...     [A]  [G]       [D]',
                '[D]One eye is...     [A]  [G]       [D]'
            ]
        },
        {
            name: 'Chorus (x2 & Outro)',
            lines: [
                '[G]Don\'t go around...',
                '[D]Well, it\'s bound...',
                '[A]There\'s a [G]bad moon...  [D]  (Repeat & end on [D])'
            ]
        }
    ]
});
