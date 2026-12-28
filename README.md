# Civic Plus

> **"Your Voice. Your Community. Your Change."**

Civic Plus is a full-stack, database-connected Community Problem Reporting website that enables citizens to report **animal welfare issues** and **public location/infrastructure problems**, upload photographic evidence, pinpoint coordinates on an interactive OpenStreetMap map, and track live resolution status. Administrators review submissions, view uploaded photographs, monitor analytics, manage contact messages, and update report statuses through a secured dashboard.

---

## Problem Statement & Objectives

Communities often rely on scattered phone calls or unrecorded messages to flag injured animals, potholes, broken streetlights, or garbage dumping—leading to missing locations, lost complaints, and zero transparency.

**Objectives:**
1. Provide simple, mobile-friendly reporting workflows for Animal Issues and Location Issues.
2. Require validated photographic evidence and support OpenStreetMap pinpointing via Leaflet.js.
3. Generate unique cross-table Report IDs (`CP-ANM-XXXXXXXX` / `CP-LOC-XXXXXXXX`).
4. Offer real-time, privacy-safe public status tracking (`PENDING` -> `IN_PROGRESS` -> `RESOLVED` / `REJECTED`).
5. Give authorized administrators a secure, Spring Security-protected dashboard backed by MySQL 8 and complete status audit history.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | HTML5, CSS3, Vanilla JavaScript (ES6+), Fetch API, Responsive CSS, Leaflet.js (OpenStreetMap), Chart.js (Admin Dashboard) |
| **Backend** | Java 21 target, Spring Boot 3.5.16, Spring Web, Spring Data JPA, Hibernate, Spring Security, Jakarta Validation, Maven |
| **Database** | MySQL 8.0 (`civic_plus_db`), MySQL Workbench |
| **Storage** | Local filesystem (`uploads/` outside static web resources, validated by extension, MIME type, and magic bytes) |
| **Testing & Tooling** | JUnit 5, Spring Boot Test, MockMvc, H2 (test profile), Postman, Git/GitHub |

---

## System Architecture

```text
Citizen / Admin Browser (HTML/CSS/JS + Leaflet + Chart.js)
        │  Fetch API (JSON / Multipart FormData + Session Cookie + X-XSRF-TOKEN)
        ▼
Spring Boot REST API (/api)
  ├── SecurityConfig (BCrypt, Session Auth, CSRF, CORS, Rate Limiting)
  ├── Controllers  (Animal, Location, Tracking, Contact, Auth, Admin, System)
  ├── Services     (Business logic, FileStorageService, ReportIdGenerator)
  └── Repositories (Spring Data JPA / Hibernate)
        ├──► MySQL 8 (civic_plus_db)
        └──► Local Filesystem (./uploads/)
```

---

## Folder Structure

```text
Civic pulse/
├── .env.example
├── .gitignore
├── README.md
├── database/
│   ├── schema.sql                  # Full MySQL 8 schema & indexes
│   └── seed_sample_data.sql        # Optional local test data (no admin password)
├── civic-plus-backend/
│   ├── pom.xml
│   ├── uploads/                    # Local image storage (.gitkeep only in Git)
│   └── src/
│       ├── main/java/com/civicplus/
│       │   ├── CivicPlusApplication.java
│       │   ├── config/             # SecurityConfig, WebConfig, AdminSeeder
│       │   ├── controller/         # REST controllers
│       │   ├── dto/                # Request / Response DTOs
│       │   ├── entity/             # JPA entities
│       │   ├── enums/              # ReportStatus, ReportType, Categories
│       │   ├── exception/          # GlobalExceptionHandler & custom exceptions
│       │   ├── repository/         # Spring Data JPA repositories
│       │   ├── service/            # Business logic, storage, rate limiting
│       │   └── util/               # ReportIdGenerator
│       ├── main/resources/
│       │   └── application.properties
│       └── test/
│           ├── java/com/civicplus/CivicPlusIntegrationTest.java
│           └── resources/application-test.properties
└── civic-plus-frontend/
    ├── index.html
    ├── animal-issues.html
    ├── location-issues.html
    ├── track-report.html
    ├── about.html
    ├── contact.html
    ├── admin-login.html
    ├── admin/
    │   ├── dashboard.html
    │   ├── reports.html
    │   ├── report-details.html
    │   └── messages.html
    ├── css/                        # style.css, forms.css, admin.css, responsive.css
    ├── js/                         # api.js, main.js, validation.js, animal-report.js,
    │                               # location-report.js, tracking.js, contact.js, admin.js
    └── assets/images/              # logo-mark.svg, hero-community.svg
```

---

## Database Schema (`civic_plus_db`)

Run [`database/schema.sql`](database/schema.sql) in MySQL Workbench or CLI to create:

1. **`admins`**: `id`, `name`, `email` (UNIQUE), `password` (BCrypt hash), `role`, `created_at`
2. **`animal_reports`**: `id`, `report_id` (UNIQUE), `citizen_name`, `mobile_number`, `email`, `animal_category`, `animal_type`, `description`, `image_path`, `address`, `latitude`, `longitude`, `status`, `created_at`, `updated_at`
3. **`location_reports`**: `id`, `report_id` (UNIQUE), `citizen_name`, `mobile_number`, `email`, `issue_category`, `issue_title`, `description`, `image_path`, `address`, `locality`, `latitude`, `longitude`, `status`, `created_at`, `updated_at`
4. **`report_status_history`**: `id`, `report_id`, `report_type`, `previous_status`, `new_status`, `changed_by` (FK -> `admins.id`), `remarks`, `created_at`
5. **`contact_messages`**: `id`, `name`, `email`, `subject`, `message`, `created_at`

Indexes are defined on `report_id`, `status`, category columns, and `created_at`.

---

## REST API Documentation

Base URL: `http://localhost:8080/api`

### Public Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Service health check |
| `GET` | `/csrf` | Issues CSRF token (`token`, `headerName`) for admin auth/mutations |
| `POST` | `/reports/animal` | Submit animal report (`multipart/form-data` with `image`, max 5 MB) |
| `POST` | `/reports/location` | Submit location issue (`multipart/form-data` with `image`, max 5 MB) |
| `GET` | `/reports/track/{reportId}` | Track report status & history (no citizen contact info exposed) |
| `GET` | `/reports/statistics` | Live totals (`totalReports`, `pendingReports`, `inProgressReports`, `resolvedReports`) |
| `GET` | `/reports/recent?limit=6` | Public-safe recent report summaries |
| `POST` | `/contact` | Save contact message to MySQL |

### Admin Authentication & Protected Endpoints

All state-changing `/api/admin/**` endpoints require an active session cookie (`CIVICPLUS_SESSION`) and `X-XSRF-TOKEN` header.

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/admin/login` | Authenticate admin (`{ email, password }`, CSRF required) |
| `POST` | `/admin/logout` | Invalidate session (CSRF required) |
| `GET` | `/admin/me` | Get currently authenticated admin profile |
| `GET` | `/admin/dashboard/stats` | Full counts, monthly trend, status & category charts, recent reports |
| `GET` | `/admin/reports` | Filtered/paginated reports (`type`, `search`, `category`, `status`, `fromDate`, `toDate`, `page`, `size`) |
| `GET` | `/admin/reports/animal` | Filtered/paginated animal reports |
| `GET` | `/admin/reports/location` | Filtered/paginated location reports |
| `GET` | `/admin/reports/{reportId}` | Full report details including citizen contact & history |
| `PATCH` | `/admin/reports/{reportId}/status` | Update status (`PENDING -> IN_PROGRESS / RESOLVED / REJECTED`) + remarks |
| `GET` | `/admin/reports/{reportId}/image` | Stream uploaded evidence image (admin session required) |
| `GET` | `/admin/contact-messages` | Paginated contact form messages |

---

## Setup & Run Instructions

### 1. Prerequisites
- **JDK 21** (or **JDK 24**, which compiles targeting Java 21 bytecode via `<maven.compiler.release>21</maven.compiler.release>`)
- **Apache Maven 3.9+**
- **MySQL 8.0+** (running on port `3306`)
- Optional: Python 3.x or VS Code Live Server to serve the static frontend

### 2. Initialize MySQL Database
In MySQL Workbench or PowerShell:
```powershell
& "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p -e "source database/schema.sql"
```
Optional sample records (no admin password):
```powershell
& "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p -e "source database/seed_sample_data.sql"
```

### 3. Configure Environment Variables (Never commit `.env`!)
Copy `.env.example` to `.env` for reference, then set variables in your PowerShell session (or IDE Run Configuration):
```powershell
$env:DB_URL = "jdbc:mysql://localhost:3306/civic_plus_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Kolkata"
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "YOUR_MYSQL_PASSWORD"

# Initial Admin Seed (used ONLY when admins table is empty; minimum 8 characters)
$env:ADMIN_NAME = "Civic Plus Admin"
$env:ADMIN_EMAIL = "admin@civicplus.local"
$env:ADMIN_PASSWORD = "YOUR_STRONG_ADMIN_PASSWORD"
```

### 4. Run the Spring Boot Backend
```powershell
cd civic-plus-backend
mvn spring-boot:run
```
Verify startup: open `http://localhost:8080/api/health`.

### 5. Run the Frontend
Serve `civic-plus-frontend/` on port `5500` (matches default CORS config):
```powershell
cd civic-plus-frontend
python -m http.server 5500
```
Open: `http://localhost:5500/index.html`

> To use a different backend host/port, update `API_BASE_URL` in `civic-plus-frontend/js/api.js` and `CORS_ALLOWED_ORIGINS` on the backend.

### 6. Run Automated Backend Tests
```powershell
cd civic-plus-backend
mvn test
```

---

## Security Highlights
- **No hardcoded credentials** in code or Git; `.env` is ignored via `.gitignore`.
- **BCrypt password hashing** (strength 12) for admin accounts.
- **Session-based auth** (`HttpOnly`, `SameSite=Lax` cookie) with session-ID rotation on login.
- **CSRF protection** enforced on admin login, logout, and status updates via `CookieCsrfTokenRepository` + `/api/csrf`.
- **Image upload hardening**: validates extension, MIME type, **file magic bytes**, 5 MB cap, UUID filenames, and canonical path containment.
- **Privacy protection**: public tracking & recent report endpoints omit citizen names, phone numbers, and email addresses; uploaded photos are served only to authenticated admins.
- **XSS prevention**: all dynamic frontend output is escaped through `CivicUI.escapeHtml()`.
- **SQL injection prevention**: JPA/Hibernate parameterized queries throughout.
- **Abuse mitigation**: sliding-window in-memory rate limiting on submissions, contact form, and admin login.

---

## Three-Member Team Work Division

| Member | Branch | Responsibilities |
|---|---|---|
| **Member 1 — Frontend** | `frontend` | HTML pages, CSS design system, responsive layouts, Leaflet maps, client validation, Chart.js admin UI, Fetch API integration |
| **Member 2 — Backend** | `backend` | Spring Boot architecture, REST controllers, services, DTOs, Jakarta Validation, Spring Security, CSRF, file storage |
| **Member 3 — Database** | `database` | MySQL 8 setup, `schema.sql`, indexes, FK constraints, `seed_sample_data.sql`, ER verification, query/data testing |

Workflow: keep `main` stable, work on `frontend` / `backend` / `database` branches, and merge via Pull Requests.

---

## Future Scope
- Email/SMS notifications on report submission and status changes.
- Automated duplicate-report detection using geolocation proximity.
- Role-based department assignment (Veterinary Unit, Roads Dept., Sanitation Dept.).
- Reverse geocoding to auto-fill address from pinned map coordinates.
- Exportable CSV/PDF admin reports.
