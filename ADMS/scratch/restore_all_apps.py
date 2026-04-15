import subprocess
import os

# All the original Django apps that were in ADMS/ADMS/ in Git
apps_to_restore = [
    "ADMS/ADMS/accounts",
    "ADMS/ADMS/analytics",
    "ADMS/ADMS/settings_app",
    "ADMS/ADMS/system_admin",
    "ADMS/ADMS/manager_api",
    "ADMS/ADMS/chat",
    "ADMS/ADMS/admin_api",
    "ADMS/ADMS/api",
]

root = r"d:\backup\5\CODE"

print("Restoring apps from git...")
result = subprocess.run(
    ["git", "checkout", "HEAD", "--"] + apps_to_restore,
    capture_output=True, text=True, cwd=root
)
print("STDOUT:", result.stdout)
print("STDERR:", result.stderr)
if result.returncode == 0:
    print("\nRestored successfully! Checking what was restored:")
    restored_root = os.path.join(root, "ADMS", "ADMS")
    if os.path.exists(restored_root):
        for d in os.listdir(restored_root):
            full = os.path.join(restored_root, d)
            if os.path.isdir(full):
                has_models = os.path.exists(os.path.join(full, "models.py"))
                print(f"  {d}  {'[has models.py]' if has_models else ''}")
else:
    print("FAILED. Return code:", result.returncode)
