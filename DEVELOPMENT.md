# Development Guide

This document explains how to set up the development environment for Lynq Demo.

## Development Environment Options

| Feature | Docker Compose Dev | Docker Compose Prod | Local Development |
|---------|-------------------|---------------------|-------------------|
| **Setup Difficulty** | ⭐ Very Easy | ⭐⭐ Easy | ⭐⭐⭐ Medium |
| **Hot Reload** | ✅ Automatic | ❌ None | ✅ Automatic |
| **Dependency Install** | 🔄 Auto in container | 🏗️ Included in build | 👤 Manual install |
| **MySQL Install** | 🐳 Automatic | 🐳 Automatic | 👤 Manual install required |
| **Ports** | 5173, 3000, 3306 | 80, 3000, 3306 | 5173, 3000, 3306 |
| **Production Testing** | ❌ | ✅ | ❌ |
| **Debugging** | ⭐⭐ | ⭐ | ⭐⭐⭐ |
| **Recommended Use** | General development | Pre-deployment testing | IDE debugging |

## 1. Docker Compose Development Mode (Recommended) 🔥

### Advantages
- ✅ Fastest startup
- ✅ Hot reload support
- ✅ Automatic MySQL setup
- ✅ Consistent environment across team

### Getting Started

```bash
./start-dev.sh
```

### How It Works

```yaml
volumes:
  - ./backend:/app           # Source code mount
  - /app/node_modules        # Use container's node_modules

command: npm run dev         # Auto-restart with tsx watch
```

### Code Modification Flow

1. **Backend Modification**
   ```bash
   # Edit file: backend/src/routes/envs.ts
   # tsx detects change → auto-restart → changes reflected immediately
   ```

2. **Frontend Modification**
   ```bash
   # Edit file: frontend/src/pages/Dashboard.tsx
   # Vite HMR → browser auto-refresh (state preserved)
   ```

### View Logs

```bash
# All logs
docker-compose -f docker-compose.dev.yml logs -f

# Backend only
docker-compose -f docker-compose.dev.yml logs -f backend

# Frontend only
docker-compose -f docker-compose.dev.yml logs -f frontend
```

### Access Containers

```bash
# Backend container
docker exec -it lynq-demo-backend-dev sh

# Frontend container
docker exec -it lynq-demo-frontend-dev sh

# MySQL access
docker exec -it lynq-demo-mysql-dev mysql -u lynq_user -plynqpassword123 lynq_demo
```

### Adding Dependencies

Containers install automatically, but you can do it manually:

```bash
# Add backend dependency
docker exec lynq-demo-backend-dev npm install express-rate-limit

# Add frontend dependency
docker exec lynq-demo-frontend-dev npm install react-hook-form
```

### Troubleshooting

**When changes are not reflected:**
```bash
# Restart containers
docker-compose -f docker-compose.dev.yml restart backend
docker-compose -f docker-compose.dev.yml restart frontend

# Or full restart
docker-compose -f docker-compose.dev.yml down
./start-dev.sh
```

**Dependency issues:**
```bash
# Reinstall node_modules
docker-compose -f docker-compose.dev.yml down
docker volume rm lynq-demo_backend_node_modules lynq-demo_frontend_node_modules 2>/dev/null || true
./start-dev.sh
```

## 2. Docker Compose Production Mode

### When to Use?
- Production build testing
- Performance testing
- Nginx configuration verification

### Getting Started

```bash
./start.sh
```

### Features
- Optimized production builds
- Frontend served with Nginx
- No hot reload (rebuild required for code changes)

## 3. Local Development (Node.js)

### When to Use?
- Need IDE debugger
- Need native performance
- Environment without Docker

### Setup

#### 1. MySQL Installation and Configuration

```bash
# macOS
brew install mysql
brew services start mysql

# Ubuntu/Debian
sudo apt-get install mysql-server
sudo systemctl start mysql

# Database setup
mysql -u root -p
CREATE DATABASE lynq_demo;
CREATE USER 'lynq_user'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON lynq_demo.* TO 'lynq_user'@'localhost';
FLUSH PRIVILEGES;
exit;

# Create schema
mysql -u lynq_user -p lynq_demo < backend/src/db/schema.sql
```

#### 2. Run Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env file with DB credentials
npm run dev
```

#### 3. Run Frontend (New Terminal)

```bash
cd frontend
npm install
npm run dev
```

### VS Code Debugging

`.vscode/launch.json`:
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Debug Backend",
      "skipFiles": ["<node_internals>/**"],
      "program": "${workspaceFolder}/backend/src/index.ts",
      "preLaunchTask": "tsc: build - backend/tsconfig.json",
      "outFiles": ["${workspaceFolder}/backend/dist/**/*.js"],
      "cwd": "${workspaceFolder}/backend"
    }
  ]
}
```

## Development Workflow Examples

### New Feature Development

```bash
# 1. Start development mode
./start-dev.sh

# 2. Open in browser
open http://localhost:5173

# 3. Edit code
# - backend/src/routes/envs.ts
# - frontend/src/pages/Dashboard.tsx

# 4. Changes reflected automatically (just save)

# 5. Test
# Test features in browser

# 6. Clean up when done
docker-compose -f docker-compose.dev.yml down
```

### Bug Fix

```bash
# 1. Check logs
docker-compose -f docker-compose.dev.yml logs -f backend

# 2. Edit code

# 3. Verify fix in logs

# 4. Test reproduction
```

### Production Build Testing

```bash
# 1. Stop development mode
docker-compose -f docker-compose.dev.yml down

# 2. Production build
./start.sh

# 3. Test
open http://localhost

# 4. Clean up
./stop.sh
```

## Performance Comparison

| Environment | Startup Time | Hot Reload | Memory Usage |
|------------|--------------|------------|--------------|
| Docker Dev | ~30s | ⚡ Under 1s | ~1GB |
| Docker Prod | ~60s | ❌ | ~500MB |
| Local | ~10s | ⚡ Under 1s | ~300MB |

## Recommended Scenarios

### New Developers
```bash
./start-dev.sh
```
→ Start immediately without complex setup

### Experienced Developers
```bash
# Local development
cd backend && npm run dev
cd frontend && npm run dev
```
→ IDE debugging, better performance

### CI/CD Testing
```bash
./start.sh
```
→ Production environment simulation

### Demo / Presentation
```bash
./start.sh
```
→ Stable production build

## Next Steps

After setting up the development environment:
1. [CLAUDE.md](CLAUDE.md) - Understand overall architecture
2. `backend/src/routes/` - Check API endpoints
3. `frontend/src/pages/` - Check UI components
4. `k8s/` - Deployment preparation
