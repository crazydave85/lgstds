# Cyber Logging Backend API

This directory contains the Node.js/Express API that drives the Cyber Logging Standards dashboard. It utilizes Prisma as the ORM to interact with the PostgreSQL database.

## Architecture

- **Node.js & Express**: Provides a lightweight, fast web server.
- **Prisma**: Handles all database interactions, schema management, and migrations.
- **Bcrypt & JSON Web Tokens (JWT)**: Secures the API endpoints.

## Database Schema (`prisma/schema.prisma`)

The system follows a hierarchical structure to track compliance:
1. **`System`**: A high-level business entity (e.g., "Core Finance", "Cloud Load Balancers"). Holds the global compliance rules: `expected_coverage_percent` and `accepted_delay_seconds`. Uniquely identified by `cmdb_system_id`.
2. **`Platform` & `OCSFEventClass`**: Systems map to multiple expected platforms (e.g. Splunk, XDR) and OCSF classes (e.g. Network Activity).
3. **`Asset`**: A host/device mapped to a specific system.
4. **`TelemetryStatus`**: Represents a data stream for an asset. An asset can have multiple streams (e.g., sending Windows Events to both Splunk and XDR).
5. **`SystemComplianceSnapshot` & `PlatformComplianceSnapshot`**: Historical records generated daily, tracking the aggregate compliance Net Score for the system and for each expected platform.

## Core Endpoints

- `POST /api/login`: Authenticates an admin and returns a JWT.
- `GET /api/dashboard/systems`: Aggregates the top-level metrics (% Compliant) and retrieves the 30-day snapshot history and Net Scores for the dashboard charts.
- `GET /api/systems/:id/health`: Calculates the exact, real-time health of a system, calculating a mathematical Net Score by aggregating up to 50 Coverage Points and 50 Timeliness Points for each expected platform. Timeliness is explicitly evaluated *only* against assets that are actually reporting logs.
- `GET /api/systems/:id/assets`: Returns paginated assets with their annotated `is_compliant` statuses (e.g., `MISSING_COVERAGE`, `TIMELINESS_FAIL`).
- `GET /api/dashboard/ocsf`: Returns an aggregation of systems by their OCSF Alignment classification, including the drilldown list of system scores.
- `POST /api/cmdb/assets`: A robust ingestion API endpoint for provisioning CMDB assets dynamically, assigning their expected platforms and OCSF alignments on the fly.
- `GET /api/export`: Generates a dynamic CSV of assets, filtered by system and compliance status.
- `PUT /api/admin/systems`: Allows admins to dynamically change system-level thresholds.

## Seeding & Syncing

- `node prisma/seed.js`: Wipes the database and populates it with 4 exact demo scenarios (Payment Gateway, Active Directory, Core Banking, and Legacy CRM) along with 30 days of simulated snapshot history demonstrating exactly how partial coverage and multi-tech Net Scoring is calculated.
