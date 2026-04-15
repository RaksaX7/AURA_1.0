# 🚀 Project Launch Guide

Welcome to the **ADMS & HR Dashboard** project. Follow these steps to get both the Backend and Frontend servers running.

---

## 1. Prerequisites

- **Python 3.10+** (For the Backend)
- **Node.js 18+** (For the Frontend)
- **npm** or **pnpm**

---

## 2. Backend Setup (Django)

The backend handles the API, database, and real-time chat (WebSockets).

1.  **Open a terminal** and navigate to the backend directory:
    ```powershell
    cd d:\backup\5\CODE\ADMS
    ```
2.  **Activate Environment** (If applicable):
    ```powershell
    # Windows
    .\ADMS\env\Scripts\activate
    ```
3.  **Start the Server**:
    ```powershell
    python manage.py runserver
    ```
    *Note: The API will be available at `http://127.0.0.1:8000`.*

---

## 3. Frontend Setup (React/Vite)

The frontend is the modern dashboard used by Admins, HR, and Managers.

1.  **Open a second terminal** and navigate to the frontend directory:
    ```powershell
    cd d:\backup\5\CODE\hr
    ```
2.  **Start the Development Server**:
    ```powershell
    npm run dev
    ```
    *Note: The Dashboard will be available at `http://localhost:5327`.*

---

## 4. Troubleshooting

- **Database Locked**: Ensure no other Python scripts are accessing `db.sqlite3`.
- **WebSocket Error**: Ensure the backend server (`runserver`) is running first, as the frontend needs it for real-time chat.
