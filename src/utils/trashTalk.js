// Bot trash talk: picks a cheeky (but friendly) line based on what just happened.
// Pure functions, so they can be tested without React.

export const LINES = {
  greeting: [
    "Ready to lose? I've been practising.",
    "Good luck. You'll need it.",
    "Let's make this quick, I have other games to win.",
    "I searched thousands of positions this morning. You?",
  ],
  book: [
    "I know this opening by heart.",
    "Straight out of the book. Try to keep up.",
    "Theory, baby.",
    "Grandmasters played this. I'm basically a grandmaster.",
  ],
  blunder: [
    "Thanks for the free piece!",
    "Wait... are you letting me win?",
    "Oops. That's going to hurt.",
    "I didn't even have to search for that one.",
    "Bold move. Wrong, but bold.",
  ],
  capture: [
    "Yoink.",
    "Mine now.",
    "I'll be taking that.",
    "One less piece to worry about.",
    "Did you need that? Too late.",
  ],
  check: [
    "Check! Getting nervous?",
    "Your king looks a bit lonely.",
    "Knock knock. It's check.",
    "Run, king, run!",
  ],
  winning: [
    "This is going great. For me.",
    "Want to resign now and save time?",
    "I can already smell the checkmate.",
    "Don't worry, losing builds character.",
  ],
  losing: [
    "My mouse slipped.",
    "I'm just warming up.",
    "Okay, that was lucky.",
    "I'm letting you win. On purpose. Obviously.",
    "Hmm. My evaluation function must be broken.",
  ],
  quiet: [
    "Your move. Take your time. Actually, don't.",
    "Calculating your defeat...",
    "Interesting. Very interesting.",
    "Is that the best you've got?",
    "I see everything.",
    "Hmm.",
  ],
  botWins: [
    "Checkmate! GG, better luck next time.",
    "And that's checkmate. Rematch?",
    "Checkmate. Don't feel bad, I'm a computer.",
  ],
  botLoses: [
    "Impossible... I demand a rematch!",
    "You got lucky. Rematch. Now.",
    "Fine. You win. This time.",
    "I wasn't even trying. (I was trying.)",
  ],
  draw: [
    "A draw? I'll take it. You were lucky.",
    "Draw. Let's call it a moral victory for me.",
    "Nobody wins. Mostly you didn't win.",
  ],
};

/** Score jump (in pawns, from the bot's side) that counts as the human blundering. */
export const BLUNDER_SWING = 2;
/** Score (in pawns, from the bot's side) that counts as clearly winning or losing. */
export const CLEAR_ADVANTAGE = 3;

/**
 * Decides what the bot should comment on.
 * @param {{
 *   status: { isGameOver: boolean, result: string | null, turn: "w" | "b" },
 *   botColor: "w" | "b",
 *   lastMove: { color: "w" | "b", san: string } | null,
 *   botResult: { score: number, fromBook?: boolean } | null,      // bot's last move
 *   previousBotResult: { score: number } | null,                  // the one before
 * }} context
 * @returns {keyof LINES | null}  null = keep quiet (e.g. while it's the bot's turn)
 */
export function pickEvent({ status, botColor, lastMove, botResult, previousBotResult }) {
  if (status.isGameOver) {
    if (status.result === "checkmate") {
      // In checkmate, the side to move is the side that is mated.
      return status.turn === botColor ? "botLoses" : "botWins";
    }
    return "draw";
  }
  if (!lastMove) {
    return "greeting";
  }
  if (lastMove.color !== botColor || !botResult) {
    return null; // the human just moved: the bot is thinking
  }
  if (botResult.fromBook) {
    return "book";
  }
  if (
    previousBotResult &&
    !previousBotResult.fromBook &&
    botResult.score - previousBotResult.score >= BLUNDER_SWING
  ) {
    return "blunder";
  }
  if (lastMove.san.includes("+")) {
    return "check";
  }
  if (lastMove.san.includes("x")) {
    return "capture";
  }
  if (botResult.score <= -CLEAR_ADVANTAGE) {
    return "losing";
  }
  if (botResult.score >= CLEAR_ADVANTAGE) {
    return "winning";
  }
  return "quiet";
}

/**
 * Picks a random line for an event, avoiding `previousLine` when possible.
 * @param {keyof LINES} event
 * @param {() => number} random  number in [0, 1); injectable for tests
 * @param {string | null} previousLine
 */
export function pickLine(event, random = Math.random, previousLine = null) {
  const options = LINES[event] ?? [];
  if (options.length === 0) return null;
  const pool = options.length > 1 ? options.filter((line) => line !== previousLine) : options;
  return pool[Math.floor(random() * pool.length)];
}
