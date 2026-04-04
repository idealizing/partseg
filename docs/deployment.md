# Deployment Guide

## Docker Deployment

### Quick Start

```bash
# Clone repository
git clone https://github.com/partsegment/partsegment.git
cd PartSegment/docker

# Configure environment
cp ../.env.example .env
# Edit .env with your settings

# Start services
docker-compose up -d
```

### Production Configuration

Edit `docker/docker-compose.yml`:

```yaml
services:
  backend:
    environment:
      - PARTSEGMENT_SAM3_CHECKPOINT=/models/sam3.pt
      - PARTSEGMENT_VLM_API_KEY=${VLM_API_KEY}
      - PARTSEGMENT_DEVICE=cuda
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: 1
              capabilities: [gpu]
```

### Build Custom Image

```bash
# Build backend
docker build -f docker/Dockerfile.backend -t partsegment-backend:custom .

# Build frontend
docker build -f docker/Dockerfile.frontend -t partsegment-frontend:custom .
```

## Manual Deployment

### Backend

```bash
# Install
pip install partsegment[api]

# Configure
export PARTSEGMENT_SAM3_CHECKPOINT=/path/to/sam3.pt
export PARTSEGMENT_VLM_API_KEY=your_key

# Run
partsegment-server --host 0.0.0.0 --port 8000
```

### Frontend

```bash
# Install
cd frontend
npm install

# Build
npm run build

# Serve (with nginx)
npm run preview
```

## Nginx Configuration

```nginx
server {
    listen 80;
    server_name example.com;

    # Frontend
    location / {
        root /var/www/partsegment/dist;
        try_files $uri $uri/ /index.html;
    }

    # API
    location /api/ {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## Systemd Service

Create `/etc/systemd/system/partsegment.service`:

```ini
[Unit]
Description=PartSegment API Server
After=network.target

[Service]
Type=simple
User=partsegment
WorkingDirectory=/opt/partsegment
Environment="PARTSEGMENT_SAM3_CHECKPOINT=/opt/models/sam3.pt"
Environment="PARTSEGMENT_VLM_API_KEY=your_key"
ExecStart=/opt/partsegment/venv/bin/partsegment-server
Restart=always

[Install]
WantedBy=multi-user.target
```

Enable and start:

```bash
sudo systemctl enable partsegment
sudo systemctl start partsegment
```

## GPU Support

### NVIDIA Docker

```bash
# Install nvidia-container-toolkit
sudo apt-get install -y nvidia-container-toolkit

# Configure Docker
sudo nvidia-ctk runtime configure --runtime=docker
sudo systemctl restart docker
```

### Verify GPU Access

```bash
docker run --gpus all nvidia/cuda:12.1-base nvidia-smi
```

## Monitoring

### Health Checks

```bash
# Check API health
curl http://localhost:8000/api/v1/health

# Check GPU
nvidia-smi
```

### Logs

```bash
# Docker logs
docker-compose logs -f backend

# Systemd logs
journalctl -u partsegment -f
```

## Scaling

### Horizontal Scaling

Use a load balancer (nginx/HAProxy) with multiple backend instances:

```nginx
upstream backend {
    server backend1:8000;
    server backend2:8000;
    server backend3:8000;
}

server {
    location /api/ {
        proxy_pass http://backend;
    }
}
```

### Queue-Based Processing

For high throughput, consider adding a task queue (Redis/Celery) for async processing.
