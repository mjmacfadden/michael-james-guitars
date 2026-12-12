window.registerCBGTab('mad-world', {
    title: 'Mad World',
    artist: 'Gary Jules',
    key: 'Gm',
    bpm: 89,
    difficulty: 'Intermediate',
    capo: 'No capo',
    defaultTuning3: 'GDG',
    defaultTuning4: 'GDGB',
    strumming: [
        { label: 'Slow 4/4 Ballad', pattern: '↓   ↓   ↓ ↑ ↓' }
    ],
    // Full 3-String Open G (G-D-G) Tablature from UkeofCarl's video (starting at 4:06)
    cbgTab: [
        'Intro / Motif (m.21–24, repeat x2):',
        '     Gm                 C                   Gm                 C',
        'G||:-3-7-2-3-0-2------|---0---0---0---0---|-3-7-2-3-0-2-3-5--|-5---5---5---5----:||',
        'D||:-0-------0---3-2~-|-2-2---2---2---2---|-0-------0--------|-5---5---5---5----:||',
        'G||:-0-------0--------|---5---5---5---5---|-0-------0--------|-5---5---5---5----:||',
        '',
        'Verse (m.25–32, repeat x2):',
        '     Gm              Bb               F                C',
        'G||:-0-0-0-3-3-0-0-|-7-7--7~7-3.----|-5-5--5~5-2.----|-5-5--5~5-------:||',
        'D||:-0-------------|-3--------------|-3--------------|-5--------8-7-5-:||',
        'G||:-0-------------|-3--------------|-2--------------|-5--------------:||',
        '',
        'Chorus (m.33–36, repeat x2):',
        '     Gm              C                Gm              C',
        'G||:-0-0-0-3-3-7-7-|-9-5-5-9-9-5-5--|-0-0-0-3-3-7-7-|-9-5-5-9-9-5-5--:||',
        'D||:-0-------------|-5--------------|-0-------------|-5--------------:||',
        'G||:-0-------------|-5--------------|-0-------------|-5--------------:||',
        '',
        'Outro (m.37–40):',
        'G|---r--0--R--3.---0~--|-0---0-----|-0---0---3.--0~--|-0-----(R)---||',
        'D|------------0.---5~--|-5---5-----|-5---5---0.--5~--|-5-----------||',
        'G|------------0.---5~--|-5---5-----|-5---5---0.--5~--|-5-----------||'
    ],
    sections: [
        {
            name: 'Intro / Motif',
            lines: [
                '| [Gm]       | [C]        | [Gm]       | [C]        |  (x2)'
            ]
        },
        {
            name: 'Verse 1',
            lines: [
                '[Gm]All around me...   [Bb]  [F]  [C]',
                '[Gm]Bright and early...[Bb]  [F]  [C]',
                '[Gm]And their tears... [Bb]  [F]  [C]',
                '[Gm]Hide my head...    [Bb]  [F]  [C]'
            ]
        },
        {
            name: 'Chorus',
            lines: [
                '[Gm]And I find it...   [C]',
                '[Gm]I find it...       [C]',
                '[Gm]The dreams in...   [C]',
                '[Gm]I find it...       [C]',
                '[Gm]When people...     [C]  [Gm]  [C]'
            ]
        },
        {
            name: 'Verse 2',
            lines: [
                '[Gm]Children waiting... [Bb]  [F]  [C]',
                '[Gm]Made to feel...     [Bb]  [F]  [C]',
                '[Gm]Went to school...   [Bb]  [F]  [C]',
                '[Gm]Hello teacher...    [Bb]  [F]  [C]'
            ]
        },
        {
            name: 'Chorus & Outro',
            lines: [
                '| [Gm]       | [C]        | [Gm]       | [C]        |  (Repeat & end on [C])'
            ]
        }
    ]
});
