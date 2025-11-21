#!/bin/bash

set -e

echo "🚀 Deploying Lynq Demo to Kubernetes..."
echo ""

# Check if kubectl is available
if ! command -v kubectl &> /dev/null; then
    echo "❌ kubectl is not installed"
    exit 1
fi

NAMESPACE="lynq-demo"

# 1. Create namespace
echo "📦 Creating namespace..."
kubectl apply -f namespace.yaml

# 2. Deploy MySQL
echo "🗄️  Deploying MySQL..."
kubectl apply -f mysql-secret.yaml
kubectl apply -f mysql-configmap.yaml
kubectl apply -f mysql-pvc.yaml
kubectl apply -f mysql-deployment.yaml
kubectl apply -f mysql-service.yaml

echo "⏳ Waiting for MySQL to be ready (timeout: 5 minutes)..."
kubectl wait --for=condition=ready pod -l app=mysql -n $NAMESPACE --timeout=300s || {
    echo "❌ MySQL failed to start"
    echo "Check logs with: kubectl logs -n $NAMESPACE -l app=mysql"
    exit 1
}
echo "✅ MySQL is ready"

# 3. Deploy Backend
echo "🔧 Deploying Backend..."
kubectl apply -f backend-configmap.yaml
kubectl apply -f backend-secret.yaml
kubectl apply -f backend-deployment.yaml
kubectl apply -f backend-service.yaml

echo "⏳ Waiting for Backend to be ready (timeout: 3 minutes)..."
kubectl wait --for=condition=ready pod -l app=backend -n $NAMESPACE --timeout=180s || {
    echo "❌ Backend failed to start"
    echo "Check logs with: kubectl logs -n $NAMESPACE -l app=backend"
    exit 1
}
echo "✅ Backend is ready"

# 4. Deploy Frontend
echo "🎨 Deploying Frontend..."
kubectl apply -f frontend-deployment.yaml
kubectl apply -f frontend-service.yaml

echo "⏳ Waiting for Frontend to be ready (timeout: 2 minutes)..."
kubectl wait --for=condition=ready pod -l app=frontend -n $NAMESPACE --timeout=120s || {
    echo "❌ Frontend failed to start"
    echo "Check logs with: kubectl logs -n $NAMESPACE -l app=frontend"
    exit 1
}
echo "✅ Frontend is ready"

# 5. Deploy Ingress
echo "🌐 Deploying Ingress..."
kubectl apply -f ingress.yaml

echo ""
echo "✅ Deployment complete!"
echo ""
echo "📊 Status:"
kubectl get pods -n $NAMESPACE
echo ""
kubectl get svc -n $NAMESPACE
echo ""
kubectl get ingress -n $NAMESPACE
echo ""
echo "🔍 To check logs:"
echo "  MySQL:    kubectl logs -f -n $NAMESPACE -l app=mysql"
echo "  Backend:  kubectl logs -f -n $NAMESPACE -l app=backend"
echo "  Frontend: kubectl logs -f -n $NAMESPACE -l app=frontend"
echo ""
echo "🗑️  To cleanup:"
echo "  kubectl delete namespace $NAMESPACE"
