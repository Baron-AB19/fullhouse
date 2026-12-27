package com.fullhouse.exception;

/**
 * Custom checked exception hierarchy for FULL HOUSE DBMS business & auth rules.
 */
public class FullHouseException extends Exception {
    public FullHouseException(String message) {
        super(message);
    }

    public FullHouseException(String message, Throwable cause) {
        super(message, cause);
    }

    public static class NotRegisteredException extends FullHouseException {
        public NotRegisteredException(String email) {
            super("Account not registered for " + email + ". Please sign up first.");
        }
    }

    public static class DuplicateAccountException extends FullHouseException {
        public DuplicateAccountException(String email) {
            super("Account already exists for " + email + ". Please log in.");
        }
    }

    public static class InvalidCredentialsException extends FullHouseException {
        public InvalidCredentialsException() {
            super("Incorrect password.");
        }
    }

    public static class UnauthorizedAccessException extends FullHouseException {
        public UnauthorizedAccessException(String message) {
            super(message);
        }
    }

    public static class EntityNotFoundException extends FullHouseException {
        public EntityNotFoundException(String entity, String id) {
            super(entity + " not found for ID: " + id);
        }
    }

    public static class SeatAlreadyBookedException extends FullHouseException {
        public SeatAlreadyBookedException(String seatCode) {
            super("Seat " + seatCode + " is already booked for this showtime.");
        }
    }

    public static class InsufficientPointsException extends FullHouseException {
        public InsufficientPointsException(int required, int available) {
            super("Need " + (required - available) + " more loyalty points.");
        }
    }
}
