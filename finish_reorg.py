import os
import shutil

# Target Paths
BASE_DIR = r"d:\backup\5\CODE\ADMS"
OLD_ROOT = os.path.join(BASE_DIR, "ADMS")
SCRIPTS_DIR = os.path.join(BASE_DIR, "scripts")

def repair():
    print("--- 🔧 Finishing Reorganization & Clearing Residue ---")
    print("⚠️  Ensure all Django servers and Python processes are STOPPED before running this.")
    
    # 1. Clear Old Root Residue
    if os.path.exists(OLD_ROOT):
        try:
            shutil.rmtree(OLD_ROOT)
            print("✅ Successfully removed old project directory (ADMS/ADMS).")
        except Exception as e:
            print(f"❌ Could not remove {OLD_ROOT}: {e}")
            print("   (This usually means a file is still in use by Python/Django)")

    # 2. Clear Database Residue from Scripts (if any)
    for filename in os.listdir(SCRIPTS_DIR):
        if "db.sqlite3" in filename or "django_error.log" in filename:
            p = os.path.join(SCRIPTS_DIR, filename)
            try:
                os.remove(p)
                print(f"✅ Removed residue from scripts: {filename}")
            except Exception as e:
                print(f"❌ Could not remove {filename}: {e}")

    print("\n--- ✅ Workspace Cleared ---")
    print("\nNext Step: Run 'python manage.py runserver' from the d:\\backup\\5\\CODE\\ADMS folder.")

if __name__ == "__main__":
    repair()
