# Lynq Demo - Developer Guide

This document contains essential knowledge for maintaining and developing the Lynq Demo project.

## Table of Contents

- [Project Overview](#project-overview)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Core Concepts](#core-concepts)
- [Development Setup](#development-setup)
- [API Specification](#api-specification)
- [Key Features](#key-features)
- [Database Schema](#database-schema)
- [Environment Variables](#environment-variables)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Extensibility](#extensibility)
- [Maintenance Checklist](#maintenance-checklist)

---

## Project Overview

Lynq Demo is a template-based demo environment management system.

**Key Features:**
- Users are identified by UUID (no registration required)
- Users can select templates to create personal environments valid for 30 minutes
- Supports environment count limits and global resource constraints

---

## Architecture

```mermaid
graph TB
    subgraph Client
        Browser[Browser]
        LocalStorage[localStorage<br/>UUID]
    end

    subgraph Frontend
        React[React App<br/>Vite + TypeScript]
        ShadcnUI[shadcn/ui<br/>Components]
        TanStackQuery[TanStack Query<br/>Server State]
    end

    subgraph Backend
        Express[Express Server<br/>TypeScript]
        EnvService[Environment Service]
        TTLCleanup[TTL Cleanup Job]
    end

    subgraph Database
        MySQL[(MySQL 8.0<br/>environments table)]
    end

    subgraph Infrastructure
        K8s[Kubernetes Cluster]
        Ingress[Ingress Controller]
        PVC[PersistentVolume]
    end

    Browser --> LocalStorage
    Browser --> React
    React --> ShadcnUI
    React --> TanStackQuery
    TanStackQuery --> Express
    Express --> EnvService
    Express --> TTLCleanup
    EnvService --> MySQL
    TTLCleanup --> MySQL

    K8s --> Ingress
    K8s --> Express
    K8s --> React
    K8s --> MySQL
    MySQL --> PVC

    style Client fill:#e1f5ff
    style Frontend fill:#fff3e0
    style Backend fill:#f3e5f5
    style Database fill:#e8f5e9
    style Infrastructure fill:#fce4ec
```

### Request Flow

```mermaid
sequenceDiagram
    participant User
    participant Browser
    participant Frontend
    participant Backend
    participant MySQL

    User->>Browser: Visit Dashboard
    Browser->>Browser: Check localStorage for userId
    alt No userId
        Browser->>Browser: Generate UUID
        Browser->>Browser: Save to localStorage
    end

    Browser->>Frontend: Load Dashboard
    Frontend->>Backend: GET /api/envs/list?userId={uuid}
    Backend->>MySQL: SELECT * FROM environments
    MySQL-->>Backend: Return environments
    Backend-->>Frontend: Return JSON
    Frontend->>Browser: Render Environment Cards

    User->>Frontend: Click "Create Environment"
    Frontend->>Backend: POST /api/envs/create
    Backend->>Backend: Check limits (global, user)
    Backend->>MySQL: INSERT environment (status=creating)
    MySQL-->>Backend: Success
    Backend->>Backend: Simulate creation (3s)
    Backend-->>Frontend: Return environment
    Frontend->>Browser: Show "Creating..." status

    loop Every 5 seconds
        Frontend->>Backend: GET /api/envs/list (polling)
        Backend->>MySQL: SELECT environments
        MySQL-->>Backend: Return with updated status
        Backend-->>Frontend: Return updated list
    end

    Backend->>MySQL: UPDATE status=ready
    Frontend->>Browser: Show "Ready" status + Domain link
```

### State Machine

```mermaid
stateDiagram-v2
    [*] --> creating
    creating --> ready: Success after 3s
    creating --> failed: Failure (10% chance)
    ready --> expired: TTL reached (30 min)
    ready --> deleting: User delete
    expired --> deleting: Cleanup job
    failed --> deleting: User delete
    deleting --> deleted: Complete
    deleted --> [*]

    note right of creating
        Initial state
        Backend simulates
        container creation
    end note

    note right of ready
        Environment accessible
        Domain link active
        Countdown timer
    end note

    note right of expired
        TTL job marks as expired
        No longer accessible
    end note
```

---

## Tech Stack

### Frontend
- **Vite 5.0** - Build tool & dev server
- **React 18.2** - UI library
- **TypeScript 5.3** - Type safety
- **shadcn/ui** - Component library (Radix UI + Tailwind CSS)
- **TanStack Query 5.17** - Server state management
- **Axios 1.6** - HTTP client

### Backend
- **Node.js 20 LTS** - Runtime
- **Express 4.18** - Web framework
- **TypeScript 5.3** - Type safety
- **MySQL 8.0+** - Database
- **Zod 3.22** - Schema validation

### Deployment
- **Docker** - Containerization
- **Kubernetes** - Orchestration
- **Nginx** - Frontend serving

---

## Project Structure

```
lynq-demo/
├── frontend/                   # Frontend application
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/            # shadcn/ui base components
│   │   │   └── dashboard/     # Dashboard-specific components
│   │   ├── hooks/             # React hooks
│   │   ├── api/               # API client
│   │   ├── types/             # TypeScript types
│   │   └── pages/             # Page components
│   ├── Dockerfile
│   └── nginx.conf
├── backend/                    # Backend API server
│   ├── src/
│   │   ├── config/            # Configuration
│   │   ├── db/                # Database (schema, queries)
│   │   ├── services/          # Business logic
│   │   ├── routes/            # API routes
│   │   ├── types/             # TypeScript types
│   │   └── utils/             # Utilities
│   └── Dockerfile
└── k8s/                        # Kubernetes manifests
    ├── mysql-*.yaml           # MySQL resources
    ├── backend-*.yaml         # Backend resources
    ├── frontend-*.yaml        # Frontend resources
    └── ingress.yaml           # Ingress configuration
```

---

## Core Concepts

### 1. Environment State Machine

```
creating → ready → expired → deleted
    ↓
  failed
```

**States:**
- `creating`: Being created (3s simulation)
- `ready`: Available for use
- `expired`: TTL expired (30 minutes)
- `deleting`: Being deleted
- `deleted`: Deletion complete
- `failed`: Creation failed

### 2. Templates

Currently supported templates:
- `siyuan`: Personal knowledge management system
- `light-note`: Lightweight note-taking tool

Templates are **simple labels** stored in the database. Actual container creation is handled at the infrastructure level.

### 3. Environment Limits

**Per-User Limit (AVAILABLE_CREATION_ENV_COUNT):**
- 0: Unlimited
- n: Maximum n environments per user

**Global Limit (GLOBAL_ENV_LIMITS):**
- 0: Unlimited
- n: Maximum n environments across entire server

### 4. User Identification

- UUID stored in localStorage as `lynq-demo-user-id`
- Generated automatically on first visit
- Included in all API requests

---

## Development Setup

### Option 1: Docker Compose (Recommended)

#### Development Mode (Hot Reload) 🔥

**Instant code reflection:**

```bash
# From project root
./start-dev.sh
```

This will:
- Mount source code as volumes
- Backend: tsx watch for auto-restart
- Frontend: Vite HMR enabled
- Auto-install dependencies

**Access:**
- Frontend: http://localhost:5173
- Backend: http://localhost:3000
- MySQL: localhost:3306

**File changes are reflected immediately!**

**Stop:**
```bash
docker-compose -f docker-compose.dev.yml down
```

#### Production Mode

**Test production builds:**

```bash
./start.sh
```

**Access:**
- Frontend: http://localhost
- Backend: http://localhost:3000

**Stop:**
```bash
./stop.sh
```

### Option 2: Local Development (Node.js)

#### 1. MySQL Setup

```bash
mysql -u root -p
CREATE DATABASE lynq_demo;
CREATE USER 'lynq_user'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON lynq_demo.* TO 'lynq_user'@'localhost';
FLUSH PRIVILEGES;
exit;

mysql -u lynq_user -p lynq_demo < backend/src/db/schema.sql
```

#### 2. Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with MySQL credentials
npm run dev
```

#### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.
Backend API accessible via Vite proxy at `/api`.

---

## API Specification

### GET /api/envs/list?userId=\<uuid\>

List all environments for a user.

**Query Parameters:**
| Key | Type | Description |
|-----|------|-------------|
| `userId` | UUID | User identifier |

**Response:**
```json
[
  {
    "id": "env_123",
    "userId": "u_abc",
    "template": "siyuan",
    "name": "siyuan-1",
    "domain": "x19a3.demo.lynq.sh",
    "status": "ready",
    "createdAt": "2024-01-01T00:00:00Z",
    "expiresAt": "2024-01-01T00:30:00Z",
    "updatedAt": "2024-01-01T00:00:00Z"
  }
]
```

### POST /api/envs/create

Create a new environment.

**Request Body:**
```json
{
  "userId": "uuid",
  "template": "siyuan"
}
```

**Error Codes:**
| Code | Meaning |
|------|---------|
| `GLOBAL_ENV_LIMITS_EXCEEDED` | Server-wide environment limit exceeded |
| `USER_ENV_LIMIT_EXCEEDED` | User's personal environment limit exceeded |
| `INVALID_TEMPLATE` | Template does not exist |

### POST /api/envs/delete

Delete an environment.

**Request Body:**
```json
{
  "envId": "env_123",
  "userId": "uuid"
}
```

### POST /api/envs/bulkDelete

Bulk delete all environments for a user.

**Request Body:**
```json
{
  "userId": "uuid"
}
```

---

## Key Features

### 1. Real-time Status Updates

Frontend polls every 5 seconds to update environment status.
- Configurable via `STATUS_POLL_INTERVAL_MS` environment variable

### 2. TTL Auto-cleanup

Backend automatically cleans up expired environments every 1 minute.
- See `src/services/ttl-cleanup.ts`
- Marks expired environments as `expired` status

### 3. Exit Interceptor

When user closes page with active environments, automatically cleans up all environments:

**Implementation:**
1. Listens to `beforeunload` and `visibilitychange` events
2. Uses `navigator.sendBeacon()` for reliable cleanup during page unload
3. Fallback to `fetch` with `keepalive: true` if sendBeacon unavailable
4. Calls `/api/envs/bulkDelete` with userId in POST body

**Why sendBeacon?**
- Regular async requests may be cancelled when page unloads
- `sendBeacon()` is specifically designed to send data even during page unload
- Browser guarantees the request will complete
- No need to await response

**Events:**
- `beforeunload`: Shows browser confirmation and sends cleanup request
- `visibilitychange`: Additional safety net when tab becomes hidden

Enable/disable via `ENABLE_EXIT_INTERCEPT` environment variable.

### 4. Environment Creation Simulation

Currently doesn't create actual containers, only manages state:
- Create with `creating` status
- After 3s: 90% chance → `ready`, 10% chance → `failed`
- Replace with K8s/ECS API calls in production

---

## Database Schema

### environments table

```sql
CREATE TABLE environments (
  id VARCHAR(255) PRIMARY KEY,           -- env_xxx format
  user_id VARCHAR(255) NOT NULL,         -- UUID
  template VARCHAR(50) NOT NULL,         -- siyuan | light-note
  name VARCHAR(255) NOT NULL,            -- siyuan-1, siyuan-2, ...
  domain VARCHAR(255) NOT NULL,          -- xxx.demo.lynq.sh
  status ENUM(...) NOT NULL,             -- creating | ready | expired | ...
  created_at TIMESTAMP,
  expires_at TIMESTAMP NOT NULL,
  updated_at TIMESTAMP,

  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  INDEX idx_expires_at (expires_at)
);
```

**Indexes:**
- `idx_user_id`: Optimize user environment queries
- `idx_status`: Optimize status-based queries (cleanup job)
- `idx_expires_at`: Optimize TTL queries

---

## Environment Variables

### Backend (.env)

```bash
# Server
PORT=3000
NODE_ENV=development

# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=lynq_user
DB_PASSWORD=your_password
DB_NAME=lynq_demo

# Limits
AVAILABLE_CREATION_ENV_COUNT=0    # 0 = unlimited
GLOBAL_ENV_LIMITS=0                # 0 = unlimited
ENV_TTL_MINUTES=30

# Features
ENABLE_EXIT_INTERCEPT=false
STATUS_POLL_INTERVAL_MS=5000

# Domain Health Check (Lynq provisioning)
DOMAIN_CHECK_INTERVAL_MS=10000     # Check interval: 10 seconds
DOMAIN_CHECK_MAX_RETRIES=30        # Max retries: 30 (~5 minutes total)
DOMAIN_CHECK_TIMEOUT_MS=5000       # HTTP timeout: 5 seconds

# Demo Domain Host
DEMO_HOST=.demo.lynq.sh            # Domain suffix for generated environments

# CORS
CORS_ORIGIN=http://localhost:5173
```

### Frontend (.env)

```bash
VITE_API_URL=http://localhost:3000
```

---

## Deployment

### Docker Build

```bash
# Backend
cd backend
docker build -t lynq-demo-backend:latest .

# Frontend
cd frontend
docker build -t lynq-demo-frontend:latest .
```

### Kubernetes Deployment

#### Option 1: Traditional Manifests

```bash
# 1. Create database schema (one-time)
# MySQL will auto-initialize via ConfigMap

# 2. Edit secrets (k8s/backend-secret.yaml)
# Enter DB connection information

# 3. Edit ConfigMap (k8s/backend-configmap.yaml)
# Adjust environment settings

# 4. Deploy
cd k8s
./deploy.sh
```

See `k8s/README.md` for details.

#### Option 2: LynqForm (Multi-tenant Template)

**What is LynqForm?**

LynqForm is a Kubernetes Custom Resource Definition (CRD) provided by the Lynq Operator that enables database-driven, multi-tenant infrastructure provisioning. Instead of manually deploying multiple K8s manifests, you define a single template that the Lynq Operator uses to automatically provision isolated environments.

**Key Benefits:**
- **Single Template Definition**: Define once, deploy many instances
- **Database-Driven**: Instances created by inserting rows in Hub database
- **Multi-tenant Isolation**: Each instance gets its own namespace
- **Dependency Management**: Built-in resource dependency resolution (DAG)
- **Auto-scaling**: Built-in HPA support for frontend/backend
- **Go Templates**: Powerful templating with 200+ Sprig functions

**Architecture:**

```mermaid
graph TB
    subgraph Hub Database
        Nodes[(nodes table<br/>uid, node_url, template_id)]
    end

    subgraph Lynq Operator
        Operator[Lynq Operator<br/>Watches Hub DB]
        Templates[(LynqForm Templates<br/>lynq-templates namespace)]
    end

    subgraph Instance Resources
        NS1[Namespace: lynq-demo-001]
        NS2[Namespace: lynq-demo-002]
    end

    Nodes -->|Poll for changes| Operator
    Templates -->|Read template| Operator
    Operator -->|Provision| NS1
    Operator -->|Provision| NS2

    style Nodes fill:#e8f5e9
    style Operator fill:#fff3e0
    style Templates fill:#f3e5f5
    style NS1 fill:#e1f5ff
    style NS2 fill:#e1f5ff
```

**Deployment Structure:**

```
Per-Instance Resources (namespace: lynq-demo-{uid}):
├── Namespace: lynq-demo-{uid}
├── ConfigMap: backend-config
├── Secret: backend-secret
├── Deployments:
│   ├── backend (with HPA)
│   └── frontend (with HPA)
├── Services:
│   ├── backend-service (ClusterIP:3000)
│   └── frontend-service (ClusterIP:80)
└── Ingress: lynq-demo-ingress
    └── Routes: https://{nodeUrl}/api → backend
                https://{nodeUrl}/ → frontend
```

**Prerequisites:**
1. Lynq Operator installed (see https://lynq.sh/quickstart)
2. MySQL deployed separately (not included in LynqForm)
3. Container images pushed to registry
4. Ingress controller (nginx-ingress)
5. Cert-manager for TLS certificates

**Quick Start:**

```bash
# 1. Deploy MySQL (one-time, not managed by LynqForm)
cd k8s
kubectl apply -f namespace.yaml
kubectl apply -f mysql-secret.yaml
kubectl apply -f mysql-configmap.yaml
kubectl apply -f mysql-pvc.yaml
kubectl apply -f mysql-deployment.yaml
kubectl apply -f mysql-service.yaml

# 2. Deploy LynqForm template
kubectl apply -f lynq-demo.lynqform.yaml

# 3. Verify template is registered
kubectl get lynqforms -n lynq-templates

# 4. Create instance via Hub database
# INSERT INTO nodes (uid, node_url, template_id, status)
# VALUES ('demo-001', 'demo1.lynq.sh', 'lynq-demo', 'active');
```

**Template Variables:**

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `.uid` | Yes | - | Unique identifier for instance |
| `.nodeUrl` | Yes | - | Full domain (e.g., demo1.lynq.sh) |
| `.backendImage` | No | `lynq-demo-backend:latest` | Backend container image |
| `.frontendImage` | No | `lynq-demo-frontend:latest` | Frontend container image |
| `.backendReplicas` | No | 2 | Initial backend replicas |
| `.frontendReplicas` | No | 2 | Initial frontend replicas |
| `.backendMinReplicas` | No | 2 | Backend HPA min replicas |
| `.backendMaxReplicas` | No | 10 | Backend HPA max replicas |
| `.frontendMinReplicas` | No | 2 | Frontend HPA min replicas |
| `.frontendMaxReplicas` | No | 10 | Frontend HPA max replicas |
| `.dbHost` | No | `mysql-service.lynq-demo` | MySQL host |
| `.dbUser` | No | `lynq_user` | MySQL username |
| `.dbPassword` | No | `lynqpassword123` | MySQL password |
| `.dbName` | No | `lynq_demo` | MySQL database name |
| `.maxEnvCount` | No | 0 (unlimited) | Per-user environment limit |
| `.globalEnvLimits` | No | 0 (unlimited) | Global environment limit |
| `.envTtlMinutes` | No | 30 | Environment TTL in minutes |
| `.enableExitIntercept` | No | false | Enable exit interceptor |

**Configuration Overrides:**

Customize instance configuration via Hub database `config_json`:

```sql
UPDATE nodes
SET config_json = JSON_OBJECT(
    'backendImage', 'my-registry/lynq-demo-backend:v2.0',
    'backendReplicas', 5,
    'dbHost', 'custom-mysql.database',
    'maxEnvCount', 10
)
WHERE uid = 'demo-001';
```

**Resource Dependencies (DAG):**

```
namespace
    ├── configmap (depends on namespace)
    ├── secret (depends on namespace)
    └── deployments
        ├── backend (depends on namespace, configmap, secret)
        │   └── backend-hpa (depends on backend deployment)
        └── frontend (depends on namespace, backend deployment)
            └── frontend-hpa (depends on frontend deployment)
    └── services
        ├── backend-service (depends on backend deployment)
        └── frontend-service (depends on frontend deployment)
    └── ingress (depends on services)
```

**Verify Deployment:**

```bash
# Check instance namespace
kubectl get ns | grep lynq-demo-

# Check resources in instance namespace
kubectl get all -n lynq-demo-<uid>

# Check ingress
kubectl get ingress -n lynq-demo-<uid>

# View logs
kubectl logs -n lynq-demo-<uid> -l app=backend
kubectl logs -n lynq-demo-<uid> -l app=frontend
```

**Cleanup:**

To delete an instance, mark it inactive in Hub database:

```sql
UPDATE nodes SET status = 'inactive' WHERE uid = 'demo-001';
```

Lynq Operator will automatically delete all resources in the instance namespace.

**When to Use LynqForm vs Traditional Manifests:**

| Use Case | LynqForm | Traditional Manifests |
|----------|----------|----------------------|
| Single deployment | ❌ | ✅ |
| Multiple isolated instances | ✅ | ❌ |
| Dynamic provisioning | ✅ | ❌ |
| Manual management | ❌ | ✅ |
| Database-driven automation | ✅ | ❌ |
| Simple setup | ❌ | ✅ |

See `k8s/LYNQFORM_README.md` for comprehensive documentation, troubleshooting, and production considerations.

---

## Troubleshooting

### 1. Backend Can't Connect to MySQL

**Check:**
- DB connection information in `.env`
- MySQL is running
- Network/firewall settings

### 2. Frontend Shows API Errors

**Check:**
- Backend is running
- CORS settings (CORS_ORIGIN)
- Browser Developer Tools → Network tab

### 3. Environments Not Creating

**Check:**
- Global/user limits
- Backend logs (`npm run dev` output)
- Database connection status

### 4. Docker Compose: 500 Error or Connection Refused

**Problem:** Frontend shows 500 errors or `ECONNREFUSED` when accessing `/api/envs/list`

**Root Cause:** In Docker containers, `localhost` refers to the container itself, not the host machine or other containers. Containers must use Docker service names to communicate.

**Solution:**

**Development Mode (`docker-compose.dev.yml`):**
- Frontend Vite proxy must use service name: `VITE_API_URL: http://backend:3000`
- After changing environment variables, recreate container: `docker-compose -f docker-compose.dev.yml up -d frontend`
- Verify: `docker exec lynq-demo-frontend-dev sh -c 'echo $VITE_API_URL'`

**Production Mode (`nginx.conf`):**
- Nginx must proxy API requests to backend service
- Add this to nginx.conf:
```nginx
location /api/ {
    proxy_pass http://backend:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
}
```

**Debug Steps:**
```bash
# Check frontend logs for proxy errors
docker-compose -f docker-compose.dev.yml logs frontend --tail=30

# Test backend is accessible from frontend container
docker exec lynq-demo-frontend-dev wget -qO- http://backend:3000/health

# Test directly from host (should work)
curl http://localhost:3000/health
```

---

## Extensibility

### Environment Provisioning with Lynq

**Current Implementation:** The backend performs domain health checks to verify when Lynq has completed infrastructure provisioning.

**How it works:**
1. Environment created in database with `creating` status
2. Backend generates domain using random hash + `DEMO_HOST` (e.g., `https://a1b2c3d4.demo.lynq.sh`)
3. Backend polls domain via HTTP HEAD requests
4. When domain responds successfully (HTTP 2xx/3xx), status changes to `ready`
5. If domain doesn't respond after max retries, status changes to `failed`

**Configuration:**
- `DEMO_HOST`: Domain suffix for environments (default: `.demo.lynq.sh`)
- `DOMAIN_CHECK_INTERVAL_MS`: Interval between health checks (default: 10000ms)
- `DOMAIN_CHECK_MAX_RETRIES`: Maximum retry attempts (default: 30 = ~5 minutes)
- `DOMAIN_CHECK_TIMEOUT_MS`: HTTP request timeout (default: 5000ms)

```mermaid
graph LR
    A[User Request] --> B[Backend API]
    B --> C{Check Limits}
    C -->|Pass| D[Create DB Record<br/>status: creating]
    D --> E[Return to User]
    D --> F[Start Domain Polling]
    F --> G{Check Domain<br/>https://domain}
    G -->|Success| H[Update DB: ready]
    G -->|Retry < Max| F
    G -->|Retry >= Max| I[Update DB: failed]

    C -->|Fail| J[Return Error]
```

**Integration with Lynq:**
- Lynq provisions infrastructure (containers, ingress, DNS) on its platform
- Backend waits for domain to become accessible
- No direct API calls to Lynq - purely health check based
- Works with any infrastructure that exposes domains after provisioning

### Add Templates

1. Add template to `backend/src/types/index.ts`
2. Add UI in `frontend/src/components/dashboard/template-dialog.tsx`
3. Prepare actual image at infrastructure level

### User Authentication

Currently localStorage UUID-based, but can add:
1. JWT/OAuth authentication
2. Create User table
3. Formalize user-environment relationship

---

## Maintenance Checklist

### Weekly
- [ ] Monitor logs
- [ ] Check error rates
- [ ] Verify database capacity

### Monthly
- [ ] Review dependency updates
- [ ] Apply security patches
- [ ] Analyze performance metrics

### Quarterly
- [ ] Upgrade major dependency versions
- [ ] Refactor code that needs cleanup
- [ ] Update documentation

---

## Architecture Decisions

### Why Polling Instead of WebSockets?

```mermaid
graph TB
    subgraph Polling
        A1[Simple Implementation]
        A2[No Connection Management]
        A3[Works with Load Balancers]
        A4[5s interval is acceptable]
    end

    subgraph WebSocket
        B1[Real-time Updates]
        B2[Connection Management Needed]
        B3[Sticky Sessions Required]
        B4[More Complex Deployment]
    end

    Decision[Decision: Polling]

    A1 --> Decision
    A2 --> Decision
    A3 --> Decision
    A4 --> Decision

    style Decision fill:#90EE90
```

**Reasoning:**
- 5-second polling is acceptable for this use case
- Simpler implementation and deployment
- No WebSocket connection management needed
- Works seamlessly with Kubernetes load balancing

### Why localStorage for User ID?

```mermaid
graph LR
    A[No Registration Required] --> D[Decision: localStorage UUID]
    B[Quick Demo Experience] --> D
    C[No Backend Dependency] --> D

    D --> E[Tradeoff: No Cross-Device Sync]
    D --> F[Tradeoff: Clearable by User]

    style D fill:#90EE90
    style E fill:#FFE4B5
    style F fill:#FFE4B5
```

**Reasoning:**
- Immediate demo access without signup
- Reduces friction for demo users
- Acceptable for short-lived demo environments

**Future:** Can add proper authentication when needed.

---

## Performance Considerations

### Database Queries

```mermaid
graph TD
    A[List Environments Query] --> B{Has Indexes?}
    B -->|Yes| C[Fast: Uses idx_user_id]
    B -->|No| D[Slow: Full Table Scan]

    E[TTL Cleanup Query] --> F{Has Indexes?}
    F -->|Yes| G[Fast: Uses idx_expires_at]
    F -->|No| H[Slow: Full Table Scan]

    style C fill:#90EE90
    style D fill:#FFB6C1
    style G fill:#90EE90
    style H fill:#FFB6C1
```

**Optimizations Applied:**
- Indexes on `user_id`, `status`, `expires_at`
- Polling interval at 5 seconds (not too frequent)
- Cleanup job runs every 1 minute (not too often)

### Frontend Bundle Size

**Current:** 291.64 kB (gzipped: 94.80 kB)

**Optimizations:**
- Tree-shaking enabled (Vite)
- Code splitting by route (future improvement)
- shadcn/ui imports only needed components

---

## References

- [Vite Documentation](https://vitejs.dev/)
- [shadcn/ui Documentation](https://ui.shadcn.com/)
- [Express Documentation](https://expressjs.com/)
- [Kubernetes Documentation](https://kubernetes.io/)
- [MySQL Documentation](https://dev.mysql.com/doc/)
- [TanStack Query Documentation](https://tanstack.com/query)

---

## License

MIT License
