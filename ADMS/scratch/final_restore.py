import subprocess
import shutil
import os

root = r"d:\backup\5\CODE"
adms_root = os.path.join(root, "ADMS")
apps_dir = os.path.join(adms_root, "apps")

print("=" * 60)
print("STEP 1: Restore ADMS/accounts from git -> apps/accounts")
print("=" * 60)
result = subprocess.run(
    ["git", "checkout", "HEAD", "--", "ADMS/accounts"],
    capture_output=True, text=True, cwd=root
)
print("STDOUT:", result.stdout)
print("STDERR:", result.stderr)
if result.returncode == 0:
    src = os.path.join(adms_root, "accounts")
    dst = os.path.join(apps_dir, "accounts")
    if os.path.exists(dst):
        print(f"  Removing stub at {dst}")
        shutil.rmtree(dst)
    shutil.move(src, dst)
    print(f"  Moved {src} -> {dst}")
    print(f"  models.py present: {os.path.exists(os.path.join(dst, 'models.py'))}")
else:
    print("FAILED to restore accounts")

print()
print("=" * 60)
print("STEP 2: Check current state of stub apps")
print("=" * 60)
for app in ["accounts", "manager_api", "api", "chat", "admin_api"]:
    app_path = os.path.join(apps_dir, app)
    if os.path.exists(app_path):
        files = os.listdir(app_path)
        has_models = "models.py" in files
        print(f"  apps/{app}: {len(files)} files  {'[HAS models.py]' if has_models else '[stub]'}")
        if has_models:
            print(f"    All files: {files}")
    else:
        print(f"  apps/{app}: NOT FOUND")

print()
print("=" * 60)
print("STEP 3: Verify ADMS/ADMS/manager_api in git (stored separately)")
print("=" * 60)
r2 = subprocess.run(
    ["git", "ls-files", "--", "ADMS/ADMS/manager_api/"],
    capture_output=True, text=True, cwd=root
)
lines = [l for l in r2.stdout.strip().split('\n') if l]
print(f"Files in git ADMS/ADMS/manager_api: {len(lines)}")
if lines:
    for l in lines[:5]:
        print(" ", l)
