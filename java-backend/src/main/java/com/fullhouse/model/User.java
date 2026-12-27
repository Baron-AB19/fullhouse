package com.fullhouse.model;

/**
 * OOP Abstraction + Encapsulation + Inheritance + Polymorphism base class.
 * Subclasses override role-specific behavior (dashboard route & PII isolation).
 */
public abstract class User {
    public enum Role {
        MOVIEGOER,
        THEATRE_ADMIN,
        FOOD_STAFF,
        PARKING_STAFF,
        SUPER_ADMIN
    }

    private int userId;
    private String fullName;
    private String email;
    private String passwordHash;
    private final Role role;
    private String assignedTheatreId;
    private String staffBadgeCode;
    private int loyaltyPoints;

    protected User(int userId, String fullName, String email, String passwordHash, Role role) {
        this.userId = userId;
        this.fullName = validateNonEmpty(fullName, "Full name");
        this.email = validateNonEmpty(email, "Email").toLowerCase();
        this.passwordHash = passwordHash;
        this.role = role;
        this.loyaltyPoints = 0; // Every new user strictly starts at 0 points
    }

    protected static String validateNonEmpty(String value, String field) {
        if (value == null || value.trim().isEmpty()) {
            throw new IllegalArgumentException(field + " cannot be blank.");
        }
        return value.trim();
    }

    // Abstract polymorphic methods implemented by each subclass
    public abstract String getDashboardRoute();
    public abstract boolean canViewAudiencePii();
    public abstract String getRoleDisplayName();

    // Encapsulated getters & setters
    public int getUserId() { return userId; }
    public void setUserId(int userId) { this.userId = userId; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = validateNonEmpty(fullName, "Full name"); }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = validateNonEmpty(email, "Email").toLowerCase(); }

    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }

    public Role getRole() { return role; }

    public String getAssignedTheatreId() { return assignedTheatreId; }
    public void setAssignedTheatreId(String assignedTheatreId) { this.assignedTheatreId = assignedTheatreId; }

    public String getStaffBadgeCode() { return staffBadgeCode; }
    public void setStaffBadgeCode(String staffBadgeCode) { this.staffBadgeCode = staffBadgeCode; }

    public int getLoyaltyPoints() { return loyaltyPoints; }
    public void setLoyaltyPoints(int loyaltyPoints) {
        this.loyaltyPoints = Math.max(0, loyaltyPoints);
    }

    public String getLoyaltyTier() {
        if (loyaltyPoints >= 3000) return "PLATINUM";
        if (loyaltyPoints >= 1000) return "GOLD";
        if (loyaltyPoints > 0) return "SILVER";
        return "NEW MEMBER";
    }

    @Override
    public String toString() {
        return getRoleDisplayName() + " [" + email + ", points=" + loyaltyPoints + ", tier=" + getLoyaltyTier() + "]";
    }
}
