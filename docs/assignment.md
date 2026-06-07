# Senior Candidate Technical Assignment

## Real-Time Incident Monitoring & Event Correlation Dashboard

**Stack:** Kafka • Redis • React / Angular • Backend API • Docker Compose

| Item | Details |
|------|---------|
| **Assignment Duration** | 7 days |
| **Target Level** | Senior Software Engineer |
| **Primary Skills Evaluated** | Backend architecture, Kafka event processing, Redis state/cache design, React UI or Angular, real-time data handling, DevOps readiness |
| **Delivery Format** | Git repository, README, Docker Compose, API documentation, screenshots or demo video |

---

## 1. Project Objective

The purpose of this assignment is to evaluate senior-level engineering capabilities through a small but production-minded real-time monitoring system. The candidate is expected to design and implement a system that consumes operational events from Kafka, manages live state and counters in Redis, exposes backend APIs, and visualizes the system state in a React dashboard.

- Backend design and maintainability
- Kafka producer/consumer implementation and event-processing discipline
- Redis usage for current state, counters, and cache strategy
- React dashboard quality, state management, and API integration
- Real-time update approach, error handling, documentation, and delivery quality

---

## 2. Business Scenario

An operations center receives continuous event, log, and incident messages from multiple services. The system must process these incoming events, maintain the latest service health state, provide aggregated dashboard data, and allow users to review and update incident statuses.

### Example Event Message

```json
{
  "eventId": "EVT-10001",
  "source": "ATS",
  "service": "route-service",
  "severity": "CRITICAL",
  "message": "Route locking failed",
  "status": "OPEN",
  "timestamp": "2026-06-01T10:15:00Z"
}
```

| Field | Description | Example |
|-------|-------------|---------|
| `eventId` | Unique event identifier | `EVT-10001` |
| `source` | Originating system or domain | `ATS` |
| `service` | Service/component name | `route-service` |
| `severity` | Event severity level | `INFO`, `WARNING`, `MAJOR`, `CRITICAL` |
| `message` | Human-readable event message | `Route locking failed` |
| `status` | Incident lifecycle status | `OPEN`, `ACKNOWLEDGED`, `RESOLVED` |
| `timestamp` | Event creation time in ISO format | `2026-06-01T10:15:00Z` |

---

## 3. Required Technology Stack

| Area | Requirement |
|------|-------------|
| **Backend** | .NET Core Web API, Node.js/NestJS, Java Spring Boot, Django |
| **Messaging** | Kafka |
| **Cache / State** | Redis |
| **Frontend** | React |
| **Containerization** | Docker / Docker Compose |

---

## 4. Functional Scope

### 4.1 Event Producer

The candidate must implement a simple event producer that publishes incident/event messages to Kafka.

- Publishes JSON event messages to a Kafka topic at configurable intervals.
- Generates different `source`, `service`, `severity`, and `status` values.
- Can run manually or automatically.
- Uses a consistent event schema.

> **Severity values:** `INFO`, `WARNING`, `MAJOR`, `CRITICAL`
> **Status values:** `OPEN`, `ACKNOWLEDGED`, `RESOLVED`

### 4.2 Kafka Consumer / Backend Processor

The backend must consume events from Kafka and process them into a queryable state.

- Consumes messages from the Kafka topic.
- Validates incoming event payloads.
- Stores events in memory or an optional database.
- Updates the latest service state in Redis.
- Maintains aggregated counters by severity/status.
- Handles invalid messages and processing errors gracefully.

**Suggested Redis keys:**

```
service:route-service:status
severity:CRITICAL:count
recent:events
```

### 4.3 REST API

The backend must expose the following APIs.

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/events` | `GET` | Returns event list. Must support filters such as severity, status, and source. |
| `/api/events/{eventId}` | `GET` | Returns event details by `eventId`. |
| `/api/dashboard/summary` | `GET` | Returns summary data such as total events, open events, critical events, and service statuses. |
| `/api/events/{eventId}/status` | `PUT` | Updates event status and reflects the change in Redis state/counters. |

**Example request:**

```
GET /api/events?severity=CRITICAL&status=OPEN&source=ATS
```

**Example summary response:**

```json
{
  "totalEvents": 1250,
  "openEvents": 42,
  "criticalEvents": 8,
  "services": [
    {
      "name": "route-service",
      "status": "DEGRADED",
      "lastEventTime": "2026-06-01T10:15:00Z"
    }
  ]
}
```

### 4.4 React Dashboard

| Page | Expected Capabilities |
|------|-----------------------|
| **Dashboard Page** | Total event count, open event count, critical event count, service health summary, severity distribution chart, recent events list. |
| **Events Page** | Event table, severity/status/source filters, search, event detail modal/page, status update action. |
| **Service Status Page** | Current status per service, last event timestamp, latest severity, open incident count. |

### 4.5 Real-Time Behavior

The dashboard must update automatically when new events arrive. At minimum, polling is acceptable. WebSocket, SignalR, or Server-Sent Events are preferred and receive bonus points.

---

## 5. Expected Architecture

```
Event Producer
      |
      v
    Kafka
      |
      v
Backend Consumer / Processor
      |
      +---- Redis
      |
      +---- REST API
      |
      v
React Dashboard
```

---

## 6. Delivery Expectations

1. Git repository link
2. README file with clear setup instructions
3. Docker Compose setup for running the system locally
4. Short architecture explanation
5. API endpoint documentation
6. Short demo video or screenshots
7. Known limitations and improvement areas

---

## 7. Minimum Acceptance Criteria

| Criterion | Mandatory |
|-----------|-----------|
| Kafka producer is working | Yes |
| Kafka consumer is working | Yes |
| Redis is used meaningfully | Yes |
| React dashboard exists | Yes |
| REST API exists | Yes |
| Docker Compose exists | Yes |
| README is sufficient | Yes |
| Event filtering is available | Yes |
| Event status can be updated | Yes |

---

## 8. Scoring Rubric

> Total score: **100 points**. Bonus features can increase the practical evaluation score up to **120 points**.

| Category | Points | Evaluation Focus |
|----------|:------:|------------------|
| **Backend Architecture** | 20 | Clean architecture/layering, service/repository separation, validation, error handling, configuration management, logging, readability. |
| **Kafka Usage** | 15 | Producer, consumer, topic/config management, message validation, retry/error handling, consumer group awareness. |
| **Redis Usage** | 10 | State/cache usage, key design, aggregated counters, expiration/cleanup strategy, Redis error handling. |
| **REST API** | 10 | Required endpoints, filtering/search support, response models, API documentation, status update flow. |
| **React Frontend** | 15 | Clean UI layout, dashboard cards, event table with filters, service page, state management, API integration, UX details. |
| **Real-Time Behavior** | 10 | Auto-refresh, WebSocket/SignalR/SSE, efficient frontend updates, disconnect/reconnect handling. |
| **DevOps & Delivery** | 10 | Docker Compose, easy startup, environment variables, README, demo screenshots/video, seed/sample data. |
| **Senior-Level Bonus** | 10 | Tests, Swagger/OpenAPI, auth, observability, retry/circuit breaker, performance notes, architecture diagram, CI example. |

---

## 9. Detailed Score Breakdown

| Category | Criteria | Points |
|----------|----------|:------:|
| Backend Architecture | Clean architecture / layered structure | 5 |
| Backend Architecture | Proper service/repository separation | 4 |
| Backend Architecture | Error handling & validation | 4 |
| Backend Architecture | Config management | 3 |
| Backend Architecture | Logging | 2 |
| Backend Architecture | Code readability | 2 |
| Kafka Usage | Producer implementation | 3 |
| Kafka Usage | Consumer implementation | 4 |
| Kafka Usage | Topic/config management | 2 |
| Kafka Usage | Message validation | 2 |
| Kafka Usage | Retry/error handling | 2 |
| Kafka Usage | Consumer group awareness | 2 |
| Redis Usage | Redis used for current state/cache | 4 |
| Redis Usage | Meaningful key design | 2 |
| Redis Usage | Aggregated counters | 2 |
| Redis Usage | Expiration or cleanup strategy | 1 |
| Redis Usage | Redis error handling | 1 |
| REST API | Required endpoints implemented | 4 |
| REST API | Filtering/search support | 2 |
| REST API | Proper response models | 2 |
| REST API | API documentation | 1 |
| REST API | Status update flow | 1 |
| React Frontend | Clean UI layout | 3 |
| React Frontend | Dashboard summary cards | 2 |
| React Frontend | Event table with filters | 3 |
| React Frontend | Service status page | 2 |
| React Frontend | State management quality | 2 |
| React Frontend | API integration quality | 2 |
| React Frontend | UX details | 1 |
| Real-Time Behavior | Dashboard auto-refresh | 3 |
| Real-Time Behavior | WebSocket / SignalR / SSE | 4 |
| Real-Time Behavior | Efficient frontend updates | 2 |
| Real-Time Behavior | Graceful disconnect/reconnect handling | 1 |
| DevOps & Delivery | Docker Compose setup | 3 |
| DevOps & Delivery | Easy local startup | 2 |
| DevOps & Delivery | Environment variables | 1 |
| DevOps & Delivery | README quality | 2 |
| DevOps & Delivery | Demo screenshots/video | 1 |
| DevOps & Delivery | Seed/sample data | 1 |
| Senior-Level Bonus | Unit/integration tests | 2 |
| Senior-Level Bonus | OpenAPI/Swagger | 1 |
| Senior-Level Bonus | Authentication/authorization | 1 |
| Senior-Level Bonus | Observability: structured logs, metrics, traces | 2 |
| Senior-Level Bonus | Circuit breaker/retry policy | 1 |
| Senior-Level Bonus | Performance considerations | 1 |
| Senior-Level Bonus | Architecture diagram | 1 |
| Senior-Level Bonus | CI pipeline example | 1 |

---

## 10. Additional Bonus Features

| Bonus Feature | Extra Points |
|---------------|:------------:|
| WebSocket / SignalR live updates | +5 |
| PostgreSQL or MongoDB persistence | +5 |
| Swagger/OpenAPI | +3 |
| Unit test + integration test | +5 |
| React chart library with meaningful charts | +3 |
| Role-based login | +5 |
| OpenTelemetry / structured logging | +5 |
| Retry mechanism for Kafka consumer | +4 |
| Dead-letter topic usage | +5 |
| CI/CD pipeline example | +3 |
| Architecture diagram | +3 |
| Helm chart or Kubernetes manifest | +5 |

---

## 11. Candidate Assignment Message

> The following text can be sent directly to candidates.

Hello,

Thank you for your time during the interview. As a follow-up, we would like to share a short technical assignment with you.

The goal of this assignment is to build a small real-time incident monitoring platform using Kafka, Redis, React, and a backend technology of your choice.

You will have 7 days to complete the assignment.

**Project Summary**

Please build a system that receives incident/event messages through Kafka, processes them in the backend, stores current state and counters in Redis, and displays the results in a React dashboard.

The system should include:

- Kafka event producer
- Kafka consumer / backend processor
- Redis integration
- REST API
- React dashboard
- Docker Compose setup
- README with setup instructions

**Example Event**

```json
{
  "eventId": "EVT-10001",
  "source": "ATS",
  "service": "route-service",
  "severity": "CRITICAL",
  "message": "Route locking failed",
  "status": "OPEN",
  "timestamp": "2026-06-01T10:15:00Z"
}
```

**Required Features**

_Backend:_

- Consume events from Kafka
- Validate incoming messages
- Store current service status in Redis
- Provide REST API endpoints
- Support event filtering by severity, status, and source
- Allow updating event status

_Frontend:_

- Dashboard summary page
- Event list page with filters
- Service status page
- Event detail view
- Auto-refresh or real-time update

_Delivery:_

- Git repository
- Docker Compose setup
- README file
- API documentation
- Screenshots or short demo video

**Bonus Points**

Additional credit will be given for WebSocket/SignalR/SSE real-time updates, persistence, unit/integration tests, Swagger/OpenAPI, authentication/authorization, dead-letter topic, retry mechanism, observability/logging, CI pipeline, architecture diagram, and Kubernetes manifests or Helm chart.

Addition of AI skills will be bonus. (Chatbot, issue tracker etc.)

Please focus on code quality, architecture, maintainability, and clear documentation.

Best regards,
Atakan

---

## 12. Evaluator Notes

Recommended interpretation of the final score:

| Score Range | Interpretation |
|-------------|----------------|
| **70/100+** | Minimum acceptable completion. Candidate can deliver the core requirements. |
| **85/100+** | Strong senior signal. Candidate demonstrates architecture, reliability, and maintainability. |
| **95/100+** | Excellent candidate. Strong implementation plus meaningful bonus features and clear communication. |