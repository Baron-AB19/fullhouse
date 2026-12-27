package com.fullhouse.dao;

import com.fullhouse.db.DatabaseConnection;
import com.fullhouse.model.CinemaEntities.Review;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

/**
 * JDBC ReviewDAO supporting movie/theatre ratings, anonymous posting, and +25 loyalty pts.
 */
public class ReviewDAO {

    public List<Review> findByTarget(String targetType, String targetId) throws SQLException {
        String sql = """
                SELECT * FROM reviews
                WHERE target_type = ? AND target_id = ?
                ORDER BY created_at DESC
                """;
        List<Review> list = new ArrayList<>();
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, targetType);
            ps.setString(2, targetId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapRow(rs));
                }
            }
        }
        return list;
    }

    public void addReviewWithBonus(Review review) throws SQLException {
        Connection conn = null;
        try {
            conn = DatabaseConnection.getConnection();
            conn.setAutoCommit(false);

            String insertSql = """
                    INSERT INTO reviews
                      (user_id, target_type, target_id, city_name, author_display, is_anonymous, rating, title, comment_body)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """;
            try (PreparedStatement ps = conn.prepareStatement(insertSql)) {
                if (review.getUserId() != null) ps.setInt(1, review.getUserId());
                else ps.setNull(1, Types.INTEGER);
                ps.setString(2, review.getTargetType());
                ps.setString(3, review.getTargetId());
                ps.setString(4, review.getCityName());
                ps.setString(5, review.getAuthorDisplay());
                ps.setBoolean(6, review.isAnonymous());
                ps.setInt(7, review.getRating());
                ps.setString(8, review.getTitle());
                ps.setString(9, review.getComment());
                ps.executeUpdate();
            }

            if (review.getUserId() != null) {
                try (PreparedStatement pts = conn.prepareStatement(
                        "UPDATE users SET loyalty_points = loyalty_points + 25 WHERE user_id = ?")) {
                    pts.setInt(1, review.getUserId());
                    pts.executeUpdate();
                }
            }
            conn.commit();
        } catch (SQLException e) {
            if (conn != null) try { conn.rollback(); } catch (SQLException ignored) {}
            throw e;
        } finally {
            if (conn != null) try { conn.setAutoCommit(true); conn.close(); } catch (SQLException ignored) {}
        }
    }

    public void incrementHelpful(int reviewId) throws SQLException {
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(
                     "UPDATE reviews SET helpful_count = helpful_count + 1 WHERE review_id = ?")) {
            ps.setInt(1, reviewId);
            ps.executeUpdate();
        }
    }

    private Review mapRow(ResultSet rs) throws SQLException {
        int rawUid = rs.getInt("user_id");
        Integer uid = rs.wasNull() ? null : rawUid;
        return new Review(
                rs.getInt("review_id"),
                uid,
                rs.getString("target_type"),
                rs.getString("target_id"),
                rs.getString("city_name"),
                rs.getString("author_display"),
                rs.getBoolean("is_anonymous"),
                rs.getInt("rating"),
                rs.getString("title"),
                rs.getString("comment_body"),
                rs.getInt("helpful_count")
        );
    }
}
