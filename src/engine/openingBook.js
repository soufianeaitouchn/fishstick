// Opening book: well-known opening lines, so bots don't play the same opening every game.
// While the game is inside one of these lines, a bot can play a random book move
// instead of searching. Shared by all bots; used only when the caller asks for it
// (getBotMove(..., { useOpeningBook: true })), so tests and comparisons stay repeatable.
import { createGame, toMoveObject } from "./chessGame";

/** Each line is a main line from the starting position, in SAN. */
export const OPENING_LINES = [
  // 1. e4 e5
  "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6", // Italian Game (Giuoco Piano)
  "e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O", // Two Knights Defence
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7", // Ruy Lopez
  "e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6", // Ruy Lopez, Berlin
  "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6", // Scotch Game
  "e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5", // Petrov Defence
  "e4 e5 Nc3 Nf6 Nf3 Nc6 Bb5 Bb4", // Four Knights
  // 1. e4, other replies
  "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6", // Sicilian, Najdorf
  "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6 Nc3 Bg7", // Sicilian, Accelerated Dragon
  "e4 c5 Nf3 e6 d4 cxd4 Nxd4 a6 Bd3 Nf6", // Sicilian, Kan
  "e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6", // Sicilian, Closed
  "e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7", // French Defence
  "e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6", // French, Advance
  "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6", // Caro-Kann
  "e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5", // Caro-Kann, Advance
  "e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 Bf5", // Scandinavian Defence
  "e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7 Be2 O-O", // Pirc Defence
  // 1. d4
  "d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O", // Queen's Gambit Declined
  "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5", // Slav Defence
  "d4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5", // Queen's Gambit Accepted
  "d4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6", // London System
  "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O", // King's Indian Defence
  "d4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5", // Nimzo-Indian Defence
  "d4 Nf6 c4 e6 Nf3 b6 g3 Bb7 Bg2 Be7", // Queen's Indian Defence
  "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3", // Grünfeld Defence
  "d4 f5 g3 Nf6 Bg2 g6 Nf3 Bg7 O-O O-O", // Dutch Defence
  // Flank openings
  "c4 e5 Nc3 Nf6 Nf3 Nc6 g3 d5 cxd5 Nxd5", // English Opening
  "c4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 Nf3 Nf6", // English, Symmetrical
  "Nf3 d5 g3 Nf6 Bg2 e6 O-O Be7 d3 O-O", // Réti Opening
  "Nf3 Nf6 c4 g6 Nc3 Bg7 e4 d6 d4 O-O", // Réti into King's Indian
];

/** Position key: piece placement, side to move, castling, en passant (no move counters). */
function positionKey(fen) {
  return fen.split(" ").slice(0, 4).join(" ");
}

/**
 * Builds the book: position key -> list of book moves (SAN), without duplicates.
 * Every line is replayed with chess.js, so an illegal line throws immediately.
 */
function buildBook(lines) {
  const book = new Map();
  for (const line of lines) {
    const game = createGame();
    for (const san of line.split(" ")) {
      const key = positionKey(game.fen());
      const moves = book.get(key) ?? [];
      if (!moves.includes(san)) {
        moves.push(san);
      }
      book.set(key, moves);
      game.move(san); // throws on an illegal move: catches typos in OPENING_LINES
    }
  }
  return book;
}

const BOOK = buildBook(OPENING_LINES);

/** All book moves (SAN) for a position, or [] when the position is not in the book. */
export function getBookMoves(fen) {
  return BOOK.get(positionKey(fen)) ?? [];
}

/**
 * Picks a random book move for the position, or null when it is out of book.
 * @param {string} fen
 * @param {() => number} random  random number in [0, 1); injectable for tests
 * @returns {{ from: string, to: string, promotion?: string, san: string } | null}
 */
export function getBookMove(fen, random = Math.random) {
  const moves = getBookMoves(fen);
  if (moves.length === 0) {
    return null;
  }
  const san = moves[Math.floor(random() * moves.length)];
  const played = createGame(fen).move(san);
  return { ...toMoveObject(played), san };
}
