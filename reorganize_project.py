import os
import shutil

# Paths
BASE_DIR = r"d:\backup\5\CODE\ADMS"
OLD_ROOT = os.path.join(BASE_DIR, "ADMS")
NEW_CORE = os.path.join(BASE_DIR, "core")
NEW_APPS = os.path.join(BASE_DIR, "apps")
NEW_SCRIPTS = os.path.join(BASE_DIR, "scripts")

# Categories
CORE_FILES = ["settings.py", "urls.py", "wsgi.py", "asgi.py", "routing.py", "__init__.py"]
ROOT_FILES = ["manage.py", "db.sqlite3", "db.sqlite3-shm", "db.sqlite3-wal", "django_error.log", "scheduler.py"]
APP_FOLDERS = ["accounts", "admin_api_nested", "admin_backend", "analytics", "chat", "manager_api", "settings_app", "system_admin", "templates"]

def move_safe(src, dst):
    if os.path.exists(src):
        try:
            if os.path.isdir(src):
                shutil.move(src, dst)
                print(f"✅ Moved Directory: {os.path.basename(src)} -> {dst}")
            else:
                shutil.move(src, dst)
                print(f"✅ Moved File: {os.path.basename(src)} -> {dst}")
        except Exception as e:
            print(f"❌ Error moving {src}: {e}")

def reorganize():
    print("--- 🏗️ Starting Structural Reorganization ---")
    
    # 1. Create target directories
    for d in [NEW_CORE, NEW_APPS, NEW_SCRIPTS]:
        if not os.path.exists(d):
            os.makedirs(d)
            print(f"📁 Created: {d}")

    # 2. Move Apps
    for app in APP_FOLDERS:
        src = os.path.join(OLD_ROOT, app)
        dst = os.path.join(NEW_APPS, app)
        move_safe(src, dst)

    # 3. Move Core Config
    for f in CORE_FILES:
        src = os.path.join(OLD_ROOT, f)
        dst = os.path.join(NEW_CORE, f)
        move_safe(src, dst)

    # 4. Move Root Files (manage.py, db)
    for f in ROOT_FILES:
        src = os.path.join(OLD_ROOT, f)
        dst = os.path.join(BASE_DIR, f)
        move_safe(src, dst)

    # 5. Move remaining Scratch/Misc files to scripts/
    if os.path.exists(OLD_ROOT):
        for item in os.listdir(OLD_ROOT):
            src = os.path.join(OLD_ROOT, item)
            dst = os.path.join(NEW_SCRIPTS, item)
            # Avoid moving the apps or core folder if they were somehow nested (safety)
            if item in ["apps", "core", "scripts"]: continue
            move_safe(src, dst)

    # 6. Cleanup empty old root
    try:
        if os.path.exists(OLD_ROOT) and not os.listdir(OLD_ROOT):
            os.rmdir(OLD_ROOT)
            print("🗑️ Removed empty old project folder.")
    except: pass

    print("\n--- ✅ Reorganization Complete ---")

if __name__ == "__main__":
    reorganize()
