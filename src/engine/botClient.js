// The UI's way to ask for a bot move: same arguments as getBotMove, but it runs in a
// Web Worker and can be cancelled (undo, new game, leaving the board).
let worker = null;
let nextId = 0;

/**
 * @param {"greedy" | "minimax" | "mcts"} algorithm
 * @param {object} options  see getBotMove
 * @param {{ onResult: (result: object) => void, onError: (error: Error) => void }} handlers
 * @returns {() => void}  cancels the search; no handler is called afterwards
 */
export function requestBotMove(algorithm, options, { onResult, onError }) {
  worker ??= new Worker(new URL("./botWorker.js", import.meta.url), { type: "module" });
  const current = worker;
  const id = (nextId += 1);
  let settled = false;

  const finish = (callback) => {
    settled = true;
    current.removeEventListener("message", handleMessage);
    current.removeEventListener("error", handleError);
    callback?.();
  };
  const stopWorker = () => {
    current.terminate();
    if (worker === current) worker = null;
  };
  function handleMessage({ data }) {
    if (data.id !== id) return;
    finish(() => (data.error ? onError(new Error(data.error)) : onResult(data.result)));
  }
  function handleError(event) {
    finish(() => {
      stopWorker();
      onError(new Error(event.message || "The bot could not start."));
    });
  }

  current.addEventListener("message", handleMessage);
  current.addEventListener("error", handleError);
  current.postMessage({ id, algorithm, options });

  return () => {
    if (settled) return;
    finish();
    stopWorker(); // a running search can't be interrupted any other way
  };
}
