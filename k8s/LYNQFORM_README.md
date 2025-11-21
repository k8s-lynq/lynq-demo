# LynqForm Deployment

This directory contains a unified LynqForm template (`lynq-demo.lynqform.yaml`) that deploys both frontend and backend as a single multi-tenant application using the Lynq Operator.

## Prerequisites

1. **Lynq Operator** installed in your cluster
   - See https://lynq.sh/quickstart for installation instructions

2. **MySQL Database** (not included in LynqForm)
   - Deploy MySQL separately using traditional manifests
   - MySQL should be accessible from all tenant namespaces
   - Recommended: Deploy in `lynq-demo` namespace with service name `mysql-service`

3. **Container Images** pushed to a registry
   ```bash
   # Build and push images
   docker build -t your-registry/lynq-demo-backend:latest ./backend
   docker build -t your-registry/lynq-demo-frontend:latest ./frontend
   docker push your-registry/lynq-demo-backend:latest
   docker push your-registry/lynq-demo-frontend:latest
   ```

4. **Ingress Controller** (nginx-ingress)
5. **Cert-Manager** for TLS certificates

## Template Structure

The LynqForm creates isolated resources for each instance:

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

## Template Variables

The LynqForm uses Go templates with the following variables:

### Required Variables
- `.uid` - Unique identifier for each instance
- `.nodeUrl` - Full domain for the instance (e.g., `demo1.lynq.sh`)

### Optional Variables (with defaults)
- `.backendImage` - Backend container image (default: `lynq-demo-backend:latest`)
- `.frontendImage` - Frontend container image (default: `lynq-demo-frontend:latest`)
- `.backendReplicas` - Initial backend replicas (default: 2)
- `.frontendReplicas` - Initial frontend replicas (default: 2)
- `.backendMinReplicas` - Backend HPA min (default: 2)
- `.backendMaxReplicas` - Backend HPA max (default: 10)
- `.frontendMinReplicas` - Frontend HPA min (default: 2)
- `.frontendMaxReplicas` - Frontend HPA max (default: 10)
- `.dbHost` - MySQL host (default: `mysql-service.lynq-demo`)
- `.dbUser` - MySQL user (default: `lynq_user`)
- `.dbPassword` - MySQL password (default: `lynqpassword123`)
- `.dbName` - MySQL database (default: `lynq_demo`)
- `.maxEnvCount` - Per-user environment limit (default: 0 = unlimited)
- `.globalEnvLimits` - Global environment limit (default: 0 = unlimited)
- `.envTtlMinutes` - Environment TTL (default: 30)
- `.enableExitIntercept` - Enable exit interceptor (default: false)

## Deployment Steps

### 1. Deploy MySQL (Traditional Manifests)

```bash
# Deploy MySQL resources
kubectl apply -f namespace.yaml
kubectl apply -f mysql-secret.yaml
kubectl apply -f mysql-configmap.yaml
kubectl apply -f mysql-pvc.yaml
kubectl apply -f mysql-deployment.yaml
kubectl apply -f mysql-service.yaml

# Wait for MySQL to be ready
kubectl wait --for=condition=ready pod -l app=mysql -n lynq-demo --timeout=300s
```

### 2. Deploy LynqForm Template

```bash
# Deploy the LynqForm template
kubectl apply -f lynq-demo.lynqform.yaml

# Verify template is registered
kubectl get lynqforms -n lynq-templates
```

### 3. Create Instance via Lynq Hub

The LynqForm is deployed by the Lynq Operator when a new row is added to the Hub database with `template_id = lynq-demo`.

**Example Hub Row:**
```sql
INSERT INTO nodes (uid, node_url, template_id, status)
VALUES ('demo-001', 'demo1.lynq.sh', 'lynq-demo', 'active');
```

The operator will automatically:
1. Create namespace `lynq-demo-demo-001`
2. Deploy ConfigMap, Secret, Deployments, Services, Ingress
3. Configure HPA for auto-scaling
4. Set up TLS with cert-manager

### 4. Verify Deployment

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

## Configuration Overrides

To override default values, update the Hub database row:

```sql
-- Custom backend image and replicas
UPDATE nodes
SET config_json = JSON_OBJECT(
    'backendImage', 'my-registry/lynq-demo-backend:v2.0',
    'backendReplicas', 5,
    'dbHost', 'custom-mysql.database',
    'maxEnvCount', 10
)
WHERE uid = 'demo-001';
```

## Resource Dependencies

The LynqForm defines a DAG (Directed Acyclic Graph) of dependencies:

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

This ensures resources are created in the correct order.

## Scaling

### Manual Scaling

```bash
# Scale deployments
kubectl scale deployment backend -n lynq-demo-<uid> --replicas=5
kubectl scale deployment frontend -n lynq-demo-<uid> --replicas=3
```

### Auto-Scaling

HPA automatically scales based on CPU/Memory utilization:
- **Backend**: 2-10 replicas, target 70% CPU, 80% memory
- **Frontend**: 2-10 replicas, target 70% CPU, 80% memory

**Note:** HPA may override manual scaling decisions. Use `ignoreFields: ["$.spec.replicas"]` to prevent conflicts.

## Troubleshooting

### Instance not creating

```bash
# Check Lynq Operator logs
kubectl logs -n lynq-operator -l app=lynq-operator

# Check LynqForm status
kubectl describe lynqform lynq-demo -n lynq-templates

# Check Hub database connectivity
kubectl exec -it -n lynq-operator <operator-pod> -- lynqctl hub test
```

### Backend can't connect to MySQL

```bash
# Verify MySQL service is accessible
kubectl run -it --rm debug --image=mysql:8.0 --restart=Never -- \
  mysql -h mysql-service.lynq-demo -u lynq_user -p

# Check backend secret
kubectl get secret backend-secret -n lynq-demo-<uid> -o yaml
```

### Ingress not working

```bash
# Check ingress status
kubectl describe ingress lynq-demo-ingress -n lynq-demo-<uid>

# Check cert-manager certificate
kubectl get certificate -n lynq-demo-<uid>

# Check nginx ingress logs
kubectl logs -n ingress-nginx -l app.kubernetes.io/name=ingress-nginx
```

## Cleanup

### Delete Single Instance

Update Hub database to mark instance as inactive:

```sql
UPDATE nodes SET status = 'inactive' WHERE uid = 'demo-001';
```

Lynq Operator will automatically delete all resources in `lynq-demo-demo-001` namespace.

### Delete Template

```bash
# Remove LynqForm template
kubectl delete lynqform lynq-demo -n lynq-templates

# Note: Existing instances continue running until marked inactive
```

## Production Considerations

1. **Database Access**
   - Use dedicated MySQL instance per environment (dev/staging/prod)
   - Configure network policies for database access
   - Use strong passwords (not default values)

2. **Security**
   - Enable Pod Security Standards
   - Use separate service accounts per instance
   - Implement network policies between tenants
   - Rotate secrets regularly

3. **Resource Limits**
   - Adjust HPA min/max based on expected load
   - Set appropriate resource requests/limits
   - Monitor resource usage and adjust

4. **High Availability**
   - Run multiple replicas (min 2)
   - Use pod anti-affinity rules
   - Configure pod disruption budgets

5. **Monitoring**
   - Add Prometheus metrics endpoints
   - Configure alerting rules
   - Set up log aggregation (e.g., ELK, Loki)

## Migration from Traditional Manifests

If migrating from existing K8s manifests:

1. Keep MySQL deployment as-is (not included in LynqForm)
2. Deploy LynqForm template
3. Create Hub database entry for each existing instance
4. Let Lynq Operator reconcile resources
5. Delete old manifests after verification

## References

- Lynq Documentation: https://lynq.sh/
- Lynq Templates Guide: https://lynq.sh/templates
- Lynq API Reference: https://lynq.sh/api
- GitHub Repository: https://github.com/k8s-lynq/lynq
