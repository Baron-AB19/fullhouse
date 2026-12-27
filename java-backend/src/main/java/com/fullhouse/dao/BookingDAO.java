package com.fullhouse.dao;

import com.fullhouse.db.DatabaseConnection;
import com.fullhouse.exception.FullHouseException;
import com.fullhouse.exception.FullHouseException.SeatAlreadyBookedException;
import com.fullhouse.model.CinemaEntities.Booking;

import java.math.BigDecimal;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;

/**
 * JDBC BookingDAO demonstrating full ACID Transactions:
 * Atomically inserts booking + seats + reserves a parking bay (trigger credits loyalty points).
 */
public class BookingDAO {

    public Booking createTransactionalBooking(
            int userId,
            int showtimeId,
            String theatreId,
            String movieId,
            List<String> seats,
            String seatTier,
            BigDecimal seatUnitPrice,
            BigDecimal foodTotal,
            String parkingType,
            BigDecimal parkingTotal
    ) throws SQLException, FullHouseException {
        String bookingId = "FH-" + (10000 + (int) (Math.random() * 89999));
        BigDecimal seatSubtotal = seatUnitPrice.multiply(BigDecimal.valueOf(seats.size()));
        BigDecimal convenienceFee = seatSubtotal.multiply(new BigDecimal("0.08"));
        BigDecimal totalPaid = seatSubtotal.add(foodTotal).add(parkingTotal).add(convenienceFee);
        int pointsEarned = Math.max(10, totalPaid.intValue() / 10);

        Connection conn = null;
        try {
            conn = DatabaseConnection.getConnection();
            conn.setAutoCommit(false); // Begin ACID transaction

            // 1. Check no selected seat is already booked
            String checkSeatSql = "SELECT seat_code FROM booking_seats WHERE showtime_id = ? AND seat_code = ?";
            try (PreparedStatement checkPs = conn.prepareStatement(checkSeatSql)) {
                for (String seat : seats) {
                    checkPs.setInt(1, showtimeId);
                    checkPs.setString(2, seat);
                    try (ResultSet rs = checkPs.executeQuery()) {
                        if (rs.next()) {
                            throw new SeatAlreadyBookedException(seat);
                        }
                    }
                }
            }

            // 2. Auto-reserve a real free parking bay if requested
            String reservedBayCode = null;
            if (!"none".equalsIgnoreCase(parkingType)) {
                String findBaySql = """
                        SELECT bay_code FROM parking_bays
                        WHERE theatre_id = ? AND vehicle_level = ? AND status = 'free'
                        ORDER BY bay_code ASC LIMIT 1 FOR UPDATE
                        """;
                try (PreparedStatement bayPs = conn.prepareStatement(findBaySql)) {
                    bayPs.setString(1, theatreId);
                    bayPs.setString(2, parkingType);
                    try (ResultSet rs = bayPs.executeQuery()) {
                        if (rs.next()) {
                            reservedBayCode = rs.getString("bay_code");
                        }
                    }
                }
                if (reservedBayCode != null) {
                    String lockBaySql = "UPDATE parking_bays SET status = 'qr' WHERE theatre_id = ? AND bay_code = ?";
                    try (PreparedStatement lockPs = conn.prepareStatement(lockBaySql)) {
                        lockPs.setString(1, theatreId);
                        lockPs.setString(2, reservedBayCode);
                        lockPs.executeUpdate();
                    }
                }
            }

            // 3. Insert Booking (AFTER INSERT trigger auto-credits user's loyalty_points!)
            String insertBookingSql = """
                    INSERT INTO bookings
                      (booking_id, user_id, showtime_id, theatre_id, movie_id, seat_subtotal, food_total,
                       parking_type, parking_bay_code, parking_total, convenience_fee, total_paid, points_earned, status)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'upcoming')
                    """;
            try (PreparedStatement ps = conn.prepareStatement(insertBookingSql)) {
                ps.setString(1, bookingId);
                ps.setInt(2, userId);
                ps.setInt(3, showtimeId);
                ps.setString(4, theatreId);
                ps.setString(5, movieId);
                ps.setBigDecimal(6, seatSubtotal);
                ps.setBigDecimal(7, foodTotal);
                ps.setString(8, parkingType);
                ps.setString(9, reservedBayCode);
                ps.setBigDecimal(10, parkingTotal);
                ps.setBigDecimal(11, convenienceFee);
                ps.setBigDecimal(12, totalPaid);
                ps.setInt(13, pointsEarned);
                ps.executeUpdate();
            }

            // 4. Insert normalized booking_seats rows
            String insertSeatSql = """
                    INSERT INTO booking_seats (booking_id, showtime_id, seat_code, seat_tier, price)
                    VALUES (?, ?, ?, ?, ?)
                    """;
            try (PreparedStatement seatPs = conn.prepareStatement(insertSeatSql)) {
                for (String seat : seats) {
                    seatPs.setString(1, bookingId);
                    seatPs.setInt(2, showtimeId);
                    seatPs.setString(3, seat);
                    seatPs.setString(4, seatTier);
                    seatPs.setBigDecimal(5, seatUnitPrice);
                    seatPs.addBatch();
                }
                seatPs.executeBatch();
            }

            conn.commit();
            return new Booking(bookingId, userId, showtimeId, theatreId, movieId, seats,
                    seatSubtotal, foodTotal, parkingType, reservedBayCode, parkingTotal,
                    convenienceFee, totalPaid, pointsEarned, "upcoming");
        } catch (SQLException | FullHouseException ex) {
            if (conn != null) {
                try { conn.rollback(); } catch (SQLException ignored) {}
            }
            throw ex;
        } finally {
            if (conn != null) {
                try {
                    conn.setAutoCommit(true);
                    conn.close();
                } catch (SQLException ignored) {}
            }
        }
    }

    /** Returns only the authenticated user's own booking history (empty list for new users). */
    public List<Booking> findHistoryByUser(int userId) throws SQLException {
        String sql = "SELECT * FROM bookings WHERE user_id = ? ORDER BY created_at DESC";
        List<Booking> list = new ArrayList<>();
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    String bookingId = rs.getString("booking_id");
                    list.add(new Booking(
                            bookingId,
                            rs.getInt("user_id"),
                            rs.getInt("showtime_id"),
                            rs.getString("theatre_id"),
                            rs.getString("movie_id"),
                            loadSeats(conn, bookingId),
                            rs.getBigDecimal("seat_subtotal"),
                            rs.getBigDecimal("food_total"),
                            rs.getString("parking_type"),
                            rs.getString("parking_bay_code"),
                            rs.getBigDecimal("parking_total"),
                            rs.getBigDecimal("convenience_fee"),
                            rs.getBigDecimal("total_paid"),
                            rs.getInt("points_earned"),
                            rs.getString("status")
                    ));
                }
            }
        }
        return list;
    }

    private List<String> loadSeats(Connection conn, String bookingId) throws SQLException {
        List<String> seats = new ArrayList<>();
        try (PreparedStatement ps = conn.prepareStatement(
                "SELECT seat_code FROM booking_seats WHERE booking_id = ? ORDER BY seat_code")) {
            ps.setString(1, bookingId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) seats.add(rs.getString("seat_code"));
            }
        }
        return seats;
    }
}
