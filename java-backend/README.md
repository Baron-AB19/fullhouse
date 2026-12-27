# FULL HOUSE — Java OOP + JDBC + SQL DBMS Integration

The React web UI keeps the **exact same design, dark/light palettes, layout, and alignment**. Alongside it, this repo includes a complete **Java 17 OOP + JDBC + MySQL 8 (3NF) DBMS backend** ready to run locally or submit as an OOP/DBMS academic project.

> **Runtime note:** The hosted web preview runs on Node.js/Vite (no JDK is installed in the browser preview sandbox), so the preview persists state locally while the Java/JDBC backend runs on your local machine against MySQL 8 or PostgreSQL.

## Folder Structure

- `database/schema.sql` — Normalized **3NF relational schema** (12 tables, foreign keys, `CHECK` constraints, `UNIQUE` constraints, 2 SQL `VIEW`s, 1 `AFTER INSERT` trigger, 1 stored procedure)
- `database/seed.sql` — Sample cities, theatres (unique parking structures), isolated staff accounts (`admin.<slug>@fullhouse.cinema`, `food.<slug>@fullhouse.cinema`, `parking.<slug>@fullhouse.cinema`, `admin@fullhouse.cinema`), movies, screens, showtimes, parking bays, menu, and reviews
- `java-backend/pom.xml` — Maven project (JDK 17 + `mysql-connector-j` + `postgresql`)
- `java-backend/src/main/java/com/fullhouse/`
  - `model/User.java` — **Abstract class** + **Encapsulation** + validation
  - `model/RoleUsers.java` — **Inheritance** + **Polymorphism** (`Moviegoer`, `TheatreAdmin`, `FoodStaff`, `ParkingStaff`, `SuperAdmin`) + factory method
  - `model/CinemaEntities.java` — **Interface** (`Reservable`) + domain models (`Movie`, `Theatre`, `ParkingBay`, `Booking`, `Review`, `FoodOrder`)
  - `exception/FullHouseException.java` — Custom checked exception hierarchy (`NotRegisteredException`, `DuplicateAccountException`, `SeatAlreadyBookedException`, etc.)
  - `db/DatabaseConnection.java` — JDBC `DriverManager` helper reading `DB_URL`, `DB_USER`, `DB_PASSWORD` from environment variables
  - `dao/` — `BaseDAO<T, ID>` (generics), `UserDAO`, `MovieDAO`, `BookingDAO` (**ACID transactions** with `commit`/`rollback` + batch seat insert), `ParkingDAO`, `FoodDAO`, `ReviewDAO`
  - `api/FullHouseServer.java` — Built-in JDK REST API server (`http://localhost:8080/api/*`)
  - `Main.java` — Interactive console CLI menu + `--server` mode

## Quick Setup (MySQL 8 + Java 17)

1. **Import the SQL schema & seed data:**
   ```bash
   mysql -u root -p < database/schema.sql
   mysql -u root -p < database/seed.sql
   ```

2. **Configure DB environment variables:**
   ```bash
   export DB_URL="jdbc:mysql://localhost:3306/full_house_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
   export DB_USER="root"
   export DB_PASSWORD="your_mysql_password"
   ```

3. **Run the interactive CLI demo (with Maven):**
   ```bash
   cd java-backend
   mvn compile exec:java
   ```

4. **Or start the Java JDBC REST API server on port 8080:**
   ```bash
   cd java-backend
   mvn compile exec:java -Dexec.args="--server"
   ```

## REST API Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Check server status |
| `GET` | `/api/movies` | Fetch active movies |
| `GET` | `/api/parking?theatreId=blr-pvr-orion` | Fetch per-theatre parking bays |
| `POST` | `/api/auth/register` | Register moviegoer (starts at `0` pts) |
| `POST` | `/api/auth/login` | Authenticate user or isolated staff account |
| `GET` | `/api/bookings/user?userId=1` | Fetch only that user's booking history |
