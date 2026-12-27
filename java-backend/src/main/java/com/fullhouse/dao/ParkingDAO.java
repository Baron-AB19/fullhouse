package com.fullhouse.dao;

import com.fullhouse.db.DatabaseConnection;
import com.fullhouse.model.CinemaEntities.ParkingBay;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

/**
 * JDBC ParkingDAO managing unique per-theatre parking structures, QR gates, and overflow bays.
 */
public class ParkingDAO {

    public List<ParkingBay> findBaysByTheatre(String theatreId) throws SQLException {
        String sql = "SELECT * FROM parking_bays WHERE theatre_id = ? ORDER BY vehicle_level, deck_name, bay_code";
        List<ParkingBay> bays = new ArrayList<>();
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, theatreId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    bays.add(new ParkingBay(
                            rs.getString("theatre_id"),
                            rs.getString("bay_code"),
                            rs.getString("vehicle_level"),
                            rs.getString("deck_name"),
                            rs.getBoolean("is_ev"),
                            rs.getBoolean("is_overflow"),
                            rs.getString("status")
                    ));
                }
            }
        }
        return bays;
    }

    public void expandOverflowBays(String theatreId, String vehicleLevel, int count) throws SQLException {
        String prefix = "4w".equalsIgnoreCase(vehicleLevel) ? "OVF-P-" : "OVF-T-";
        String deck = "4w".equalsIgnoreCase(vehicleLevel) ? "Overflow 4W" : "Overflow 2W";
        String sql = """
                INSERT IGNORE INTO parking_bays (theatre_id, bay_code, vehicle_level, deck_name, is_ev, is_overflow, status)
                VALUES (?, ?, ?, ?, FALSE, TRUE, 'free')
                """;
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            for (int i = 1; i <= count; i++) {
                ps.setString(1, theatreId);
                ps.setString(2, prefix + String.format("%03d", (int) (Math.random() * 900) + i));
                ps.setString(3, vehicleLevel.toLowerCase());
                ps.setString(4, deck);
                ps.addBatch();
            }
            ps.executeBatch();
        }
    }

    public void logMaskedGateEvent(String theatreId, String maskedToken, String vehicleType, String detail, String direction)
            throws SQLException {
        String sql = """
                INSERT INTO parking_gate_logs (theatre_id, masked_token, vehicle_type, detail, direction)
                VALUES (?, ?, ?, ?, ?)
                """;
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, theatreId);
            ps.setString(2, maskedToken);
            ps.setString(3, vehicleType);
            ps.setString(4, detail);
            ps.setString(5, direction);
            ps.executeUpdate();
        }
    }
}
