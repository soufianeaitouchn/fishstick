// Runs the bots off the main thread, so the page never freezes while one is searching.
import { getBotMove } from "./index";

self.onmessage = ({ data: { id, algorithm, options } }) => {
  try {
    self.postMessage({ id, result: getBotMove(algorithm, options) });
  } catch (error) {
    self.postMessage({ id, error: error.message });
  }
};
