import os
import shutil

# 1. Definitive Cleanup List (Phase 2 & 3)
TARGET_PATHS = [
    # Root redundancies
    r"d:\backup\5\CODE\img",
    r"d:\backup\5\CODE\img_admin",
    r"d:\backup\5\CODE\guidelines",
    r"d:\backup\5\CODE\ATTRIBUTIONS.md",
    r"d:\backup\5\CODE\cleanup_script.py",
    r"d:\backup\5\CODE\cleanup_script_v2.py",
    # ADMS redundant top-level app folders
    r"d:\backup\5\CODE\ADMS\accounts",
    r"d:\backup\5\CODE\ADMS\api",
    r"d:\backup\5\CODE\ADMS\admin_api",
    r"d:\backup\5\CODE\ADMS\admin_backend",
    r"d:\backup\5\CODE\ADMS\chat",
    r"d:\backup\5\CODE\ADMS\settings_app",
    r"d:\backup\5\CODE\ADMS\system_admin",
    r"d:\backup\5\CODE\ADMS\templates",
    r"d:\backup\5\CODE\ADMS\react-frontend",
    r"d:\backup\5\CODE\ADMS\setup.py",
    r"d:\backup\5\CODE\ADMS\README.md",
    # hr template residuals
    r"d:\backup\5\CODE\hr\backend",
    r"d:\backup\5\CODE\hr\guidelines",
    r"d:\backup\5\CODE\hr\temp_release",
    r"d:\backup\5\CODE\hr\Release feature.zip",
    r"d:\backup\5\CODE\hr\QUICKSTART.md",
    r"d:\backup\5\CODE\hr\FULLSTACK_README.md",
    r"d:\backup\5\CODE\hr\ATTRIBUTIONS.md"
]

def cleanup_and_organize():
    print("--- 🧹 Starting Final Organization & Cleanup ---")
    
    # 1. Action the Cleanup List
    print("\n[Step 1] Removing redundant files and template artifacts...")
    for path in TARGET_PATHS:
        if os.path.exists(path):
            try:
                if os.path.isfile(path):
                    os.remove(path)
                else:
                    shutil.rmtree(path)
                print(f"  🗑️  Removed: {os.path.basename(path)}")
            except Exception as e:
                print(f"  ⚠️  Error removing {path}: {e}")

    # 2. Organize the Active Backend (ADMS/ADMS)
    print("\n[Step 2] Organizing Active Backend (ADMS/ADMS)...")
    active_dir = r"d:\backup\5\CODE\ADMS\ADMS"
    
    # Create organizational folders
    folders = {
        "core": ["settings.py", "urls.py", "wsgi.py", "asgi.py", "routing.py", "__init__.py"],
        "logic": ["scheduler.py"],
        "data": ["db.sqlite3"]
    }

    # Identify and remove any remaining .py scripts that aren't core
    core_files = ["manage.py", "settings.py", "urls.py", "wsgi.py", "asgi.py", "routing.py", "__init__.py", "scheduler.py", "db.sqlite3"]
    
    for filename in os.listdir(active_dir):
        file_path = os.path.join(active_dir, filename)
        
        # Remove logs and temporary files
        if filename.endswith(".log") or filename.endswith(".pem") or filename == "mkcert.exe":
            try:
                os.remove(file_path)
                print(f"  🗑️  Removed residue: {filename}")
            except: pass
            
        # Clean up any leftover .py files not in the core list
        elif os.path.isfile(file_path) and filename.endswith(".py") and filename not in core_files:
            try:
                os.remove(file_path)
                print(f"  🗑️  Removed leftover script: {filename}")
            except: pass

    print("\n--- ✅ System Organized and Cleaned ---")

if __name__ == "__main__":
    cleanup_and_organize()
