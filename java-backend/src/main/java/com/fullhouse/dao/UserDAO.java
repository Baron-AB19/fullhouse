package com.fullhouse.dao;

import com.fullhouse.db.DatabaseConnection;
import com.fullhouse.exception.FullHouseException;
import com.fullhouse.exception.FullHouseException.DuplicateAccountException;
import com.fullhouse.exception.FullHouseException.InvalidCredentialsException;
import com.fullhouse.exception.FullHouseException.NotRegisteredException;
import com.fullhouse.model.RoleUsers;
import com.fullhouse.model.User;

import java.sql.*;
import java.util.Optional;

/**
 * JDBC DAO for audience registration, login validation, and isolated staff authentication.
 * Uses PreparedStatement everywhere to eliminate SQL injection.
 */
public class UserDAO {

    /**
     * Registers a new moviegoer strictly starting at 0 loyalty points.
     * Throws DuplicateAccountException if email is already registered.
     */
    public User registerMoviegoer(String fullName, String email, String plainPassword)
            throws SQLException, FullHouseException {
        String normalizedEmail = email.trim().toLowerCase();
        if (findByEmail(normalizedEmail).isPresent()) {
            throw new DuplicateAccountException(normalizedEmail);
        }

        String sql = """
                INSERT INTO users (full_name, email, password_hash, role, loyalty_points)
                VALUES (?, ?, ?, 'MOVIEGOER', 0)
                """;
        String hash = DatabaseConnection.sha256(plainPassword);

        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, fullName.trim());
            ps.setString(2, normalizedEmail);
            ps.setString(3, hash);
            ps.executeUpdate();

            try (ResultSet keys = ps.getGeneratedKeys()) {
                int id = keys.next() ? keys.getInt(1) : 0;
                return new RoleUsers.Moviegoer(id, fullName.trim(), normalizedEmail, hash);
            }
        }
    }

    /**
     * Authenticates an existing user. Throws NotRegisteredException when unregistered,
     * and InvalidCredentialsException when password does not match.
     */
    public User authenticate(String email, String plainPassword)
            throws SQLException, FullHouseException {
        String normalizedEmail = email.trim().toLowerCase();
        Optional<User> found = findByEmail(normalizedEmail);
        if (found.isEmpty()) {
            throw new NotRegisteredException(normalizedEmail);
        }

        User user = found.get();
        String expected = DatabaseConnection.sha256(plainPassword);
        if (!expected.equalsIgnoreCase(user.getPasswordHash())) {
            throw new InvalidCredentialsException();
        }
        return user;
    }

    public Optional<User> findByEmail(String email) throws SQLException {
        String sql = """
                SELECT user_id, full_name, email, password_hash, role,
                       assigned_theatre_id, staff_badge_code, loyalty_points
                FROM users
                WHERE LOWER(email) = LOWER(?)
                """;
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, email.trim());
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) return Optional.empty();
                return Optional.of(mapRow(rs));
            }
        }
    }

    private User mapRow(ResultSet rs) throws SQLException {
        User.Role role = User.Role.valueOf(rs.getString("role"));
        return RoleUsers.createByRole(
                rs.getInt("user_id"),
                rs.getString("full_name"),
                rs.getString("email"),
                rs.getString("password_hash"),
                role,
                rs.getString("assigned_theatre_id"),
                rs.getString("staff_badge_code"),
                rs.getInt("loyalty_points")
        );
    }
}
