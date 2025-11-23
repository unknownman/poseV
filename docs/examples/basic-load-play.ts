/**
 * Example: Basic Load and Play
 *
 * This example demonstrates:
 * - Creating a PoseV engine
 * - Preloading assets (movements and rigs)
 * - Loading a movement
 * - Playing and controlling playback
 * - Listening to events
 */

import {
  PoseVCore,
  EngineState,
  type MovementJSON,
} from 'posev';

async function example() {
  // 1. Create engine instance
  const pose = new PoseVCore({
    playbackSpeed: 1.0,
    loop: false,
    profiling: true,
  });

  console.log(`Engine state: ${pose.getState()}`);

  // 2. Preload assets concurrently
  console.log('Preloading assets...');
  await pose.assets.preload(
    [
      {
        id: 'std-human',
        src: 'http://localhost:3000/rigs/standard-human.json',
        type: 'rig',
      },
      {
        id: 'squat',
        src: 'http://localhost:3000/moves/squat.json',
        type: 'movement',
      },
      {
        id: 'lunge',
        src: 'http://localhost:3000/moves/lunge.json',
        type: 'movement',
      },
    ],
    (loaded, total) => {
      console.log(`Loading: ${loaded}/${total}`);
    }
  );

  // 3. Subscribe to events
  pose.on('stateChange', ({ fromState, toState }) => {
    console.log(`State: ${fromState} → ${toState}`);
  });

  pose.on('frameUpdate', ({ currentTime, duration, progress }) => {
    console.log(
      `Frame: ${currentTime.toFixed(0)}ms / ${duration.toFixed(0)}ms (${(
        progress * 100
      ).toFixed(1)}%)`
    );
  });

  pose.on('movementStart', ({ movementId, duration }) => {
    console.log(`Started movement: ${movementId} (${duration}ms)`);
  });

  pose.on('movementEnd', ({ movementId }) => {
    console.log(`Finished movement: ${movementId}`);
  });

  pose.on('error', ({ code, message, details }) => {
    console.error(`Error [${code}]: ${message}`, details);
  });

  // 4. Load a movement
  console.log('Loading squat movement...');
  await pose.load('squat');
  console.log(`Engine state: ${pose.getState()}`);

  // 5. Inspect loaded movement
  const movement = pose.assets.getAsset<MovementJSON>('squat');
  console.log(`Movement: ${movement?.id}, Duration: ${movement?.duration}ms`);

  // 6. Play the movement
  console.log('Playing...');
  await pose.play();

  // 7. Simulate user controls
  setTimeout(() => {
    console.log('Pausing...');
    pose.pause();
  }, 2000);

  setTimeout(() => {
    console.log('Resuming...');
    pose.play();
  }, 4000);

  setTimeout(() => {
    console.log('Seeking to 50%...');
    pose.seek(movement!.duration / 2);
  }, 6000);

  // 8. Wait for completion
  await new Promise(resolve => {
    pose.on('movementEnd', resolve);
  });

  // 9. Get final stats
  const stats = pose.assets.getStats();
  console.log('Asset stats:', stats);

  // 10. Cleanup
  console.log('Disposing engine...');
  await pose.dispose();
  console.log(`Final state: ${pose.getState()}`);
}

// Run example
if (import.meta.url === `file://${process.argv[1]}`) {
  example().catch(console.error);
}

export { example };
