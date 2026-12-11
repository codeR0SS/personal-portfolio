// Everything you might want to tune or reword lives here.
// Override any of it when mounting: mountPingPong(el, { durationSec: 45, copy: { title: '...' } })
export const defaults = {
  durationSec: 60,

  // Your own best rally, shown on the start and end cards as a target to beat.
  // Set it to a number you have really played. Leave null to hide the line.
  rohitBestRally: null,
  ownerName: 'Rohit',

  // Feel
  smashSpeed: 2.0, // how fast a forward flick (m/s) must be to count as a smash
  wind: 0.3, // maximum breeze drift (m/s^2); 0 turns the breeze off
  touchOffset: 0.32, // keeps the paddle above your finger on touch screens

  storageKey: 'beach-pingpong:best',
  startMuted: true,

  // Called by "Back to the beach" and the close button. If omitted, the game returns to its start card.
  onExit: null,

  // Testing only: the game plays itself.
  debugAutoplay: false,

  copy: {
    kicker: 'A 60-second break',
    title: 'Beach table tennis',
    intro: 'Beat the shack champ before the sun moves. Move your paddle with the mouse or a finger, and flick forward as you hit to smash.',
    keys: 'Keys: arrows or WASD to move, Space to serve or smash, + and − to zoom, Esc to pause.',
    play: 'Play',
    skip: 'Skip the game',
    slow: 'Slower ball',
    opponent: 'Champ',
    you: 'You',
    serveYou: 'Your serve. Tap, click or press Space',
    serveChamp: 'Champ serves',
    pointYou: 'Point to you',
    pointChamp: 'Point to the champ',
    smash: 'Smash',
    lastPoint: 'Last point',
    reasons: { out: 'out', net: 'into the net', miss: 'missed', double: 'double bounce', own: 'own side' },
    pausedTitle: 'Paused',
    resume: 'Resume',
    quit: 'Leave the game',
    endWin: 'You beat the champ',
    endLose: 'The champ takes it',
    endDraw: 'Dead heat',
    longest: 'Longest rally',
    yourBest: 'Your best rally',
    ownerBest: "Rohit's best rally",
    newBest: 'new best',
    again: 'Play again',
    back: 'Back to the beach',
    canvasLabel: 'Table tennis game on a beach. Scores are announced as text.',
  },
};
