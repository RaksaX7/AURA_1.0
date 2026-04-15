import subprocess
import shutil
import os

root = r"d:\backup\5\CODE"
apps_dir = os.path.join(root, "ADMS", "apps")

# Verify ADMS/ADMS/admin_backend is in git
r0 = subprocess.run(
    ["git", "ls-files", "--", "ADMS/ADMS/admin_backend/models.py"],
    capture_output=True, text=True, cwd=root
)
print("admin_backend/models.py in git:", r0.stdout.strip() or "NOT FOUND")

# List all files for admin_backend in git
r1 = subprocess.run(
    ["git", "ls-files", "--", "ADMS/ADMS/admin_backend/"],
    capture_output=True, text=True, cwd=root
)
files_in_git = [l for l in r1.stdout.strip().split('\n') if l]
print(f"admin_backend files in git: {len(files_in_git)}")
for f in files_in_git[:15]:
    print(f"  {f}")

# Restore from git
print("\nRestoring ADMS/ADMS/admin_backend from git...")
result = subprocess.run(
    ["git", "checkout", "HEAD", "--", "ADMS/ADMS/admin_backend"],
    capture_output=True, text=True, cwd=root
)
print("STDERR:", result.stderr or "none")
print("Return code:", result.returncode)

if result.returncode == 0:
    src = os.path.join(root, "ADMS", "ADMS", "admin_backend")
    dst = os.path.join(apps_dir, "admin_backend")
    if os.path.exists(dst):
        shutil.rmtree(dst)
    shutil.move(src, dst)
    files = os.listdir(dst)
    has_models = "models.py" in files
    size = os.path.getsize(os.path.join(dst, "models.py")) if has_models else 0
    print(f"\nMoved to apps/admin_backend: {files}")
    print(f"models.py size: {size}B")
else:
    print("FAILED to restore from git")
