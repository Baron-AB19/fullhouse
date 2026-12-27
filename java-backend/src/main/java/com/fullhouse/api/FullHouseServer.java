package com.fullhouse.api;

import com.fullhouse.dao.BookingDAO;
import com.fullhouse.dao.MovieDAO;
import com.fullhouse.dao.ParkingDAO;
import com.fullhouse.dao.UserDAO;
import com.fullhouse.exception.FullHouseException;
import com.fullhouse.model.CinemaEntities.Booking;
import com.fullhouse.model.CinemaEntities.Movie;
import com.fullhouse.model.CinemaEntities.ParkingBay;
import com.fullhouse.model.User;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Lightweight zero-framework HTTP REST API using JDK's built-in HttpServer.
 * Connects the React frontend to MySQL/PostgreSQL via JDBC DAOs.
 */
public class FullHouseServer {
    private static final UserDAO userDAO = new UserDAO();
    private static final MovieDAO movieDAO = new MovieDAO();
    private static final BookingDAO bookingDAO = new BookingDAO();
    private static final ParkingDAO parkingDAO = new ParkingDAO();

    public static void startServer(int port) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);

        server.createContext("/api/health", ex -> sendJson(ex, 200, "{\"status\":\"ok\",\"engine\":\"Java JDBC\"}"));

        server.createContext("/api/movies", ex -> {
            if (handleCorsPreflight(ex)) return;
            try {
                List<Movie> movies = movieDAO.findAll();
                String json = "[" + movies.stream().map(m -> String.format(
                        "{\"id\":\"%s\",\"title\":\"%s\",\"industry\":\"%s\",\"format\":\"%s\",\"rating\":%.1f,\"status\":\"%s\"}",
                        esc(m.getMovieId()), esc(m.getTitle()), esc(m.getIndustry()),
                        esc(m.getFormat()), m.getRating(), esc(m.getStatus())
                )).collect(Collectors.joining(",")) + "]";
                sendJson(ex, 200, json);
            } catch (Exception e) {
                sendJson(ex, 500, "{\"error\":\"" + esc(e.getMessage()) + "\"}");
            }
        });

        server.createContext("/api/parking", ex -> {
            if (handleCorsPreflight(ex)) return;
            try {
                String query = ex.getRequestURI().getQuery();
                String theatreId = query != null && query.startsWith("theatreId=")
                        ? query.substring("theatreId=".length())
                        : "blr-pvr-orion";
                List<ParkingBay> bays = parkingDAO.findBaysByTheatre(theatreId);
                String json = "[" + bays.stream().map(b -> String.format(
                        "{\"id\":\"%s\",\"level\":\"%s\",\"deck\":\"%s\",\"ev\":%b,\"overflow\":%b,\"status\":\"%s\"}",
                        esc(b.getBayCode()), esc(b.getVehicleLevel()), esc(b.getDeckName()),
                        b.isEv(), b.isOverflow(), esc(b.getStatus())
                )).collect(Collectors.joining(",")) + "]";
                sendJson(ex, 200, json);
            } catch (Exception e) {
                sendJson(ex, 500, "{\"error\":\"" + esc(e.getMessage()) + "\"}");
            }
        });

        server.createContext("/api/auth/login", ex -> {
            if (handleCorsPreflight(ex)) return;
            if (!"POST".equalsIgnoreCase(ex.getRequestMethod())) {
                sendJson(ex, 405, "{\"error\":\"Method not allowed\"}");
                return;
            }
            try {
                String body = new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                String email = extractJsonField(body, "email");
                String password = extractJsonField(body, "password");
                User user = userDAO.authenticate(email, password);
                String json = String.format(
                        "{\"userId\":%d,\"name\":\"%s\",\"email\":\"%s\",\"role\":\"%s\",\"dashboard\":\"%s\",\"loyaltyPoints\":%d}",
                        user.getUserId(), esc(user.getFullName()), esc(user.getEmail()),
                        esc(user.getRoleDisplayName()), esc(user.getDashboardRoute()), user.getLoyaltyPoints()
                );
                sendJson(ex, 200, json);
            } catch (FullHouseException e) {
                sendJson(ex, 401, "{\"error\":\"" + esc(e.getMessage()) + "\"}");
            } catch (Exception e) {
                sendJson(ex, 500, "{\"error\":\"Authentication failed\"}");
            }
        });

        server.createContext("/api/auth/register", ex -> {
            if (handleCorsPreflight(ex)) return;
            if (!"POST".equalsIgnoreCase(ex.getRequestMethod())) {
                sendJson(ex, 405, "{\"error\":\"Method not allowed\"}");
                return;
            }
            try {
                String body = new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                String name = extractJsonField(body, "name");
                String email = extractJsonField(body, "email");
                String password = extractJsonField(body, "password");
                User user = userDAO.registerMoviegoer(name, email, password);
                String json = String.format(
                        "{\"userId\":%d,\"name\":\"%s\",\"email\":\"%s\",\"role\":\"%s\",\"loyaltyPoints\":0}",
                        user.getUserId(), esc(user.getFullName()), esc(user.getEmail()), esc(user.getRoleDisplayName())
                );
                sendJson(ex, 201, json);
            } catch (FullHouseException e) {
                sendJson(ex, 409, "{\"error\":\"" + esc(e.getMessage()) + "\"}");
            } catch (Exception e) {
                sendJson(ex, 500, "{\"error\":\"Registration failed\"}");
            }
        });

        server.createContext("/api/bookings/user", ex -> {
            if (handleCorsPreflight(ex)) return;
            try {
                String query = ex.getRequestURI().getQuery();
                int userId = query != null && query.startsWith("userId=")
                        ? Integer.parseInt(query.substring("userId=".length()))
                        : 0;
                List<Booking> history = bookingDAO.findHistoryByUser(userId);
                String json = "[" + history.stream().map(b -> String.format(
                        "{\"id\":\"%s\",\"theatreId\":\"%s\",\"movieId\":\"%s\",\"totalPaid\":%s,\"pointsEarned\":%d,\"status\":\"%s\"}",
                        esc(b.getBookingId()), esc(b.getTheatreId()), esc(b.getMovieId()),
                        b.getTotalPaid().toPlainString(), b.getPointsEarned(), esc(b.getStatus())
                )).collect(Collectors.joining(",")) + "]";
                sendJson(ex, 200, json);
            } catch (Exception e) {
                sendJson(ex, 500, "{\"error\":\"" + esc(e.getMessage()) + "\"}");
            }
        });

        server.setExecutor(null);
        server.start();
        System.out.println("FULL HOUSE Java JDBC REST API running on http://localhost:" + port);
    }

    private static boolean handleCorsPreflight(HttpExchange ex) throws IOException {
        ex.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
        ex.getResponseHeaders().set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        ex.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type");
        if ("OPTIONS".equalsIgnoreCase(ex.getRequestMethod())) {
            ex.sendResponseHeaders(204, -1);
            ex.close();
            return true;
        }
        return false;
    }

    private static void sendJson(HttpExchange ex, int status, String json) throws IOException {
        ex.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        ex.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        ex.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = ex.getResponseBody()) {
            os.write(bytes);
        }
    }

    private static String extractJsonField(String json, String field) {
        String key = "\"" + field + "\"";
        int idx = json.indexOf(key);
        if (idx < 0) return "";
        int colon = json.indexOf(':', idx + key.length());
        int start = json.indexOf('"', colon + 1);
        int end = json.indexOf('"', start + 1);
        return (start >= 0 && end > start) ? json.substring(start + 1, end) : "";
    }

    private static String esc(String s) {
        return s == null ? "" : s.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}
