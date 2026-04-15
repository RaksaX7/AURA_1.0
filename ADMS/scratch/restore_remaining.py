import subprocess
import shutil
import os

root = r"d:\backup\5\CODE"
adms_root = os.path.join(root, "ADMS")
apps_dir = os.path.join(adms_root, "apps")

print("=" * 60)
print("Restoring manager_api from ADMS/ADMS/ in git...")
print("=" * 60)
result = subprocess.run(
    ["git", "checkout", "HEAD", "--", "ADMS/ADMS/manager_api"],
    capture_output=True, text=True, cwd=root
)
print("STDERR:", result.stderr or "none")
if result.returncode == 0:
    src = os.path.join(adms_root, "ADMS", "manager_api")
    dst = os.path.join(apps_dir, "manager_api")
    if os.path.exists(dst):
        shutil.rmtree(dst)
    shutil.move(src, dst)
    files = os.listdir(dst)
    print(f"  Moved to apps/manager_api: {files}")
else:
    print("  FAILED")

print()
print("=" * 60)
print("Restoring api from ADMS/ in git (it's committed there)...")
print("=" * 60)
result2 = subprocess.run(
    ["git", "checkout", "HEAD", "--", "ADMS/api"],
    capture_output=True, text=True, cwd=root
)
print("STDERR:", result2.stderr or "none")
if result2.returncode == 0:
    src2 = os.path.join(adms_root, "api")
    dst2 = os.path.join(apps_dir, "api")
    if os.path.exists(dst2):
        shutil.rmtree(dst2)
    shutil.move(src2, dst2)
    files2 = os.listdir(dst2)
    has_models = "models.py" in files2
    print(f"  Moved to apps/api: {files2}")
    print(f"  Has views.py: {'views.py' in files2}")
else:
    print("  FAILED")

print()
print("=" * 60)
print("Restoring admin_api from ADMS/ in git...")
print("=" * 60)
result3 = subprocess.run(
    ["git", "checkout", "HEAD", "--", "ADMS/admin_api"],
    capture_output=True, text=True, cwd=root
)
print("STDERR:", result3.stderr or "none")
if result3.returncode == 0:
    src3 = os.path.join(adms_root, "admin_api")
    dst3 = os.path.join(apps_dir, "admin_api")
    if os.path.exists(dst3):
        shutil.rmtree(dst3)
    shutil.move(src3, dst3)
    files3 = os.listdir(dst3)
    print(f"  Moved to apps/admin_api: {files3}")
else:
    print("  FAILED")

print()
print("=" * 60)
print("Final state of all apps:")
print("=" * 60)
for app in sorted(os.listdir(apps_dir)):
    app_path = os.path.join(apps_dir, app)
    if os.path.isdir(app_path):
        files = os.listdir(app_path)
        has_models = "models.py" in files
        has_views = "views.py" in files
        print(f"  {app:<25} models={has_models}  views={has_views}")
