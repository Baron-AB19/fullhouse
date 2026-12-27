package com.fullhouse;

import com.fullhouse.api.FullHouseServer;
import com.fullhouse.dao.*;
import com.fullhouse.db.DatabaseConnection;
import com.fullhouse.exception.FullHouseException;
import com.fullhouse.model.CinemaEntities.Booking;
import com.fullhouse.model.CinemaEntities.Movie;
import com.fullhouse.model.CinemaEntities.ParkingBay;
import com.fullhouse.model.CinemaEntities.Review;
import com.fullhouse.model.User;

import java.math.BigDecimal;
import java.sql.CallableStatement;
import java.sql.Connection;
import java.sql.ResultSet;
import java.util.Arrays;
import java.util.List;
import java.util.Scanner;

/**
 * Entry point for FULL HOUSE Cinema DBMS (Java OOP + JDBC + SQL).
 * Run with `--server` to start the REST API on port 8080, or interactively for CLI DBMS demo.
 */
public class Main {
    private static final UserDAO userDAO = new UserDAO();
    private static final MovieDAO movieDAO = new MovieDAO();
    private static final BookingDAO bookingDAO = new BookingDAO();
    private static final ParkingDAO parkingDAO = new ParkingDAO();
    private static final ReviewDAO reviewDAO = new ReviewDAO();

    public static void main(String[] args) throws Exception {
        if (args.length > 0 && "--server".equalsIgnoreCase(args[0])) {
            int port = Integer.parseInt(System.getenv().getOrDefault("JAVA_API_PORT", "8080"));
            FullHouseServer.startServer(port);
            return;
        }

        try (Scanner sc = new Scanner(System.in)) {
            User currentUser = null;
            System.out.println("=============================================");
            System.out.println("  FULL HOUSE — Java OOP + JDBC + SQL DBMS");
            System.out.println("=============================================");

            while (true) {
                System.out.println("\n1. Sign Up (Starts at 0 pts)   2. Login (Checks DB)");
                System.out.println("3. List Movies                 4. Book Ticket (ACID Transaction)");
                System.out.println("5. My Booking History          6. View Parking Bays");
                System.out.println("7. Add Anonymous Review (+25)  8. Theatre Revenue Report (SP)");
                System.out.println("9. Start REST API (:8080)      0. Exit");
                System.out.print("Choose option: ");
                String choice = sc.nextLine().trim();

                try {
                    switch (choice) {
                        case "1" -> {
                            System.out.print("Name: "); String name = sc.nextLine();
                            System.out.print("Email: "); String email = sc.nextLine();
                            System.out.print("Password: "); String pwd = sc.nextLine();
                            currentUser = userDAO.registerMoviegoer(name, email, pwd);
                            System.out.println("Registered -> " + currentUser);
                        }
                        case "2" -> {
                            System.out.print("Email: "); String email = sc.nextLine();
                            System.out.print("Password: "); String pwd = sc.nextLine();
                            currentUser = userDAO.authenticate(email, pwd);
                            System.out.println("Welcome -> " + currentUser + " | Route: " + currentUser.getDashboardRoute());
                        }
                        case "3" -> {
                            List<Movie> movies = movieDAO.findAll();
                            movies.forEach(System.out::println);
                        }
                        case "4" -> {
                            if (currentUser == null) {
                                System.out.println("Please login first (option 2).");
                                break;
                            }
                            System.out.print("Theatre ID (e.g. blr-pvr-orion): "); String tid = sc.nextLine();
                            System.out.print("Movie ID (e.g. eclipse-horizon): "); String mid = sc.nextLine();
                            System.out.print("Seats CSV (e.g. G8,G9): "); String seatCsv = sc.nextLine();
                            List<String> seats = Arrays.stream(seatCsv.split(",")).map(String::trim).toList();
                            Booking b = bookingDAO.createTransactionalBooking(
                                    currentUser.getUserId(), 1, tid, mid, seats,
                                    "prime", new BigDecimal("450"), BigDecimal.ZERO,
                                    "4w", new BigDecimal("40"));
                            System.out.println("Booked #" + b.getBookingId() + " | Bay: " + b.getParkingBayCode()
                                    + " | Total: Rs." + b.getTotalPaid() + " | +" + b.getPointsEarned() + " pts");
                        }
                        case "5" -> {
                            if (currentUser == null) {
                                System.out.println("Please login first.");
                                break;
                            }
                            List<Booking> history = bookingDAO.findHistoryByUser(currentUser.getUserId());
                            if (history.isEmpty()) System.out.println("No bookings yet (starts at 0).");
                            else history.forEach(b -> System.out.println("#" + b.getBookingId() + " | " + b.getMovieId() + " | Seats " + b.getSeats()));
                        }
                        case "6" -> {
                            System.out.print("Theatre ID (e.g. blr-pvr-orion): "); String tid = sc.nextLine();
                            List<ParkingBay> bays = parkingDAO.findBaysByTheatre(tid);
                            bays.forEach(b -> System.out.println(b.getDeckName() + " | " + b.getBayCode() + " (" + b.getVehicleLevel() + ") -> " + b.getStatus()));
                        }
                        case "7" -> {
                            System.out.print("Movie ID: "); String mid = sc.nextLine();
                            System.out.print("Rating (1-5): "); int r = Integer.parseInt(sc.nextLine().trim());
                            System.out.print("Title: "); String t = sc.nextLine();
                            System.out.print("Comment: "); String c = sc.nextLine();
                            reviewDAO.addReviewWithBonus(new Review(
                                    0, currentUser != null ? currentUser.getUserId() : null,
                                    "movie", mid, "Bengaluru", "Anonymous Moviegoer", true, r, t, c, 0));
                            System.out.println("Review saved anonymously (+25 loyalty points if signed in).");
                        }
                        case "8" -> {
                            System.out.print("Theatre ID (e.g. blr-pvr-orion): "); String tid = sc.nextLine();
                            try (Connection conn = DatabaseConnection.getConnection();
                                 CallableStatement cs = conn.prepareCall("{CALL sp_theatre_revenue_report(?)}")) {
                                cs.setString(1, tid);
                                try (ResultSet rs = cs.executeQuery()) {
                                    if (rs.next()) {
                                        System.out.printf("Theatre: %s | Bookings: %d | Tickets: %.2f | Food: %.2f | Parking: %.2f | Gross: %.2f%n",
                                                rs.getString("theatre_name"), rs.getInt("total_bookings"),
                                                rs.getBigDecimal("ticket_revenue"), rs.getBigDecimal("food_revenue"),
                                                rs.getBigDecimal("parking_revenue"), rs.getBigDecimal("gross_revenue"));
                                    }
                                }
                            }
                        }
                        case "9" -> {
                            FullHouseServer.startServer(8080);
                            return;
                        }
                        case "0" -> {
                            System.out.println("Goodbye!");
                            return;
                        }
                        default -> System.out.println("Invalid option.");
                    }
                } catch (FullHouseException e) {
                    System.out.println("[BUSINESS ERROR] " + e.getMessage());
                } catch (Exception e) {
                    System.out.println("[DB ERROR] " + e.getMessage());
                }
            }
        }
    }
}
