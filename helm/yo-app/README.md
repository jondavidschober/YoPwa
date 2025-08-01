# Yo App Helm Chart

This Helm chart deploys Yo App, a modern PWA application, on Kubernetes with SQLite persistence using a StatefulSet.

## Prerequisites

- Kubernetes 1.16+
- Helm 3.0+
- A StorageClass capable of provisioning PersistentVolumes

## Installing the Chart

To install the chart with the release name `my-yo-app`:

```bash
# First, build your Docker image
docker build -t yo-app:latest .

# Install the Helm chart
helm install my-yo-app ./helm/yo-app
```

To install with custom values:

```bash
helm install my-yo-app ./helm/yo-app -f my-values.yaml
```

## Uninstalling the Chart

To uninstall/delete the `my-yo-app` deployment:

```bash
helm uninstall my-yo-app
```

## Configuration

The following table lists the configurable parameters and their default values:

| Parameter                   | Description            | Default                                         |
| --------------------------- | ---------------------- | ----------------------------------------------- |
| `replicaCount`              | Number of replicas     | `1`                                             |
| `image.repository`          | Image repository       | `yo-app`                                        |
| `image.tag`                 | Image tag              | `latest`                                        |
| `image.pullPolicy`          | Image pull policy      | `IfNotPresent`                                  |
| `service.type`              | Service type           | `ClusterIP`                                     |
| `service.port`              | Service port           | `80`                                            |
| `service.targetPort`        | Target port            | `5000`                                          |
| `persistence.enabled`       | Enable persistence     | `true`                                          |
| `persistence.size`          | Persistent volume size | `1Gi`                                           |
| `persistence.storageClass`  | Storage class          | `""`                                            |
| `resources.limits.cpu`      | CPU limit              | `500m`                                          |
| `resources.limits.memory`   | Memory limit           | `512Mi`                                         |
| `resources.requests.cpu`    | CPU request            | `250m`                                          |
| `resources.requests.memory` | Memory request         | `256Mi`                                         |
| `env.NODE_ENV`              | Node environment       | `production`                                    |
| `env.SESSION_SECRET`        | Session secret         | `yo-super-secret-key-change-this-in-production` |

## Examples

### Basic Installation

```bash
helm install yo-app ./helm/yo-app
```

### Installation with Ingress

```yaml
# values.yaml
ingress:
  enabled: true
  className: nginx
  hosts:
    - host: yo-app.example.com
      paths:
        - path: /
          pathType: Prefix
```

```bash
helm install yo-app ./helm/yo-app -f values.yaml
```

### Installation with Custom Storage

```yaml
# values.yaml
persistence:
  enabled: true
  storageClass: "fast-ssd"
  size: 5Gi
```

### Installation with LoadBalancer

```yaml
# values.yaml
service:
  type: LoadBalancer
  port: 80
```

## Features

- **StatefulSet Deployment**: Ensures stable pod names and persistent storage
- **SQLite Persistence**: Data persists across pod restarts and updates
- **Health Checks**: Liveness and readiness probes configured
- **Security**: Runs as non-root user with security context
- **Configurable**: Extensive configuration options via values.yaml
- **Ingress Support**: Optional ingress configuration for external access

## Accessing the Application

After installation, follow the instructions in the NOTES.txt output or run:

```bash
# For ClusterIP service (default)
kubectl port-forward service/my-yo-app 8080:80

# Then visit http://localhost:8080
```

## Persistence

The chart creates a PersistentVolumeClaim that mounts to `/app/data` where the SQLite database is stored. This ensures that your data persists across pod restarts and updates.

To check the persistent volume:

```bash
kubectl get pvc
kubectl get pv
```

## Troubleshooting

### Check pod status

```bash
kubectl get pods -l app.kubernetes.io/name=yo-app
```

### View logs

```bash
kubectl logs -l app.kubernetes.io/name=yo-app -f
```

### Check StatefulSet

```bash
kubectl get statefulset
kubectl describe statefulset my-yo-app
```

### Check persistent volumes

```bash
kubectl get pvc
kubectl describe pvc data-my-yo-app-0
```
