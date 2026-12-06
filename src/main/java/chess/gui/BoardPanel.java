package chess.gui;

import javax.swing.JPanel;
import java.awt.Color;
import java.awt.Dimension;
import java.awt.Graphics;

/** Draws the board and pieces, handles clicks. Owner: Member 3. */
public class BoardPanel extends JPanel {

    private static final int SQUARE_SIZE = 80;
    private static final Color LIGHT = new Color(240, 217, 181);
    private static final Color DARK = new Color(181, 136, 99);

    public BoardPanel() {
        setPreferredSize(new Dimension(SQUARE_SIZE * 8, SQUARE_SIZE * 8));
    }

    @Override
    protected void paintComponent(Graphics g) {
        super.paintComponent(g);
        for (int rank = 0; rank < 8; rank++) {
            for (int file = 0; file < 8; file++) {
                g.setColor((rank + file) % 2 == 0 ? LIGHT : DARK);
                g.fillRect(file * SQUARE_SIZE, rank * SQUARE_SIZE, SQUARE_SIZE, SQUARE_SIZE);
            }
        }
    }
}
