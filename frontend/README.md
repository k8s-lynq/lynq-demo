# Lynq Demo Frontend

Vite + React + TypeScript + shadcn/ui frontend for Lynq Demo.

## Setup

### Prerequisites

- Node.js 20 LTS

### Installation

```bash
npm install
```

### Configuration

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Configure the API URL:
- `VITE_API_URL` - Backend API URL (default: http://localhost:3000)

### Development

```bash
npm run dev
```

Frontend will start on `http://localhost:5173`.

### Build

```bash
npm run build
```

### Preview

```bash
npm run preview
```

## Features

- User identification via localStorage UUID
- Environment creation with template selection
- Real-time environment status updates (polling)
- Environment deletion
- Exit interceptor for bulk environment cleanup
- Time remaining countdown for each environment

## Docker

### Build

```bash
docker build -t lynq-demo-frontend:latest .
```

### Run

```bash
docker run -p 80:80 lynq-demo-frontend:latest
```

## License

MIT
