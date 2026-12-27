package com.fullhouse.dao;

import com.fullhouse.db.DatabaseConnection;
import com.fullhouse.model.CinemaEntities.Movie;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * JDBC DAO for Movies catalog + Theatre Owner remove/restore operations.
 */
public class MovieDAO implements BaseDAO<Movie, String> {

    @Override
    public Optional<Movie> findById(String movieId) throws SQLException {
        String sql = "SELECT * FROM movies WHERE movie_id = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, movieId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? Optional.of(mapRow(rs)) : Optional.empty();
            }
        }
    }

    @Override
    public List<Movie> findAll() throws SQLException {
        return findActiveMovies(false);
    }

    public List<Movie> findActiveMovies(boolean includeRemoved) throws SQLException {
        String sql = includeRemoved
                ? "SELECT * FROM movies ORDER BY rating DESC, title ASC"
                : "SELECT * FROM movies WHERE is_removed = FALSE ORDER BY rating DESC, title ASC";
        List<Movie> list = new ArrayList<>();
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                list.add(mapRow(rs));
            }
        }
        return list;
    }

    public void setRemoved(String movieId, boolean removed) throws SQLException {
        String sql = "UPDATE movies SET is_removed = ? WHERE movie_id = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setBoolean(1, removed);
            ps.setString(2, movieId);
            ps.executeUpdate();
        }
    }

    public void insert(Movie m) throws SQLException {
        String sql = """
                INSERT INTO movies (movie_id, title, industry, genre, duration, format, rating, status, is_removed)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """;
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, m.getMovieId());
            ps.setString(2, m.getTitle());
            ps.setString(3, m.getIndustry());
            ps.setString(4, m.getGenre());
            ps.setString(5, m.getDuration());
            ps.setString(6, m.getFormat());
            ps.setDouble(7, m.getRating());
            ps.setString(8, m.getStatus());
            ps.setBoolean(9, m.isRemoved());
            ps.executeUpdate();
        }
    }

    private Movie mapRow(ResultSet rs) throws SQLException {
        return new Movie(
                rs.getString("movie_id"),
                rs.getString("title"),
                rs.getString("industry"),
                rs.getString("genre"),
                rs.getString("duration"),
                rs.getString("format"),
                rs.getDouble("rating"),
                rs.getString("status"),
                rs.getBoolean("is_removed")
        );
    }
}
