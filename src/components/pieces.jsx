// The standard piece shapes, recoloured to boxwood and dark pine.
import { defaultPieces } from "react-chessboard";

const FILL = { w: "#fdf8ec", b: "#22342b" };

export const PIECES = Object.fromEntries(
  Object.entries(defaultPieces).map(([type, draw]) => [type, (props) => draw({ ...props, fill: FILL[type[0]] })])
);

export function Piece({ type }) {
  const Shape = PIECES[type];
  return <Shape />;
}
