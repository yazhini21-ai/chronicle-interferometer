/**
 * Level definitions for G1525: Chronicle Interferometer.
 *
 * Level 1 (Folio I): Guided single-target tutorial with forgiving timing.
 * Level 2 (Folio II): Two split lanes with separate targets, tighter timing,
 *                     and rising water locking out the three lower levers.
 */
(function (root) {
  'use strict';

  var Chronicle = root.Chronicle;

  var LEVELS = [
    {
      id: 1,
      roman: 'I',
      title: 'The First Confluence',
      subtitle: 'Guided Tutorial · One Seal',
      timeLimit: 65.0,
      highTideDuration: 3.0,
      sealDuration: 1.8,
      marginaliaHeading: 'LIBER I · DE CONCORDANTIA',
      emitters: [
        { id: 'L1', x: 248, y: 294, label: 'FONS A', basePhase: 0, side: 'left' },
        { id: 'R1', x: 952, y: 492, label: 'FONS B', basePhase: 0, side: 'right' }
      ],
      splitters: [
        {
          id: 'S1',
          keyHint: '1',
          label: 'UPPER SPLITTER',
          x: 726,
          y: 222,
          initialIndex: 0,
          submergesOnTide: false,
          positions: [
            { roman: 'I', shiftDeg: 0, note: '+0°' },
            { roman: 'II', shiftDeg: 90, note: '+90°' }
          ]
        },
        {
          id: 'S2',
          keyHint: '2',
          label: 'LOWER LEVER',
          x: 842,
          y: 492,
          initialIndex: 0,
          submergesOnTide: true,
          positions: [
            { roman: 'I', shiftDeg: 0, note: '+0°' },
            { roman: 'II', shiftDeg: 90, note: '+90°' }
          ]
        }
      ],
      targets: [
        {
          id: 'T1',
          roman: 'I',
          label: 'SEAL I',
          x: 562,
          y: 294,
          leftBasePhase: 0,
          rightBasePhase: 0,
          leftSplitters: [],
          rightSplitters: ['S2', 'S1']
        }
      ],
      channels: [
        {
          id: 'C1_L',
          targetId: 'T1',
          side: 'left',
          phaseSplitters: [],
          basePhase: 0,
          points: [
            { x: 248, y: 294 },
            { x: 562, y: 294 }
          ]
        },
        {
          id: 'C1_R_BASE',
          targetId: 'T1',
          side: 'right',
          phaseSplitters: [],
          basePhase: 0,
          points: [
            { x: 952, y: 492 },
            { x: 842, y: 492 }
          ]
        },
        {
          id: 'C1_R_MID',
          targetId: 'T1',
          side: 'right',
          phaseSplitters: ['S2'],
          basePhase: 0,
          points: [
            { x: 842, y: 492 },
            { x: 786, y: 492 },
            { x: 786, y: 222 },
            { x: 726, y: 222 }
          ]
        },
        {
          id: 'C1_R_FINAL',
          targetId: 'T1',
          side: 'right',
          phaseSplitters: ['S2', 'S1'],
          basePhase: 0,
          points: [
            { x: 726, y: 222 },
            { x: 644, y: 222 },
            { x: 644, y: 294 },
            { x: 562, y: 294 }
          ]
        }
      ],
      marginaliaLeft: [
        'Fol. I — First Study',
        'Align crest with trough',
        'so opposing waters rest',
        'in golden silence.',
        'Mark well the tide rule:',
        'every ten seconds the',
        'cistern rises to lock',
        'the lower brass lever.',
        'Wait for ebb or shift',
        'the upper gate above.',
        'When Δφ reads 180°,',
        'molten gold seals the',
        'basin forevermore.'
      ],
      marginaliaRight: [
        'Nota Bene · Keys',
        '[1][2] or [Tab] select',
        '[←][→] or [Space] shift',
        'Click notch directly',
        'or tap lever to cycle.',
        'Tide mark: Aqva Alta',
        'Lower lever locks when',
        'water covers its pin.',
        'Watch marginalia ink—',
        'when it fades away,',
        'the chronicle closes',
        'unsealed.'
      ],
      getTutorialHint: function (state) {
        var t = state.targets[0];
        if (t.sealed) {
          return 'Seal I complete! Well struck, Chronicler.';
        }
        if (t.interference.isCanceled) {
          return 'Opposing ripples canceled (180°)! Hold steady while the gold seal hardens.';
        }
        var s1 = state.splitterMap.S1;
        var s2 = state.splitterMap.S2;
        if (s1.index === 0) {
          return 'Step 1: Shift Upper Splitter [1] to notch II (+90°) using click or → / Space.';
        }
        if (s2.index === 0) {
          if (Chronicle.tide.isLeverLocked(s2, state.tide)) {
            return 'Water is high! Lower Lever [2] is locked — wait for the tide to recede.';
          }
          return 'Step 2: Shift Lower Lever [2] to notch II (+90°) to reach 180° cancellation!';
        }
        return 'Match both opposing phases to Δφ = 180° to calm the basin and pour the seal.';
      }
    },
    {
      id: 2,
      roman: 'II',
      title: 'The Twin Aqueducts',
      subtitle: 'Two Split Lanes · Rising Water',
      timeLimit: 48.0,
      highTideDuration: 4.0,
      sealDuration: 2.3,
      marginaliaHeading: 'LIBER II · AQUAEDUCTUS GEMINI',
      emitters: [
        { id: 'L1', x: 248, y: 214, label: 'FONS I-A', basePhase: 0, side: 'left' },
        { id: 'R1', x: 952, y: 214, label: 'FONS I-B', basePhase: 270, side: 'right' },
        { id: 'L2', x: 248, y: 528, label: 'FONS II-A', basePhase: 90, side: 'left' },
        { id: 'R2', x: 952, y: 528, label: 'FONS II-B', basePhase: 0, side: 'right' }
      ],
      splitters: [
        {
          id: 'S1',
          keyHint: '1',
          label: 'LANE I UPPER',
          x: 842,
          y: 214,
          initialIndex: 0,
          submergesOnTide: false,
          positions: [
            { roman: 'I', shiftDeg: 0, note: '+0°' },
            { roman: 'II', shiftDeg: 90, note: '+90°' },
            { roman: 'III', shiftDeg: 180, note: '+180°' }
          ]
        },
        {
          id: 'S2',
          keyHint: '2',
          label: 'LANE I SIPHON',
          x: 722,
          y: 432,
          initialIndex: 0,
          submergesOnTide: true,
          positions: [
            { roman: 'I', shiftDeg: 0, note: '+0°' },
            { roman: 'II', shiftDeg: 90, note: '+90°' }
          ]
        },
        {
          id: 'S3',
          keyHint: '3',
          label: 'LANE II EAST',
          x: 856,
          y: 528,
          initialIndex: 1,
          submergesOnTide: true,
          positions: [
            { roman: 'I', shiftDeg: 0, note: '+0°' },
            { roman: 'II', shiftDeg: 90, note: '+90°' },
            { roman: 'III', shiftDeg: 180, note: '+180°' }
          ]
        },
        {
          id: 'S4',
          keyHint: '4',
          label: 'LANE II WEST',
          x: 716,
          y: 528,
          initialIndex: 0,
          submergesOnTide: true,
          positions: [
            { roman: 'I', shiftDeg: 0, note: '+0°' },
            { roman: 'II', shiftDeg: 90, note: '+90°' }
          ]
        }
      ],
      targets: [
        {
          id: 'T1',
          roman: 'I',
          label: 'SEAL I',
          x: 562,
          y: 214,
          leftBasePhase: 0,
          rightBasePhase: 270,
          leftSplitters: [],
          rightSplitters: ['S1', 'S2']
        },
        {
          id: 'T2',
          roman: 'II',
          label: 'SEAL II',
          x: 562,
          y: 528,
          leftBasePhase: 90,
          rightBasePhase: 0,
          leftSplitters: [],
          rightSplitters: ['S3', 'S4']
        }
      ],
      channels: [
        // Lane I — Upper Scribe's Duct (with siphon dipping into tidal zone)
        {
          id: 'C1_L',
          targetId: 'T1',
          side: 'left',
          phaseSplitters: [],
          basePhase: 0,
          points: [
            { x: 248, y: 214 },
            { x: 562, y: 214 }
          ]
        },
        {
          id: 'C1_R_BASE',
          targetId: 'T1',
          side: 'right',
          phaseSplitters: [],
          basePhase: 270,
          points: [
            { x: 952, y: 214 },
            { x: 842, y: 214 }
          ]
        },
        {
          id: 'C1_R_MID',
          targetId: 'T1',
          side: 'right',
          phaseSplitters: ['S1'],
          basePhase: 270,
          points: [
            { x: 842, y: 214 },
            { x: 778, y: 214 },
            { x: 778, y: 432 },
            { x: 722, y: 432 }
          ]
        },
        {
          id: 'C1_R_FINAL',
          targetId: 'T1',
          side: 'right',
          phaseSplitters: ['S1', 'S2'],
          basePhase: 270,
          points: [
            { x: 722, y: 432 },
            { x: 656, y: 432 },
            { x: 656, y: 214 },
            { x: 562, y: 214 }
          ]
        },
        // Lane II — Lower Cistern Duct (fully submerged during high tide)
        {
          id: 'C2_L',
          targetId: 'T2',
          side: 'left',
          phaseSplitters: [],
          basePhase: 90,
          points: [
            { x: 248, y: 528 },
            { x: 562, y: 528 }
          ]
        },
        {
          id: 'C2_R_BASE',
          targetId: 'T2',
          side: 'right',
          phaseSplitters: [],
          basePhase: 0,
          points: [
            { x: 952, y: 528 },
            { x: 856, y: 528 }
          ]
        },
        {
          id: 'C2_R_MID',
          targetId: 'T2',
          side: 'right',
          phaseSplitters: ['S3'],
          basePhase: 0,
          points: [
            { x: 856, y: 528 },
            { x: 716, y: 528 }
          ]
        },
        {
          id: 'C2_R_FINAL',
          targetId: 'T2',
          side: 'right',
          phaseSplitters: ['S3', 'S4'],
          basePhase: 0,
          points: [
            { x: 716, y: 528 },
            { x: 562, y: 528 }
          ]
        }
      ],
      marginaliaLeft: [
        'Fol. II — Twin Lanes',
        'Two ducts converge,',
        'two seals demand',
        'opposing calm.',
        'Siphon II and levers',
        'III & IV lie below',
        'the Aqva Alta mark.',
        'Set lower gates at',
        'low tide; tune the',
        'upper gate while',
        'the cistern swells.',
        'Aligned levers hold',
        'fast beneath the sea.'
      ],
      marginaliaRight: [
        'Scholia · Timings',
        'Ink fades swifter on',
        'this second leaf.',
        'High tide endures for',
        'four full breaths',
        'every tenth second.',
        'Once poured, a gold',
        'seal never yields.',
        'Cancel Lane I → 180°',
        'Cancel Lane II → 180°',
        'Before the last line',
        'vanishes into vellum.'
      ],
      getTutorialHint: function (state) {
        var sealedCount = 0;
        for (var i = 0; i < state.targets.length; i++) {
          if (state.targets[i].sealed) sealedCount++;
        }
        if (sealedCount === 2) {
          return 'Both aqueducts stilled! Twin seals poured.';
        }
        if (state.tide.isHigh) {
          return 'High tide! Lower levers [2][3][4] locked — adjust Upper Splitter [1] while water recedes.';
        }
        if (sealedCount === 1) {
          return 'One seal secured! Align the remaining lane to Δφ = 180° before ink fades.';
        }
        return 'Balance both lanes to Δφ = 180°. Prioritize lower levers [2][3][4] between 10s tides.';
      }
    }
  ];

  function getLevel(index) {
    var clamped = Math.max(0, Math.min(LEVELS.length - 1, index));
    return LEVELS[clamped];
  }

  Chronicle.levels = {
    LIST: LEVELS,
    COUNT: LEVELS.length,
    getLevel: getLevel
  };
})(typeof window !== 'undefined' ? window : globalThis);
