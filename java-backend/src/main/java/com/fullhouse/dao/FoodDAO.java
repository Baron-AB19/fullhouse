package com.fullhouse.dao;

import com.fullhouse.db.DatabaseConnection;
import com.fullhouse.model.CinemaEntities.FoodOrder;

import java.math.BigDecimal;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;

/**
 * JDBC FoodDAO managing anonymous pickup token queues per theatre.
 */
public class FoodDAO {

    public List<FoodOrder> findOrdersByTheatre(String theatreId) throws SQLException {
        String sql = "SELECT * FROM food_orders WHERE theatre_id = ? ORDER BY created_at DESC LIMIT 30";
        List<FoodOrder> list = new ArrayList<>();
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, theatreId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(new FoodOrder(
                            rs.getString("order_id"),
                            rs.getString("pickup_token"),
                            rs.getString("theatre_id"),
                            rs.getString("audi_label"),
                            rs.getString("seat_label"),
                            rs.getString("status"),
                            rs.getBigDecimal("total_amount")
                    ));
                }
            }
        }
        return list;
    }

    public FoodOrder createAnonymousOrder(String theatreId, String audi, String seats, String mode, BigDecimal total)
            throws SQLException {
        String orderId = "fo-" + System.currentTimeMillis();
        String token = "#FH-FOOD-" + (1000 + (int) (Math.random() * 9000));
        String sql = """
                INSERT INTO food_orders (order_id, pickup_token, theatre_id, audi_label, seat_label, pickup_mode, pickup_time, total_amount, status)
                VALUES (?, ?, ?, ?, ?, ?, 'Next Interval', ?, 'preparing')
                """;
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, orderId);
            ps.setString(2, token);
            ps.setString(3, theatreId);
            ps.setString(4, audi);
            ps.setString(5, seats);
            ps.setString(6, mode);
            ps.setBigDecimal(7, total);
            ps.executeUpdate();
            return new FoodOrder(orderId, token, theatreId, audi, seats, "preparing", total);
        }
    }

    public void advanceOrderStatus(String orderId, String nextStatus) throws SQLException {
        String sql = "UPDATE food_orders SET status = ? WHERE order_id = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, nextStatus);
            ps.setString(2, orderId);
            ps.executeUpdate();
        }
    }
}
