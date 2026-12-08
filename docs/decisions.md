# Shared technical decisions

Record every decision that affects more than one person here, with the date.

| Date | Decision | Why |
|---|---|---|
| 2026-12-08 | React + Vite, JavaScript (`.js` / `.jsx`) | Simple setup, runs fully in the browser |
| 2026-12-08 | `chess.js` for rules, `react-chessboard` for the board | Nobody re-implements chess rules |
| 2026-12-08 | Vitest for tests, npm as package manager | Works with Vite out of the box |

## Still to decide

- Default DFS depth
- Bot calculation time limit
- Evaluation features beyond material
- Teacher approval of the Greedy and DFS definitions
- Who prepares the final report and presentation
