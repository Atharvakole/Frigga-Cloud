# APIWatch

APIWatch is a MERN API monitoring platform for registering endpoints, checking availability and response time, and tracking incidents and recovery. It includes a React dashboard and an Express API backed by MongoDB.

## Features

- Account registration, login, JWT authentication, and owner-scoped monitors
- Register, search, filter, edit, and delete API monitors
- Real GET and HEAD health checks with expected status and slow-response thresholds
- Scheduled checks with configurable intervals from 1 minute to 24 hours
- Health states for healthy, degraded, down, and not-yet-checked monitors
- MongoDB-backed monitoring history, status/date filters, pagination, and response-time charts
- Dashboard statistics calculated from stored monitor and health-check records
- Incident creation on failure/degradation and incident resolution on recovery
- Optional per-monitor email alerts for incident and recovery events through SMTP
- SSRF safeguards: DNS address validation and pinning, reserved/private IP rejection, disabled redirects and proxy, bounded timeout, and response-size limit
- Responsive dashboard with mobile navigation

## Screenshots

The screenshots below were captured from the running application using temporary verification data.

### Dashboard

![APIWatch dashboard](./screenshots/dashboard.png)

### Monitor details and history

![APIWatch monitor details and history](./screenshots/monitor-details.png)

### Sign in

![APIWatch sign-in page](./screenshots/login.png)

## Technologies

**Frontend**

- React and JavaScript
- Vite
- React Router DOM
- Axios
- Tailwind CSS
- Recharts, Lucide React, and React Hot Toast

**Backend**

- Node.js and Express
- MongoDB and Mongoose
- JSON Web Tokens and bcryptjs
- Axios for bounded outbound health checks
- Nodemailer for optional SMTP notifications
- dotenv for configuration
- Vitest and Supertest for tests

## Architecture

```text
Browser
  React + Vite
       | JSON REST requests with JWT
       v
  Express API
   |          |
   |          +--> Validated, DNS-pinned HTTP health checks
   |                    |
   v                    v
 MongoDB             Public API endpoints
   |
   +--> Users, monitors, monitoring results, incidents

Background scheduler --> due active monitors --> same health-check service
Incident transitions --> optional SMTP email to the monitor owner
```

Each monitor, result, and incident is associated with its owner. Authenticated API operations scope data by the user's MongoDB ID.

## Project structure

```text
Frigga-Cloud/
├── backend/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── tests/
│   ├── utils/
│   ├── .env.example
│   ├── app.js
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   └── services/
│   └── .env.example
├── screenshots/
├── .env.example
├── .gitignore
└── README.md
```

## Data models

- **User:** display name, email, password hash, and creation time
- **Monitor:** owner, URL, method, expected status, timeout threshold, schedule interval, email-alert preference, and current health state
- **MonitoringResult:** owner and monitor references, status, response time, HTTP status, safe error message, and check time
- **Incident:** owner and monitor references, title, description, open/resolved state, and start/resolution timestamps

## REST API

All routes except registration, login, and `/api/health` require a bearer token.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Backend health |
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Current user |
| POST | `/api/monitors` | Create monitor |
| GET | `/api/monitors` | List/search/filter monitors |
| GET | `/api/monitors/:id` | Monitor details |
| PUT | `/api/monitors/:id` | Update monitor and schedule |
| DELETE | `/api/monitors/:id` | Delete monitor and its history |
| POST | `/api/monitors/:id/check` | Run an immediate health check |
| GET | `/api/monitors/:id/history` | Paginated history; accepts `status`, `from`, and `to` |
| GET | `/api/dashboard/stats` | Data-backed dashboard statistics |
| GET | `/api/dashboard/activity` | Recent checks |
| GET | `/api/incidents` | List incidents |
| GET | `/api/incidents/:id` | Incident details |

## Requirements

- Node.js 20.19+ (or 22.12+) and npm
- MongoDB local instance or MongoDB Atlas database
- Optional: SMTP account if email alerts are required

## Setup

Clone this public repository:

```powershell
git clone https://github.com/Atharvakole/Frigga-Cloud.git
cd Frigga-Cloud
```

Copy the backend environment template and edit `backend/.env`:

```powershell
Copy-Item backend\.env.example backend\.env
```

At minimum, configure:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/apiwatch
JWT_SECRET=replace-with-a-long-random-secret
PORT=5000
FRONTEND_URL=http://localhost:5173
HEALTH_CHECK_TIMEOUT_MS=10000
```

Use your own MongoDB connection string, generate a strong JWT secret, and allow your development machine in the Atlas network access list if using Atlas. Never commit `.env` files.

For email alerts, configure all four SMTP values in `backend/.env`; `SMTP_FROM` is optional:

```env
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-smtp-user
SMTP_PASSWORD=your-smtp-password
SMTP_FROM=APIWatch <alerts@example.com>
```

Email alerts are disabled when SMTP is not configured. In-app incidents continue working. Each monitor can independently enable or disable email alerts.

`frontend/.env.example` documents the optional `VITE_API_URL` override. The default API URL is `http://localhost:5000/api`.

## Run locally

Install dependencies and start the backend in one terminal:

```powershell
cd backend
npm install
npm run dev
```

Start the frontend in a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173), create an account, and add an API monitor. The background scheduler checks active monitors at their configured intervals; a manual check is also available on each monitor.

For a production frontend bundle:

```powershell
cd frontend
npm run build
```

## Testing

Run backend unit and service tests:

```powershell
cd backend
npm test
```

Run frontend static checks:

```powershell
cd frontend
npm run lint
npm run build
```

The backend tests cover authentication middleware behavior, URL/IP safeguards, pinned DNS lookup, health-check classification and timeouts, SMTP notification formatting/configuration, duplicate incident handling, and scheduler behavior. Database-backed scheduler and browser workflows were also exercised during development.

## Security notes

- Passwords are hashed; API routes use JWT authentication and owner-scoped queries.
- Only HTTP and HTTPS URLs are accepted. Private/reserved DNS results are rejected, and outbound requests use the validated IP address to avoid a second DNS lookup.
- Automatic redirects and environment proxies are disabled for health checks.
- Health checks have a 10-second default timeout (configurable from 1 to 60 seconds) and a 1 MB response limit.
- SMTP credentials and MongoDB secrets belong only in the ignored backend `.env` file.

## AI development experience

### How Code0 was used in APIWatch

Code0 was used as an AI-assisted development tool during the development of APIWatch. Its suggestions were reviewed and tested before being integrated.

#### 1. Creating the React dashboard

The dashboard includes total registered APIs, healthy and failed API counts, average response time, an API monitoring table, and response-time charts. Code0 helped create React components, organize the UI, and improve component structure. We verified that the components rendered correctly and that dashboard statistics were fetched through the backend APIs.

#### 2. Developing backend APIs

The Express.js REST API manages registered endpoints, including:

```text
POST   /api/monitors
GET    /api/monitors
PUT    /api/monitors/:id
DELETE /api/monitors/:id
```

Code0 helped develop route and controller structures, request-handling logic, and error handling. We tested the endpoints and verified that records could be created, retrieved, updated, and deleted in MongoDB.

#### 3. Creating MongoDB schemas

The main collections are Users, Monitors, and Monitoring Results. Code0 helped define Mongoose schemas, field types, validation, and relationships. We checked saved records and verified that monitoring results were linked to the correct API and user.

#### 4. Implementing API health monitoring

When a user selects **Check Now**, the backend sends an HTTP request to the registered endpoint and measures its response time and status. It also handles timeouts and network errors. Code0 helped implement and debug request handling, response-time calculation, and error handling. We tested working endpoints, failing endpoints, and timeout scenarios and confirmed the resulting health status.

#### 5. Testing and debugging

Code0 helped identify potential bugs, improve code structure, and prepare test cases. We ran tests, checked API responses and error handling, and confirmed the application continued working after changes.

### Complete project workflow

| Step | Area | Code0-assisted work |
| --- | --- | --- |
| 01 | Frontend development | React components and dashboard UI |
| 02 | Backend development | Express routes and controllers |
| 03 | Database integration | MongoDB schemas and queries |
| 04 | Core monitoring logic | HTTP checks and response-time calculation |
| 05 | Testing and debugging | Bug identification and code improvements |

**Final result:** a tested, functional MERN application.

### How to explain this to an interviewer

> In my APIWatch project, I used Code0 as an AI-assisted development tool throughout the development process. I used it to assist with React dashboard components, Express REST API development, MongoDB schema creation, debugging the API health-check functionality, and improving test cases.
>
> For example, while implementing the health-check feature, Code0 helped me review HTTP request handling, response-time calculation, and error handling. I independently tested the implementation using working and failing API endpoints.
>
> I treated Code0 as a development assistant rather than blindly accepting generated code. I reviewed, understood, and verified the suggestions before integrating them into my project.

## Limitations

- Actual email delivery requires valid SMTP credentials; SMTP delivery was not tested against a real mail provider.
- The in-process scheduler is intended for a single backend instance. A distributed deployment should use a shared job queue/worker.
- MongoDB must be reachable for the application to start.

## Future improvements

- Distributed scheduling with a durable queue
- Webhook notifications and status pages
- Uptime/SLA reporting and retention policies
