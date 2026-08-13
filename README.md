# Cyber Logging Standards Dashboard

The Cyber Logging Standards Dashboard is a containerized, full-stack application designed to track and enforce logging compliance across a diverse IT environment. It provides a real-time, system-centric view of log timeliness and coverage to ensure critical security telemetry is successfully ingested into security analytics platforms like Splunk and Microsoft XDR.

![Dashboard Runthrough](./loggingstandards_demo.webp)


## Architecture Overview

This project is orchestrated via `docker-compose` and is split into two primary components:

1. **Frontend (`/frontend`)**: A responsive React application built with Vite and designed for real-time compliance visualization using `recharts`.
2. **Backend (`/backend`)**: A Node.js API with an Express server, powered by a PostgreSQL database and Prisma ORM to handle historical snapshots and data querying.

## Core Features

- **System-Centric Dashboard**: An executive summary layer showing the compliance status and Net Score of each major business system alongside a 30-day sparkline trend chart.
- **OCSF Alignment View**: A dedicated view showing systems grouped by the Open Cybersecurity Schema Framework (OCSF) event classes they align to (e.g., Process Activity, Network Activity).
- **Telemetry Stream Breakdown**: Drill down into any system to see granular compliance metrics per data pipeline (e.g., `Windows Security Event Logs -> Splunk` vs `Windows Security Event Logs -> Microsoft XDR`).
- **Host Level Interrogation**: A detailed, paginated table listing every asset in the system. Individual telemetry pipelines are explicitly badged as `[PASS]` or `[FAIL]` to help immediately identify weak links.
- **Dynamic Context-Aware Export**: Export specific subsets of failing hosts to a CSV file directly from the dashboard for remediation workflows.
- **Admin Configuration Interface**:
  - Dynamically adjust business thresholds—such as "Expected Coverage %" and "Acceptable Latency (seconds)"—for every single system independently.
  - **MITRE TTP to OCSF Mapping**: Auto-sync and extract Technique and parent Tactic metadata directly from MITRE ATT&CK by supplying a T-Code (e.g., T1190) and an OCSF Category.
  - **Detection Rule Management**: Full CRUD capabilities to actively maintain the detection library, bridging techniques to telemetry pipelines and specific systems.
- **CMDB Ingestion API**: A robust `POST /api/cmdb/assets` endpoint for ingesting hosts, dynamically mapping their expected telemetry platforms and OCSF alignments.
- **Detection Coverage (MITRE ATT&CK)**: A navigator heatmap view mapping active detections against MITRE ATT&CK techniques.
  - *Global Filters*: Dynamically filter the global coverage matrix by specific Systems or OCSF Categories.
  - *Eligibility Engine*: Automatically identifies and highlights rules (with a yellow dashed border) that a system is eligible for based on its OCSF telemetry alignments, but are not currently deployed.
  - *Partial Coverage & Blindspots*: Dedicated alerting overlays highlight global telemetry gaps, ensuring TTP blindspots are immediately visible with clear remediation context.
  - *Interactive Drill-Downs*: Expand any active or eligible rule to read its detailed description, underlying platform, and system deployments.

## Compliance Logic

A system is judged against unique thresholds defined by an admin across its explicitly mapped Expected Platforms.
- **Platform Coverage (50 points)**: An expected platform receives 50 points if the percentage of hosts reporting logs meets the system's "Expected Coverage %".
- **Platform Timeliness (50 points)**: An expected platform receives 50 points if no logs are delayed beyond the system's acceptable threshold.
- **Net Compliance Score**: The system's total score is the average of its Platform Scores (e.g., 100% Splunk + 50% XDR = 75% Net Score).

## Getting Started

The application is fully portable. The frontend dynamically resolves the backend API based on the hostname, allowing you to access it from `localhost`, a virtual machine IP, or a custom server name without CORS issues.

To spin up the entire stack, use the provided setup scripts:

### Windows (PowerShell)
```powershell
.\setup.ps1 -Demo
```

### Linux / macOS (Bash)
```bash
./setup.sh --demo
```

The `--demo` (or `-Demo`) flag tells the script to automatically seed the database with sample systems, snapshots, and compliance metrics. Omit the flag to start with a clean slate.

Once the setup completes, access the dashboard at:
`http://<your-ip-or-hostname>:8080`

The default admin credentials are `admin` / `admin123`.
