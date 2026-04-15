import os

# Search the entire CODE directory for admin_backend/models.py
base = r"d:\backup\5\CODE"
print("Searching for admin_backend/models.py > 100 bytes...")
for root, dirs, files in os.walk(base):
    dirs[:] = [d for d in dirs if d not in ['node_modules', '.git', '__pycache__', 'env', '.venv', 'dist', 'build']]
    if os.path.basename(root) == 'admin_backend' and 'models.py' in files:
        mpath = os.path.join(root, 'models.py')
        size = os.path.getsize(mpath)
        print(f"  Found: {root}  models.py={size}B")
        if size > 200:
            print(f"    Files: {files}")
