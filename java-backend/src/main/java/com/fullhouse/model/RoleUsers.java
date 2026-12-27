package com.fullhouse.model;

/**
 * Concrete User subclasses demonstrating Inheritance & Polymorphism.
 * Enforces strict Audience vs. Management privacy isolation at the OOP layer.
 */
public final class RoleUsers {
    private RoleUsers() {}

    public static class Moviegoer extends User {
        public Moviegoer(int userId, String fullName, String email, String passwordHash) {
            super(userId, fullName, email, passwordHash, Role.MOVIEGOER);
        }

        @Override public String getDashboardRoute() { return "#movies"; }
        @Override public boolean canViewAudiencePii() { return false; } // Sees only own account
        @Override public String getRoleDisplayName() { return "Moviegoer"; }
    }

    public static class TheatreAdmin extends User {
        public TheatreAdmin(int userId, String fullName, String email, String passwordHash, String theatreId, String badgeCode) {
            super(userId, fullName, email, passwordHash, Role.THEATRE_ADMIN);
            setAssignedTheatreId(theatreId);
            setStaffBadgeCode(badgeCode);
        }

        @Override public String getDashboardRoute() { return "#theatre-admin"; }
        @Override public boolean canViewAudiencePii() { return false; } // Zero PII policy
        @Override public String getRoleDisplayName() { return "Theatre Owner"; }
    }

    public static class FoodStaff extends User {
        public FoodStaff(int userId, String fullName, String email, String passwordHash, String theatreId, String badgeCode) {
            super(userId, fullName, email, passwordHash, Role.FOOD_STAFF);
            setAssignedTheatreId(theatreId);
            setStaffBadgeCode(badgeCode);
        }

        @Override public String getDashboardRoute() { return "#food-staff"; }
        @Override public boolean canViewAudiencePii() { return false; } // Anonymous pickup tokens only
        @Override public String getRoleDisplayName() { return "Food Staff"; }
    }

    public static class ParkingStaff extends User {
        public ParkingStaff(int userId, String fullName, String email, String passwordHash, String theatreId, String badgeCode) {
            super(userId, fullName, email, passwordHash, Role.PARKING_STAFF);
            setAssignedTheatreId(theatreId);
            setStaffBadgeCode(badgeCode);
        }

        @Override public String getDashboardRoute() { return "#parking-staff"; }
        @Override public boolean canViewAudiencePii() { return false; } // Masked tokens only
        @Override public String getRoleDisplayName() { return "Parking Staff"; }
    }

    public static class SuperAdmin extends User {
        public SuperAdmin(int userId, String fullName, String email, String passwordHash, String badgeCode) {
            super(userId, fullName, email, passwordHash, Role.SUPER_ADMIN);
            setStaffBadgeCode(badgeCode);
        }

        @Override public String getDashboardRoute() { return "#super-admin"; }
        @Override public boolean canViewAudiencePii() { return false; } // Aggregate metrics only
        @Override public String getRoleDisplayName() { return "Super Admin"; }
    }

    /** Factory method creating the exact polymorphic subclass from DB role column. */
    public static User createByRole(
            int id, String name, String email, String passwordHash,
            User.Role role, String theatreId, String badgeCode, int points
    ) {
        User u = switch (role) {
            case THEATRE_ADMIN -> new TheatreAdmin(id, name, email, passwordHash, theatreId, badgeCode);
            case FOOD_STAFF -> new FoodStaff(id, name, email, passwordHash, theatreId, badgeCode);
            case PARKING_STAFF -> new ParkingStaff(id, name, email, passwordHash, theatreId, badgeCode);
            case SUPER_ADMIN -> new SuperAdmin(id, name, email, passwordHash, badgeCode);
            case MOVIEGOER -> new Moviegoer(id, name, email, passwordHash);
        };
        u.setLoyaltyPoints(points);
        return u;
    }
}
