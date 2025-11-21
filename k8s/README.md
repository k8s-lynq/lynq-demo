# Kubernetes Deployment

This directory contains Kubernetes manifests for deploying Lynq Demo with MySQL database.

## Deployment Options

This project supports two deployment approaches:

### Option 1: Traditional Kubernetes Manifests (This Guide)

**Use when:**
- Deploying a single instance manually
- Learning Kubernetes basics
- Simple, straightforward setup
- Full control over individual resources

**What you'll deploy:**
- Namespace, MySQL (PVC, Deployment, Service)
- Backend (ConfigMap, Secret, Deployment, Service)
- Frontend (Deployment, Service)
- Ingress

**Documentation:** Continue reading this file

### Option 2: LynqForm (Multi-tenant Template)

**Use when:**
- Deploying multiple isolated instances dynamically
- Database-driven provisioning via Lynq Operator
- Multi-tenant SaaS architecture
- Automatic instance lifecycle management

**What you'll deploy:**
- Single LynqForm template (defines all resources)
- MySQL separately (not managed by LynqForm)
- Instances created by inserting rows in Hub database

**Documentation:** See [LYNQFORM_README.md](./LYNQFORM_README.md)

---

## Prerequisites (Traditional Manifests)

- Kubernetes cluster (v1.24+)
- kubectl configured
- Docker images built and pushed to a registry (or use local images)
- Storage provisioner available (for PersistentVolumeClaim)

## Files

### MySQL Resources
- `mysql-secret.yaml` - MySQL root and user credentials
- `mysql-configmap.yaml` - Database initialization SQL script
- `mysql-pvc.yaml` - Persistent volume claim for MySQL data
- `mysql-deployment.yaml` - MySQL deployment
- `mysql-service.yaml` - MySQL service

### Backend Resources
- `backend-configmap.yaml` - Backend configuration
- `backend-secret.yaml` - Backend DB connection credentials
- `backend-deployment.yaml` - Backend deployment
- `backend-service.yaml` - Backend service

### Frontend Resources
- `frontend-deployment.yaml` - Frontend deployment
- `frontend-service.yaml` - Frontend service

### Common Resources
- `namespace.yaml` - Creates the lynq-demo namespace
- `ingress.yaml` - Ingress configuration

## Deployment Steps

### 1. Build and Push Docker Images

```bash
# Backend
cd backend
docker build -t your-registry/lynq-demo-backend:latest .
docker push your-registry/lynq-demo-backend:latest

# Frontend
cd ../frontend
docker build -t your-registry/lynq-demo-frontend:latest .
docker push your-registry/lynq-demo-frontend:latest
```

**For local development (without registry):**
```bash
# If using minikube or kind
eval $(minikube docker-env)  # or: eval $(kind get kubeconfig)
docker build -t lynq-demo-backend:latest ./backend
docker build -t lynq-demo-frontend:latest ./frontend
```

### 2. Update Image References (if using registry)

Edit the deployment files to use your registry:
- `backend-deployment.yaml`: Update `image: lynq-demo-backend:latest`
- `frontend-deployment.yaml`: Update `image: lynq-demo-frontend:latest`

### 3. Configure MySQL Credentials (Optional)

By default, MySQL uses these credentials:
- Root password: `rootpassword123`
- Database: `lynq_demo`
- User: `lynq_user`
- Password: `lynqpassword123`

To change them, edit:
- `mysql-secret.yaml` - MySQL credentials
- `backend-secret.yaml` - Backend DB connection (must match MySQL user/password)

### 4. Configure Storage Class (if needed)

If your cluster doesn't have a `standard` storage class, edit `mysql-pvc.yaml`:
```yaml
storageClassName: your-storage-class-name
```

Check available storage classes:
```bash
kubectl get storageclass
```

### 5. Configure Environment Variables

Edit `backend-configmap.yaml` to adjust settings:
- `AVAILABLE_CREATION_ENV_COUNT` - User environment limit (0 = unlimited)
- `GLOBAL_ENV_LIMITS` - Global environment limit (0 = unlimited)
- `ENV_TTL_MINUTES` - Environment TTL in minutes (default: 30)
- `CORS_ORIGIN` - Frontend URL for CORS

### 6. Deploy to Kubernetes

Deploy all resources in the correct order:

```bash
# 1. Create namespace
kubectl apply -f namespace.yaml

# 2. Deploy MySQL (with init script)
kubectl apply -f mysql-secret.yaml
kubectl apply -f mysql-configmap.yaml
kubectl apply -f mysql-pvc.yaml
kubectl apply -f mysql-deployment.yaml
kubectl apply -f mysql-service.yaml

# Wait for MySQL to be ready
kubectl wait --for=condition=ready pod -l app=mysql -n lynq-demo --timeout=300s

# 3. Deploy Backend
kubectl apply -f backend-configmap.yaml
kubectl apply -f backend-secret.yaml
kubectl apply -f backend-deployment.yaml
kubectl apply -f backend-service.yaml

# Wait for backend to be ready
kubectl wait --for=condition=ready pod -l app=backend -n lynq-demo --timeout=180s

# 4. Deploy Frontend
kubectl apply -f frontend-deployment.yaml
kubectl apply -f frontend-service.yaml

# 5. Deploy Ingress
kubectl apply -f ingress.yaml
```

**Or apply all at once (after MySQL is ready):**
```bash
kubectl apply -f .
```

### 7. Verify Deployment

```bash
# Check all pods are running
kubectl get pods -n lynq-demo

# Expected output:
# NAME                        READY   STATUS    RESTARTS   AGE
# mysql-xxxxxxxxx-xxxxx       1/1     Running   0          5m
# backend-xxxxxxxx-xxxxx      1/1     Running   0          3m
# backend-xxxxxxxx-xxxxx      1/1     Running   0          3m
# frontend-xxxxxxxx-xxxxx     1/1     Running   0          2m
# frontend-xxxxxxxx-xxxxx     1/1     Running   0          2m

# Check services
kubectl get svc -n lynq-demo

# Check ingress
kubectl get ingress -n lynq-demo

# Check MySQL initialization
kubectl logs -n lynq-demo -l app=mysql | grep "MySQL init process done"
```

### 8. Access the Application

Get the ingress IP or hostname:
```bash
kubectl get ingress -n lynq-demo
```

If using LoadBalancer or NodePort:
```bash
# Get frontend service URL
kubectl get svc frontend-service -n lynq-demo

# For minikube
minikube service frontend-service -n lynq-demo
```

## Database Initialization

The database is automatically initialized on first startup using the init script in `mysql-configmap.yaml`:
- Creates `lynq_demo` database
- Creates `environments` table with indexes
- Grants privileges to `lynq_user`

**Manual verification:**
```bash
# Connect to MySQL pod
kubectl exec -it -n lynq-demo $(kubectl get pod -n lynq-demo -l app=mysql -o jsonpath='{.items[0].metadata.name}') -- mysql -u lynq_user -plynqpassword123 lynq_demo

# Check tables
SHOW TABLES;
DESCRIBE environments;

# Exit
exit;
```

## Scaling

Scale the deployments:

```bash
# Scale backend
kubectl scale deployment backend -n lynq-demo --replicas=3

# Scale frontend
kubectl scale deployment frontend -n lynq-demo --replicas=3
```

## Updates

Update deployments:

```bash
# Update backend
kubectl set image deployment/backend backend=your-registry/lynq-demo-backend:v2 -n lynq-demo

# Update frontend
kubectl set image deployment/frontend frontend=your-registry/lynq-demo-frontend:v2 -n lynq-demo

# Rollout restart (without changing image)
kubectl rollout restart deployment/backend -n lynq-demo
kubectl rollout restart deployment/frontend -n lynq-demo
```

## Troubleshooting

### MySQL not starting

```bash
# Check logs
kubectl logs -n lynq-demo -l app=mysql

# Check PVC status
kubectl get pvc -n lynq-demo

# Check storage class
kubectl get storageclass
```

Common issues:
- PVC stuck in "Pending": No storage provisioner available
- Init script errors: Check ConfigMap syntax

### Backend can't connect to MySQL

```bash
# Check backend logs
kubectl logs -n lynq-demo -l app=backend

# Test MySQL connectivity from backend pod
kubectl exec -it -n lynq-demo $(kubectl get pod -n lynq-demo -l app=backend -o jsonpath='{.items[0].metadata.name}') -- sh
# Inside pod:
nc -zv mysql-service 3306
```

Check:
1. MySQL service is running
2. Backend secret has correct credentials
3. MySQL user has proper grants

### Frontend shows API errors

```bash
# Check ingress configuration
kubectl describe ingress -n lynq-demo lynq-demo-ingress

# Check backend service
kubectl get svc -n lynq-demo backend-service

# Check CORS settings
kubectl get configmap -n lynq-demo backend-config -o yaml
```

### Reset Database

If you need to reset the database:

```bash
# Delete MySQL pod (PVC persists data)
kubectl delete pod -n lynq-demo -l app=mysql

# To completely reset (WARNING: deletes all data)
kubectl delete pvc mysql-pvc -n lynq-demo
kubectl apply -f mysql-pvc.yaml
kubectl delete pod -n lynq-demo -l app=mysql
```

## Backup MySQL Data

```bash
# Backup database
kubectl exec -n lynq-demo $(kubectl get pod -n lynq-demo -l app=mysql -o jsonpath='{.items[0].metadata.name}') -- \
  mysqldump -u root -prootpassword123 lynq_demo > backup.sql

# Restore database
kubectl exec -i -n lynq-demo $(kubectl get pod -n lynq-demo -l app=mysql -o jsonpath='{.items[0].metadata.name}') -- \
  mysql -u root -prootpassword123 lynq_demo < backup.sql
```

## Monitoring

View logs in real-time:

```bash
# MySQL logs
kubectl logs -f -n lynq-demo -l app=mysql

# Backend logs
kubectl logs -f -n lynq-demo -l app=backend

# Frontend logs (nginx access logs)
kubectl logs -f -n lynq-demo -l app=frontend
```

## Cleanup

Remove all resources:

```bash
# Delete entire namespace (WARNING: deletes all data)
kubectl delete namespace lynq-demo

# Or delete resources individually
kubectl delete -f .
```

## Production Considerations

For production deployments:

1. **Security:**
   - Change default passwords in `mysql-secret.yaml` and `backend-secret.yaml`
   - Use TLS for ingress
   - Enable network policies
   - Use Pod Security Standards

2. **High Availability:**
   - Use MySQL StatefulSet instead of Deployment
   - Consider MySQL replication or managed database
   - Increase replica counts
   - Use Pod Disruption Budgets

3. **Persistence:**
   - Use reliable storage class (e.g., SSD)
   - Set up regular MySQL backups
   - Configure backup retention policy

4. **Monitoring:**
   - Add Prometheus metrics
   - Set up alerting
   - Configure log aggregation

5. **Resource Limits:**
   - Tune resource requests/limits based on load
   - Set up Horizontal Pod Autoscaler
   - Monitor resource usage
