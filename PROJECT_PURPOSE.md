# 🏗️ System Purpose & Architecture

This document outlines the purpose, process, and architectural flow of the ADMS (Attendance & Dashboard Management System).

---

## 1. System Purpose
The system is designed to provide a high-fidelity, real-time solution for:
-   **Attendance Management**: QR-based check-in/out and automated absenteeism tracking.
-   **Role-Based Access**: Specialized portals for Admins, HR Managers, and Department Managers.
-   **Collaboration**: A global real-time chat system for internal communication.
-   **Analytics**: Data-driven insights into employee performance and attendance trends.

---

## 2. Core Process Flow
1.  **Identity**: Employee generates a secure QR code on their dashboard.
2.  **Verification**: The QR session is scanned and validated by the backend.
3.  **Persistence**: Attendance data is logged and synced with the SQLite database.
4.  **Automation**: The Scheduler performs nightly audits to mark absences.
5.  **Synchronization**: The React frontend uses WebSockets (via Daphne) to provide real-time notification and chat updates.

---

## 3. System Diagram (Mermaid)

Copy the code block below and paste it into the [Mermaid Live Editor](https://mermaid.live/) to generate your system diagram.

```mermaid
graph TD
    subgraph "Frontend (React + Vite)"
        User["Employee Dashboard"]
        Manager["Manager/HR Portal"]
        Admin["System Admin Panel"]
    end

    subgraph "Backend (Django + Channels)"
        API["REST API (DRF)"]
        WS["WebSocket (Daphne)"]
        Sch["Background Scheduler"]
    end

    subgraph "Data Layer"
        DB[("SQLite Database")]
    end

    %% Flow Relationships
    User -- "1. Scans QR" --> API
    API -- "2. Validates" --> DB
    DB -- "3. Sync" --> API
    API -- "4. Returns Result" --> User
    
    Sch -- "Audit Tasks" --> DB
    DB -- "Trigger Notification" --> WS
    WS -- "Real-time Update" --> Manager
    WS -- "Global Chat" --> User
    
    Manager -- "Reports & Analytics" --> API
    Admin -- "System Config" --> API
```

---

## 4. Technology Stack
-   **Core**: Python (Django), Typescript (React).
-   **Styling**: Vanilla CSS with modern HSL variables.
-   **Database**: SQLite with WAL mode enabled for concurrency.
-   **Communication**: Axios for REST, native WebSockets for Chat.
