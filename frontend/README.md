# Cyber Logging Frontend

This directory contains the React application built with Vite that provides the user interface for the Cyber Logging Standards dashboard.

## Architecture

- **Vite & React**: Fast build tool and component-based UI framework.
- **Recharts**: Renders the 30-day compliance sparklines.
- **Vanilla CSS (`index.css`)**: Implements a sleek, dark-mode focused design system without heavy framework dependencies.

## Component Hierarchy

The UI is structured around a few core views:

1. **`App.jsx`**: The root component. Handles JWT authentication state and standard layout routing.
2. **`Login.jsx`**: A simple authenticated gateway.
3. **`Dashboard.jsx`**: The main executive view. Fetches `/api/dashboard/systems` to render:
   - Top-level aggregate compliance percentage.
   - Individual system cards showing their continuous 0-100% Net Score, OCSF Classifications, and 30-day historic trend lines.
4. **`SystemDetail.jsx`**: The drill-down view when clicking a specific system.
   - Calculates and displays "Platform Specific Health Breakdown" (e.g., Splunk vs XDR) with continuous Net Scores for both Coverage and Timeliness.
   - Contains the paginated "Host Level Interrogation" table with specific `[PASS]`/`[FAIL]` badges for each host's data pipelines.
   - Provides context-aware CSV exports for failing hosts.
5. **`OcsfView.jsx`**: A classification view. Group systems by their Open Cybersecurity Schema Framework (OCSF) alignment (e.g., Authentication, Network Activity) and provides a drilldown list of aligned systems.
6. **`Admin.jsx`**: An interface to modify the business logic (Coverage % and Timeliness Delay thresholds) for each system on the fly.

## Design Philosophy

The UI uses a modern, dark-themed glassmorphism aesthetic (`--bg-dark`, `--accent-primary`). It focuses heavily on "drill-down" capabilities: executives see high-level percentages on the Dashboard, managers see stream failures in the System Detail, and engineers see explicit host-level pass/fail logs in the interrogation table.
