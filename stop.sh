#!/bin/bash

echo "🛑 Stopping Lynq Demo..."

# Use docker compose (v2) or docker-compose (v1)
COMPOSE_CMD="docker compose"
if ! docker compose version &> /dev/null 2>&1; then
    COMPOSE_CMD="docker-compose"
fi

$COMPOSE_CMD down

echo "✅ Services stopped"
echo ""
echo "💡 To remove data volumes, run:"
echo "  $COMPOSE_CMD down -v"
