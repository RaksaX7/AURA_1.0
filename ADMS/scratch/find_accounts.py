import os

# Walk the entire ADMS directory to find any 'accounts' folder with models.py
base = r'd:\backup\5\CODE'
print("Searching for accounts app with models.py...")
for root, dirs, files in os.walk(base):
    if 'models.py' in files and os.path.basename(root) == 'accounts':
        print(f"Found: {root}")
        print(f"  Files: {files[:10]}")
    # Skip heavy dirs
    dirs[:] = [d for d in dirs if d not in ['node_modules', '.git', '__pycache__', 'env', '.venv']]
