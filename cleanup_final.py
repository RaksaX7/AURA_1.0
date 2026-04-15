import os
import shutil
import glob

# Target Paths for Definitive Cleanup
TARGETS = {
    # 1. Root Workspace Redundancies
    r"d:\backup\5\CODE": [
        "img", "img_admin", "guidelines", "ATTRIBUTIONS.md", 
        "cleanup_script.py", "cleanup_script_v2.py"
    ],
    # 2. Legacy Backend/Template Layers (Top-level ADMS)
    r"d:\backup\5\CODE\ADMS": [
        "accounts", "admin_api", "admin_backend", "api", "chat", 
        "settings_app", "system_admin", "react-frontend", "setup.py", "templates"
    ],
    # 3. New Dashboard Template Artifacts
    r"d:\backup\5\CODE\hr": [
        "backend", "guidelines", "temp_release", "Release feature.zip", 
        "QUICKSTART.md", "FULLSTACK_README.md", "ATTRIBUTIONS.md"
    ],
    # 4. Active Backend Directory Polishing (ADMS/ADMS)
    r"d:\backup\5\CODE\ADMS\ADMS": [
        "create_admin.py", "create_employee_raksa.py", "create_manager.py",
        "create_manager_user.py", "create_sievmey.py", "create_soth.py",
        "seed_data.py", "test_admin_login.py", "test_hr_login.py",
        "test_hr_urls_script.py", "verify_api_stability.py", "final_fix.py",
        "check_cols.py", "enable_wal.py", "fix_cors.py", "dump_settings.py",
        "set_leave_balance.py", "mock_hours.py", "reset_manager.py",
        "django_error.log", "mkcert.exe"
    ]
}

# Special glob patterns (e.g., certificates)
GLOB_TARGETS = [
    r"d:\backup\5\CODE\ADMS\ADMS\*.pem",
]

def cleanup():
    print("--- 🚀 Starting Definitive Project Cleanup ---")
    
    # 1. Standard Targets
    for base_dir, items in TARGETS.items():
        if not os.path.exists(base_dir):
            continue
            
        print(f"\n📁 Processing: {base_dir}")
        for item in items:
            p = os.path.join(base_dir, item)
            
            # Critical Safety: Do not delete manage.py or settings.py
            if item in ["manage.py", "settings.py", "db.sqlite3"]:
                print(f"⚠️  Skipping protected core file: {item}")
                continue
                
            if os.path.exists(p):
                try:
                    if os.path.isfile(p):
                        os.remove(p)
                        print(f"  🗑️  Deleted file: {item}")
                    elif os.path.isdir(p):
                        shutil.rmtree(p)
                        print(f"  🗑️  Deleted folder: {item}")
                except Exception as e:
                    print(f"  ❌ Error deleting {item}: {e}")

    # 2. Glob Targets
    for pattern in GLOB_TARGETS:
        for f in glob.glob(pattern):
            try:
                os.remove(f)
                print(f"  🗑️  Deleted glob file: {os.path.basename(f)}")
            except Exception as e:
                print(f"  ❌ Error deleting {f}: {e}")

    print("\n--- ✅ System Cleanup Complete ---")

if __name__ == "__main__":
    cleanup()
