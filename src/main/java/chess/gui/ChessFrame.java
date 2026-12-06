package chess.gui;

import javax.swing.JFrame;
import javax.swing.WindowConstants;

/** Main window. Owner: Member 3. */
public class ChessFrame extends JFrame {

    public ChessFrame() {
        super("Chess Solver");
        setDefaultCloseOperation(WindowConstants.EXIT_ON_CLOSE);
        add(new BoardPanel());
        pack();
        setResizable(false);
        setLocationRelativeTo(null);
    }
}
