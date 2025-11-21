#!/bin/bash

set -e

echo "🚀 Starting Lynq Demo in DEVELOPMENT mode..."
echo ""
echo "⚠️  This will mount your source code and enable hot reload"
echo ""

# Check if docker-compose is available
if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null 2>&1; then
    echo "❌ docker-compose is not installed"
    exit 1
fi

# Use docker compose (v2) or docker-compose (v1)
COMPOSE_CMD="docker compose"
if ! docker compose version &> /dev/null 2>&1; then
    COMPOSE_CMD="docker-compose"
fi

echo "🚀 Starting services in development mode..."
$COMPOSE_CMD -f docker-compose.dev.yml up -d

echo ""
echo "⏳ Waiting for services to be healthy..."
echo "  MySQL..."
timeout 60s bash -c 'until docker exec lynq-demo-mysql-dev mysqladmin ping -h localhost -u root -prootpassword123 --silent 2>/dev/null; do sleep 2; done' || {
    echo "❌ MySQL failed to start"
    echo "Check logs with: docker-compose -f docker-compose.dev.yml logs mysql"
    exit 1
}
echo "  ✅ MySQL is ready"

echo "  Backend (installing dependencies and starting dev server)..."
timeout 120s bash -c 'until curl -sf http://localhost:3000/health >/dev/null 2>&1; do sleep 2; done' || {
    echo "❌ Backend failed to start"
    echo "Check logs with: docker-compose -f docker-compose.dev.yml logs backend"
    exit 1
}
echo "  ✅ Backend is ready"

echo "  Frontend (installing dependencies and starting dev server)..."
timeout 120s bash -c 'until curl -sf http://localhost:5173 >/dev/null 2>&1; do sleep 2; done' || {
    echo "❌ Frontend failed to start"
    echo "Check logs with: docker-compose -f docker-compose.dev.yml logs frontend"
    exit 1
}
echo "  ✅ Frontend is ready"

echo ""
echo "✅ All services are running in DEVELOPMENT mode!"
echo ""
echo "📊 Access the application:"
echo "  Frontend:  http://localhost:5173"
echo "  Backend:   http://localhost:3000"
echo "  MySQL:     localhost:3306"
echo ""
echo "🔥 Hot reload is enabled:"
echo "  - Backend:  Edit files in backend/src/"
echo "  - Frontend: Edit files in frontend/src/"
echo ""
echo "🔍 View logs:"
echo "  All:       docker-compose -f docker-compose.dev.yml logs -f"
echo "  MySQL:     docker-compose -f docker-compose.dev.yml logs -f mysql"
echo "  Backend:   docker-compose -f docker-compose.dev.yml logs -f backend"
echo "  Frontend:  docker-compose -f docker-compose.dev.yml logs -f frontend"
echo ""
echo "🗑️  Stop services:"
echo "  docker-compose -f docker-compose.dev.yml down"
echo ""
echo "🗑️  Stop and remove volumes:"
echo "  docker-compose -f docker-compose.dev.yml down -v"
