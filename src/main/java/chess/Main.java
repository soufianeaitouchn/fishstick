package chess;

import chess.gui.ChessFrame;

import javax.swing.SwingUtilities;

/** Entry point: launches the GUI. */
public class Main {
    public static void main(String[] args) {
        SwingUtilities.invokeLater(() -> new ChessFrame().setVisible(true));
    }
}
