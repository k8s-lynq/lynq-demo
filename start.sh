#!/bin/bash

set -e

echo "🚀 Starting Lynq Demo locally with Docker Compose..."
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

echo "📦 Building images..."
$COMPOSE_CMD build

echo ""
echo "🚀 Starting services..."
$COMPOSE_CMD up -d

echo ""
echo "⏳ Waiting for services to be healthy..."
echo "  MySQL..."
timeout 60s bash -c 'until docker-compose exec -T mysql mysqladmin ping -h localhost -u root -prootpassword123 --silent 2>/dev/null; do sleep 2; done' || {
    echo "❌ MySQL failed to start"
    echo "Check logs with: docker-compose logs mysql"
    exit 1
}
echo "  ✅ MySQL is ready"

echo "  Backend..."
timeout 60s bash -c 'until curl -sf http://localhost:3000/health >/dev/null 2>&1; do sleep 2; done' || {
    echo "❌ Backend failed to start"
    echo "Check logs with: docker-compose logs backend"
    exit 1
}
echo "  ✅ Backend is ready"

echo "  Frontend..."
timeout 30s bash -c 'until curl -sf http://localhost/health >/dev/null 2>&1; do sleep 2; done' || {
    echo "❌ Frontend failed to start"
    echo "Check logs with: docker-compose logs frontend"
    exit 1
}
echo "  ✅ Frontend is ready"

echo ""
echo "✅ All services are running!"
echo ""
echo "📊 Access the application:"
echo "  Frontend:  http://localhost"
echo "  Backend:   http://localhost:3000"
echo "  MySQL:     localhost:3306"
echo ""
echo "🔍 View logs:"
echo "  All:       docker-compose logs -f"
echo "  MySQL:     docker-compose logs -f mysql"
echo "  Backend:   docker-compose logs -f backend"
echo "  Frontend:  docker-compose logs -f frontend"
echo ""
echo "🗑️  Stop services:"
echo "  docker-compose down"
echo ""
echo "🗑️  Stop and remove volumes:"
echo "  docker-compose down -v"
