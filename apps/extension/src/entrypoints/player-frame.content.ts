import { handOffPlayer } from '../player-frame';

export default defineContentScript({
  matches: ['https://stream.googleapiscdn.com/player/*'],
  allFrames: true,
  runAt: 'document_end',
  // The values live in the player page's own globals, which only the main world can read.
  world: 'MAIN',
  main() {
    if (handOffPlayer(window) === 'incomplete')
      window.addEventListener('load', () => handOffPlayer(window), {
        once: true,
      });
  },
});
