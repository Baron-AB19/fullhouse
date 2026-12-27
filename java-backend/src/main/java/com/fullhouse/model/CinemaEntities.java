package com.fullhouse.model;

import java.math.BigDecimal;
import java.util.List;

/**
 * Core OOP domain models mirroring the 3NF SQL tables in database/schema.sql.
 * Demonstrates Encapsulation, Interfaces, and Inheritance.
 */
public final class CinemaEntities {
    private CinemaEntities() {}

    /** Interface demonstrating OOP abstraction for any reservable resource. */
    public interface Reservable {
        String getResourceCode();
        boolean isAvailable();
        void reserve();
        void release();
    }

    public static class Movie {
        private final String movieId;
        private String title;
        private String industry;
        private String genre;
        private String duration;
        private String format;
        private double rating;
        private String status;
        private boolean removed;

        public Movie(String movieId, String title, String industry, String genre,
                     String duration, String format, double rating, String status, boolean removed) {
            this.movieId = movieId;
            this.title = title;
            this.industry = industry;
            this.genre = genre;
            this.duration = duration;
            this.format = format;
            this.rating = rating;
            this.status = status;
            this.removed = removed;
        }

        public String getMovieId() { return movieId; }
        public String getTitle() { return title; }
        public String getIndustry() { return industry; }
        public String getGenre() { return genre; }
        public String getDuration() { return duration; }
        public String getFormat() { return format; }
        public double getRating() { return rating; }
        public String getStatus() { return status; }
        public boolean isRemoved() { return removed; }
        public void setRemoved(boolean removed) { this.removed = removed; }

        @Override
        public String toString() {
            return title + " [" + industry + " · " + format + " · ★" + rating + (removed ? " · REMOVED" : "") + "]";
        }
    }

    public static class Theatre {
        private final String theatreId;
        private final String cityName;
        private final String name;
        private final String shortName;
        private final String foodCounterLabel;
        private final String parkingStructureLabel;
        private final int carTotal;
        private final int bikeTotal;
        private final int evTotal;

        public Theatre(String theatreId, String cityName, String name, String shortName,
                       String foodCounterLabel, String parkingStructureLabel,
                       int carTotal, int bikeTotal, int evTotal) {
            this.theatreId = theatreId;
            this.cityName = cityName;
            this.name = name;
            this.shortName = shortName;
            this.foodCounterLabel = foodCounterLabel;
            this.parkingStructureLabel = parkingStructureLabel;
            this.carTotal = carTotal;
            this.bikeTotal = bikeTotal;
            this.evTotal = evTotal;
        }

        public String getTheatreId() { return theatreId; }
        public String getCityName() { return cityName; }
        public String getName() { return name; }
        public String getShortName() { return shortName; }
        public String getFoodCounterLabel() { return foodCounterLabel; }
        public String getParkingStructureLabel() { return parkingStructureLabel; }
        public int getCarTotal() { return carTotal; }
        public int getBikeTotal() { return bikeTotal; }
        public int getEvTotal() { return evTotal; }
        public int getTotalBays() { return carTotal + bikeTotal; }
    }

    public static class ParkingBay implements Reservable {
        private final String theatreId;
        private final String bayCode;
        private final String vehicleLevel; // "4w" or "2w"
        private final String deckName;
        private final boolean ev;
        private final boolean overflow;
        private String status; // "free", "qr", "occ"

        public ParkingBay(String theatreId, String bayCode, String vehicleLevel,
                          String deckName, boolean ev, boolean overflow, String status) {
            this.theatreId = theatreId;
            this.bayCode = bayCode;
            this.vehicleLevel = vehicleLevel;
            this.deckName = deckName;
            this.ev = ev;
            this.overflow = overflow;
            this.status = status;
        }

        @Override public String getResourceCode() { return bayCode; }
        @Override public boolean isAvailable() { return "free".equalsIgnoreCase(status); }
        @Override public void reserve() { this.status = "qr"; }
        @Override public void release() { this.status = "free"; }

        public String getTheatreId() { return theatreId; }
        public String getBayCode() { return bayCode; }
        public String getVehicleLevel() { return vehicleLevel; }
        public String getDeckName() { return deckName; }
        public boolean isEv() { return ev; }
        public boolean isOverflow() { return overflow; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
    }

    public static class Booking {
        private final String bookingId;
        private final int userId;
        private final int showtimeId;
        private final String theatreId;
        private final String movieId;
        private final List<String> seats;
        private final BigDecimal seatSubtotal;
        private final BigDecimal foodTotal;
        private final String parkingType;
        private final String parkingBayCode;
        private final BigDecimal parkingTotal;
        private final BigDecimal convenienceFee;
        private final BigDecimal totalPaid;
        private final int pointsEarned;
        private final String status;

        public Booking(String bookingId, int userId, int showtimeId, String theatreId, String movieId,
                       List<String> seats, BigDecimal seatSubtotal, BigDecimal foodTotal,
                       String parkingType, String parkingBayCode, BigDecimal parkingTotal,
                       BigDecimal convenienceFee, BigDecimal totalPaid, int pointsEarned, String status) {
            this.bookingId = bookingId;
            this.userId = userId;
            this.showtimeId = showtimeId;
            this.theatreId = theatreId;
            this.movieId = movieId;
            this.seats = seats;
            this.seatSubtotal = seatSubtotal;
            this.foodTotal = foodTotal;
            this.parkingType = parkingType;
            this.parkingBayCode = parkingBayCode;
            this.parkingTotal = parkingTotal;
            this.convenienceFee = convenienceFee;
            this.totalPaid = totalPaid;
            this.pointsEarned = pointsEarned;
            this.status = status;
        }

        public String getBookingId() { return bookingId; }
        public int getUserId() { return userId; }
        public int getShowtimeId() { return showtimeId; }
        public String getTheatreId() { return theatreId; }
        public String getMovieId() { return movieId; }
        public List<String> getSeats() { return seats; }
        public BigDecimal getSeatSubtotal() { return seatSubtotal; }
        public BigDecimal getFoodTotal() { return foodTotal; }
        public String getParkingType() { return parkingType; }
        public String getParkingBayCode() { return parkingBayCode; }
        public BigDecimal getParkingTotal() { return parkingTotal; }
        public BigDecimal getConvenienceFee() { return convenienceFee; }
        public BigDecimal getTotalPaid() { return totalPaid; }
        public int getPointsEarned() { return pointsEarned; }
        public String getStatus() { return status; }
    }

    public static class Review {
        private final int reviewId;
        private final Integer userId;
        private final String targetType; // "movie" | "theatre"
        private final String targetId;
        private final String cityName;
        private final String authorDisplay;
        private final boolean anonymous;
        private final int rating;
        private final String title;
        private final String comment;
        private final int helpfulCount;

        public Review(int reviewId, Integer userId, String targetType, String targetId,
                      String cityName, String authorDisplay, boolean anonymous,
                      int rating, String title, String comment, int helpfulCount) {
            this.reviewId = reviewId;
            this.userId = userId;
            this.targetType = targetType;
            this.targetId = targetId;
            this.cityName = cityName;
            this.authorDisplay = anonymous ? "Anonymous Moviegoer" : authorDisplay;
            this.anonymous = anonymous;
            this.rating = Math.max(1, Math.min(5, rating));
            this.title = title;
            this.comment = comment;
            this.helpfulCount = helpfulCount;
        }

        public int getReviewId() { return reviewId; }
        public Integer getUserId() { return userId; }
        public String getTargetType() { return targetType; }
        public String getTargetId() { return targetId; }
        public String getCityName() { return cityName; }
        public String getAuthorDisplay() { return authorDisplay; }
        public boolean isAnonymous() { return anonymous; }
        public int getRating() { return rating; }
        public String getTitle() { return title; }
        public String getComment() { return comment; }
        public int getHelpfulCount() { return helpfulCount; }
    }

    public static class FoodOrder {
        private final String orderId;
        private final String pickupToken;
        private final String theatreId;
        private final String audiLabel;
        private final String seatLabel;
        private final String status;
        private final BigDecimal totalAmount;

        public FoodOrder(String orderId, String pickupToken, String theatreId,
                         String audiLabel, String seatLabel, String status, BigDecimal totalAmount) {
            this.orderId = orderId;
            this.pickupToken = pickupToken;
            this.theatreId = theatreId;
            this.audiLabel = audiLabel;
            this.seatLabel = seatLabel;
            this.status = status;
            this.totalAmount = totalAmount;
        }

        public String getOrderId() { return orderId; }
        public String getPickupToken() { return pickupToken; }
        public String getTheatreId() { return theatreId; }
        public String getAudiLabel() { return audiLabel; }
        public String getSeatLabel() { return seatLabel; }
        public String getStatus() { return status; }
        public BigDecimal getTotalAmount() { return totalAmount; }
    }
}
