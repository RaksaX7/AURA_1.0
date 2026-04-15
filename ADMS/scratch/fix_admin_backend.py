import shutil
import os

apps_dir = r"d:\backup\5\CODE\ADMS\apps"
adms_root = r"d:\backup\5\CODE\ADMS"

print("=" * 60)
print("STEP 1: Check the real admin_backend at ADMS root")
print("=" * 60)
real_admin_backend = os.path.join(adms_root, "admin_backend")
if os.path.exists(real_admin_backend):
    files = os.listdir(real_admin_backend)
    has_models = "models.py" in files
    print(f"  Real admin_backend exists: {has_models=}, files={files[:8]}")
else:
    print("  Real admin_backend NOT found at root!")

print()
print("=" * 60)
print("STEP 2: Remove stub admin_backend from apps/ (use root one)")
print("=" * 60)
stub = os.path.join(apps_dir, "admin_backend")
if os.path.exists(stub):
    # Verify it's a stub (models.py is empty/placeholder)
    models_path = os.path.join(stub, "models.py")
    if os.path.exists(models_path):
        size = os.path.getsize(models_path)
        print(f"  apps/admin_backend/models.py size: {size} bytes")
        if size < 100:
            print("  Confirmed stub. Removing apps/admin_backend...")
            shutil.rmtree(stub)
            print("  Removed.")
        else:
            print("  NOT a stub, skipping removal.")
    else:
        print("  No models.py found in stub, removing...")
        shutil.rmtree(stub)

print()
print("=" * 60)
print("STEP 3: Final app inventory")
print("=" * 60)
print("\napps/ directory:")
for app in sorted(os.listdir(apps_dir)):
    full = os.path.join(apps_dir, app)
    if os.path.isdir(full):
        files = os.listdir(full)
        has_models = "models.py" in files
        has_views = "views.py" in files
        size = os.path.getsize(os.path.join(full, "models.py")) if has_models else 0
        print(f"  {app:<25} models={has_models}({size}B)  views={has_views}")

print("\nADMS root Django apps:")
for item in sorted(os.listdir(adms_root)):
    full = os.path.join(adms_root, item)
    if os.path.isdir(full) and os.path.exists(os.path.join(full, "__init__.py")):
        files = os.listdir(full)
        has_models = "models.py" in files
        size = os.path.getsize(os.path.join(full, "models.py")) if has_models else 0
        print(f"  {item:<25} models={has_models}({size}B)")
