# Civic Plus

> **"Your Voice. Your Community. Your Change."**

Civic Plus is a full-stack, database-connected **Community Problem Reporting** platform that lets citizens report **animal welfare issues** and **public location/infrastructure problems** with validated photographs and interactive OpenStreetMap pinpointing, then track live resolution status via a unique, privacy-safe Report ID. Authorized administrators review reports, view evidence photos, inspect analytics, read contact messages, and update report statuses through a secured dashboard.

---

## Live Deployments

| Component | Platform | URL |
|---|---|---|
| **Frontend** | Vercel | https://civic-plus-frontend.vercel.app |
| **Backend API** | Render (Docker) | https://civic-plus-api.onrender.com |
| **Health Check** | Render | https://civic-plus-api.onrender.com/api/health |
| **Database** | Railway | MySQL 8.0 (managed cloud instance) |
| **Source Code** | GitHub | https://github.com/bhumii271006/civic-plus |

---

## Architecture

```text
Citizen / Admin Browser (HTML5, CSS3, Vanilla JS, Leaflet.js, Chart.js)
        │  Vercel (https://civic-plus-frontend.vercel.app)
        │  Fetch API (JSON / Multipart FormData + SameSite=None; Secure cookies + X-XSRF-TOKEN)
        ▼
Spring Boot 3.5.16 REST API (/api) — Render (Docker, Java 21)
  ├── SecurityConfig  (BCrypt-12, Session Auth, CSRF, CORS, Rate Limiting)
  ├── Controllers     (Animal, Location, Tracking, Contact, Auth, Admin, System)
  ├── Services        (Business logic, FileStorageService, ReportIdGenerator)
  └── Repositories    (Spring Data JPA / Hibernate 6)
        ├──► Railway MySQL 8.0 (civic_plus_db / railway)
        └──► Local Filesystem  (uploads/ — outside static web root)
```

> **Production Note:** On Render's free tier, container disk storage (`/app/uploads`) is ephemeral and resets on redeploy/restart. Existing database records remain intact on Railway MySQL, and the Admin UI gracefully handles missing photo files.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | HTML5, CSS3, Vanilla JavaScript (ES6+), Fetch API, Leaflet.js (OpenStreetMap), Chart.js |
| **Backend** | Java 21, Spring Boot 3.5.16, Spring Web, Spring Data JPA, Hibernate 6, Spring Security, Jakarta Validation, Maven |
| **Database** | MySQL 8.0 (Railway in production; local MySQL 8.0 for dev) |
| **Deployment** | Vercel (`civic-plus-frontend/`), Render multi-stage Docker (`civic-plus-backend/`), Railway MySQL |
| **Testing** | JUnit 5, Spring Boot Test, MockMvc, H2 (MySQL compatibility mode) |

---

## Folder Structure

```text
civic-plus/
├── .env.example                      # Safe template of backend env vars (no secrets)
├── .gitignore                        # Ignores secrets, target/, uploads/*, logs, IDE/OS files
├── README.md
├── database/
│   ├── schema.sql                    # MySQL 8 schema (5 tables, indexes, FK constraint)
│   └── seed_sample_data.sql          # Optional local test data (no admin passwords)
├── civic-plus-backend/
│   ├── Dockerfile                    # Multi-stage build (Maven + Temurin 21 JDK -> JRE, non-root)
│   ├── .dockerignore
│   ├── settings.xml                  # Google Maven Central mirror (avoids HTTP 429 on Render)
│   ├── pom.xml
│   ├── uploads/                      # Runtime image storage (.gitkeep tracked only)
│   └── src/
│       ├── main/java/com/civicplus/
│       │   ├── CivicPlusApplication.java
│       │   ├── config/               # SecurityConfig, WebConfig, AdminSeeder
│       │   ├── controller/           # Admin, Animal, Auth, Contact, Location, System, Tracking
│       │   ├── dto/                  # Request & response DTOs
│       │   ├── entity/               # JPA entities (5 tables)
│       │   ├── enums/                # ReportStatus, ReportType, AnimalCategory, LocationIssueCategory
│       │   ├── exception/            # GlobalExceptionHandler & custom exceptions
│       │   ├── repository/           # Spring Data JPA repositories
│       │   ├── service/              # Core logic, FileStorageService, RateLimitService
│       │   └── util/                 # ReportIdGenerator
│       ├── main/resources/
│       │   └── application.properties
│       └── test/
│           ├── java/com/civicplus/
│           │   ├── CivicPlusIntegrationTest.java
│           │   ├── BackendApiExtendedTest.java
│           │   └── service/
│           │       ├── FileStorageServiceTest.java
│           │       └── RateLimitServiceTest.java
│           └── resources/application-test.properties
└── civic-plus-frontend/
    ├── index.html                    # Landing page (live stats & recent reports)
    ├── animal-issues.html            # Animal report form + Leaflet map
    ├── location-issues.html          # Infrastructure report form + Leaflet map
    ├── track-report.html             # Public privacy-safe status tracker
    ├── about.html
    ├── contact.html
    ├── admin-login.html
    ├── admin/
    │   ├── dashboard.html            # Overview metrics + Chart.js analytics
    │   ├── reports.html              # Search, filter, date range & pagination
    │   ├── report-details.html       # Evidence photo, status workflow & audit timeline
    │   └── messages.html             # Stored contact messages
    ├── css/                          # styles.css, forms.css, admin.css, responsive.css
    ├── js/                           # api.js (central config), main.js, validation.js,
    │                                 # animal-report.js, location-report.js, tracking.js,
    │                                 # contact.js, admin.js
    └── assets/images/                # logo-mark.svg, hero-community.svg
```

---

## Environment Variables (Backend)

| Variable | Local Default | Production Example (Render) | Purpose |
|---|---|---|---|
| `SERVER_PORT` / `PORT` | `8080` | *(injected by Render)* | HTTP listening port |
| `DB_URL` | *(required)* | `jdbc:mysql://<proxy-host>:<port>/<db>?useSSL=true&requireSSL=true&allowPublicKeyRetrieval=true&serverTimezone=Asia/Kolkata` | MySQL 8 JDBC URL |
| `DB_USERNAME` | *(required)* | `<railway-user>` | Database user |
| `DB_PASSWORD` | *(required)* | `<secret>` | Database password |
| `JPA_DDL_AUTO` | `update` | `update` | Hibernate schema mode |
| `JPA_SHOW_SQL` | `false` | `false` | SQL query logging |
| `UPLOAD_DIR` | `./uploads` | `/app/uploads` | Local upload storage path |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5500,...` | `https://civic-plus-frontend.vercel.app` | Comma-separated allowed origins |
| `COOKIE_SECURE` | `false` | `true` | Marks session & CSRF cookies HTTPS-only |
| `COOKIE_SAME_SITE` | `lax` | `None` | Cross-site cookie policy (`None` requires `Secure`) |
| `ADMIN_NAME` | *(empty)* | `Civic Plus Admin` | Initial admin display name (seeds only if `admins` is empty) |
| `ADMIN_EMAIL` | *(empty)* | `admin@yourdomain.com` | Initial admin email |
| `ADMIN_PASSWORD` | *(empty)* | `<strong-secret-min-8-chars>` | Initial admin password (BCrypt-hashed on seed) |

> Never commit real passwords or `.env` files to Git.

---

## REST API Overview (`/api`)

### Public Endpoints
- `GET /health` — Service health status (`UP`)
- `GET /csrf` — Issues CSRF token (`token`, `headerName: X-XSRF-TOKEN`) and `XSRF-TOKEN` cookie
- `POST /reports/animal` — Submit animal report (`multipart/form-data`, image max 5 MB)
- `POST /reports/location` — Submit location issue (`multipart/form-data`, image max 5 MB)
- `GET /reports/track/{reportId}` — Track report status & history (no PII exposed)
- `GET /reports/statistics` — Live database counts (`totalReports`, `pendingReports`, `inProgressReports`, `resolvedReports`)
- `GET /reports/recent?limit=6` — Public-safe recent report summaries (newest first)
- `POST /contact` — Save contact message to MySQL

### Admin Endpoints (Session + `X-XSRF-TOKEN` for Mutations)
- `POST /admin/login` · `POST /admin/logout` · `GET /admin/me`
- `GET /admin/dashboard/stats`
- `GET /admin/reports` · `GET /admin/reports/animal` · `GET /admin/reports/location`
- `GET /admin/reports/{reportId}` · `PATCH /admin/reports/{reportId}/status` · `GET /admin/reports/{reportId}/image`
- `GET /admin/contact-messages`

---

## Local Development Setup

### 1. Database (MySQL 8)
```powershell
& "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p -e "source database/schema.sql"
```

### 2. Backend (Java 21+, Maven 3.9+)
```powershell
$env:DB_URL = "jdbc:mysql://localhost:3306/civic_plus_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Kolkata"
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "YOUR_MYSQL_PASSWORD"
$env:ADMIN_NAME = "Civic Plus Admin"
$env:ADMIN_EMAIL = "admin@civicplus.local"
$env:ADMIN_PASSWORD = "YOUR_STRONG_PASSWORD"

cd civic-plus-backend
mvn test               # Run all 14 automated tests (H2 MySQL mode)
mvn spring-boot:run    # Starts on http://localhost:8080
```

### 3. Frontend
`civic-plus-frontend/js/api.js` automatically targets `http://localhost:8080/api` on `localhost`/`127.0.0.1` and `https://civic-plus-api.onrender.com/api` in production.

```powershell
cd civic-plus-frontend
python -m http.server 5500
```
Open **http://localhost:5500/index.html** *(use `localhost`, not `127.0.0.1`, so session/CSRF cookies match `localhost:8080` as same-site).*

---

## Security Highlights
- BCrypt (strength 12) password hashing; environment-based admin seeding.
- Session-based authentication (`HttpOnly` cookie, session-ID rotation on login).
- CSRF protection via `CookieCsrfTokenRepository` + `/api/csrf`, with env-driven `COOKIE_SAME_SITE` and `COOKIE_SECURE`.
- Image validation by extension, MIME type, **file magic bytes**, 5 MB size limit, UUID filenames, and canonical path containment; photos served exclusively behind admin auth.
- Zero PII exposed on public tracking or recent report APIs; all dynamic frontend output escaped via `CivicUI.escapeHtml()`.
- In-memory sliding-window rate limiting on public submissions, contact requests, and admin login.
