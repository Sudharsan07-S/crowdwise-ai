# CrowdWise AI — Winter Hacks 2026

> **Predict the Crowd. Skip the Queue. Enjoy the Celebration.**

**CrowdWise AI** is a full-stack, AI-powered Festive Crowd & Queue Prediction Platform designed for festivals, exhibitions, and high-density public gatherings. It predicts zone-level crowd density, estimates gate queue waiting times, forecasts 24-hour peak hours, and visualizes congestion on interactive OpenStreetMap views.

---

## System Architecture

```mermaid
flowchart LR
  UI["React 19 + Vite + Tailwind\n(Recharts + OpenStreetMap)"] -->|REST + JWT| API["Node.js + Express.js API"]
  API -->|Predict / Retrain| ML["Python FastAPI + Scikit-learn\n(RandomForest & GradientBoosting)"]
  API -->|Local Mode| SQLite["SQLite (node:sqlite)"]
  API -->|AWS Mode| DDB["Amazon DynamoDB"]
  API -->|Snapshots| S3["Amazon S3 (or local fallback)"]
  API -->|Density >= 85%| SNS["Amazon SNS Alerts"]
```

---

## Core Features by User Role

1. **Visitor**
   - Browse upcoming festivals and select a target gate zone.
   - Run Scikit-learn predictions for arrival hour, day type, and weather conditions.
   - Inspect 24-hour peak-hour charts (Recharts) and color-coded OpenStreetMap congestion circles.
   - Submit real-time gate queue check-ins and view community wait-time reports.
2. **Event Organizer**
   - Create, edit, and delete festivals with automatic city/venue geocoding.
   - Map entry zones and gates onto OpenStreetMap.
   - Log single queue observations or bulk-import historical CSV files.
   - Retrain the Scikit-learn pipelines on logged database records and export event snapshots to AWS S3.
3. **Administrator**
   - Monitor live Express API, SQLite/DynamoDB, AWS S3/SNS, and Scikit-learn evaluation metrics (`MAE`, `R²`).
   - Manage registered user roles (`visitor`, `organizer`, `admin`).

---

## Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS v4, React Router DOM, Lucide React, Recharts, React Leaflet + OpenStreetMap
- **Backend**: Node.js, Express.js, JWT, bcryptjs, Helmet, CORS, built-in `node:sqlite`
- **ML Service**: Python, FastAPI, Uvicorn, Scikit-learn (`RandomForestRegressor`, `GradientBoostingRegressor`), Pandas, NumPy, Joblib
- **Cloud (AWS)**: `@aws-sdk/client-dynamodb`, `@aws-sdk/lib-dynamodb`, `@aws-sdk/client-s3`, `@aws-sdk/client-sns`, CloudFormation (`aws/template.yaml`), Docker & Docker Compose

---

## Quick Start (Local Development)

### Option A: One-Command Windows Launcher
```powershell
cd "d:\OneDrive\Desktop\Tech spark\crowdwise-ai"
powershell -ExecutionPolicy Bypass -File .\start-all.ps1
```
Open **http://localhost:5173** in your browser.

### Option B: Start Services Manually (3 Terminals)
1. **ML Service (Port 8000)**:
   ```powershell
   cd ml-service
   .\.venv\Scripts\python.exe -m uvicorn app:app --host 127.0.0.1 --port 8000
   ```
2. **Backend API (Port 5000)**:
   ```powershell
   cd backend
   npm run dev
   ```
3. **Frontend (Port 5173)**:
   ```powershell
   cd frontend
   npm run dev
   ```

---

## Optional Hackathon Demo Data

To populate sample events, zones, historical queue observations, and demo accounts for judging/presentations:

```powershell
cd backend
npm run seed:demo
```

Demo credentials seeded by the script (password for all: `DemoUser@2026`):
- **Organizer**: `demo.organizer@crowdwise.ai`
- **Visitor**: `demo.visitor@crowdwise.ai`
- **Admin**: `demo.admin@crowdwise.ai`

---

## Running Automated Tests

- **Backend API Tests**:
  ```powershell
  cd backend
  npm test
  ```
- **Python ML Service Tests**:
  ```powershell
  cd ml-service
  .\.venv\Scripts\python.exe -m unittest discover -s tests -v
  ```
- **Frontend Lint, Tests & Production Build**:
  ```powershell
  cd frontend
  npm run lint
  npm test
  npm run build
  ```

---

## AWS Deployment & Containers

- See [aws/DEPLOYMENT.md](aws/DEPLOYMENT.md) and [aws/template.yaml](aws/template.yaml) for provisioning DynamoDB tables, an encrypted S3 snapshot bucket, and an SNS alert topic.
- Run all services in containers via [docker-compose.yml](docker-compose.yml):
  ```bash
  docker compose up --build
  ```
