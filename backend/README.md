# Lynq Demo Backend

Express.js + TypeScript + MySQL backend for Lynq Demo.

## Setup

### Prerequisites

- Node.js 20 LTS
- MySQL 8.0+

### Installation

```bash
npm install
```

### Configuration

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

### Database Setup

Run the schema creation script:

```bash
mysql -u your_user -p your_database < src/db/schema.sql
```

Or manually execute the SQL in `src/db/schema.sql`.

### Development

```bash
npm run dev
```

Server will start on `http://localhost:3000`.

### Build

```bash
npm run build
```

### Production

```bash
npm start
```

## API Endpoints

### GET /health
Health check endpoint.

### GET /api/envs/list?userId=<uuid>
List all environments for a user.

### POST /api/envs/create
Create a new environment.

**Body:**
```json
{
  "userId": "uuid",
  "template": "siyuan" | "light-note"
}
```

### POST /api/envs/delete
Delete an environment.

**Body:**
```json
{
  "envId": "env_xxx",
  "userId": "uuid"
}
```

### POST /api/envs/bulkDelete
Delete all environments for a user.

**Body:**
```json
{
  "userId": "uuid"
}
```

## Docker

### Build

```bash
docker build -t lynq-demo-backend:latest .
```

### Run

```bash
docker run -p 3000:3000 --env-file .env lynq-demo-backend:latest
```

## License

MIT
