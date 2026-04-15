import subprocess
import shutil
import os

root = r"d:\backup\5\CODE"
adms_apps_dir = r"d:\backup\5\CODE\ADMS\apps"

# These are confirmed to be in git under ADMS/ADMS/
git_apps = [
    "ADMS/ADMS/accounts",
    "ADMS/ADMS/admin_backend",
    "ADMS/ADMS/analytics",
    "ADMS/ADMS/settings_app",
    "ADMS/ADMS/system_admin",
    "ADMS/ADMS/manager_api",
    "ADMS/ADMS/admin_api_nested",
]

print("Step 1: Restoring from git...")
result = subprocess.run(
    ["git", "checkout", "HEAD", "--"] + git_apps,
    capture_output=True, text=True, cwd=root
)
print("STDOUT:", result.stdout)
print("STDERR:", result.stderr)

if result.returncode != 0:
    print("Git restore failed! Aborting.")
    exit(1)

print("\nStep 2: Moving restored apps from ADMS/ADMS/ to ADMS/apps/...")
old_base = os.path.join(root, "ADMS", "ADMS")

# App name mapping: old_name -> new_name
app_map = {
    "accounts": "accounts",
    "admin_backend": "admin_backend",
    "analytics": "analytics",
    "settings_app": "settings_app",
    "system_admin": "system_admin",
    "manager_api": "manager_api",
    "admin_api_nested": "admin_api_nested",
}

for old_name, new_name in app_map.items():
    src = os.path.join(old_base, old_name)
    dst = os.path.join(adms_apps_dir, new_name)
    if os.path.exists(src):
        if os.path.exists(dst):
            print(f"  Removing old stub: {dst}")
            shutil.rmtree(dst)
        print(f"  Moving {src} -> {dst}")
        shutil.move(src, dst)
    else:
        print(f"  SKIPPED (not found): {src}")

print("\nStep 3: Verifying apps/...")
for app in os.listdir(adms_apps_dir):
    full = os.path.join(adms_apps_dir, app)
    has_models = os.path.exists(os.path.join(full, "models.py"))
    print(f"  {app}  {'[has models.py]' if has_models else '[stub/empty]'}")

print("\nDone!")
