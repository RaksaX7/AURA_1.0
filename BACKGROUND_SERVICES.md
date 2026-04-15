# 🤖 Background Services & Automation

This project includes a dedicated automation engine used to handle time-sensitive tasks that don't require human interaction.

---

## 1. How to Run the Scheduler (The "Second Source")

The scheduler should be run in its own terminal window. It remains active and triggers tasks at specific times.

1.  **Open a new terminal** in the backend directory:
    ```powershell
    cd d:\backup\5\CODE\ADMS
    ```
2.  **Run the command**:
    ```powershell
    python manage.py run_scheduler
    ```

---

## 2. Automated Tasks List

| Task | Schedule | Purpose |
| :--- | :--- | :--- |
| **Mark Absent** | 23:59 Daily | Automatically marks employees as "Absent" if they failed to check in today. |
| **Late Warning** | 11:00 AM | Sends a notification to employees who haven't checked in by morning. |
| **Check-out Warning** | 05:30 PM | Reminds employees to check out before leaving. |
| **Holiday Reminders** | 08:00 AM | Sends alerts 2 and 3 days before an upcoming holiday. |

---

## 3. Configuration

You can enable or disable automatic notifications from the **System Settings** page in the Manager or HR dashboard.

---

## 4. Why use a separate source?
Running the scheduler separately ensures that automated tasks don't slow down the main API server and allows for better monitoring of background logs.
