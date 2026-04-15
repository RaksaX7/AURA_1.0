import subprocess
import os

root = r"d:\backup\5\CODE"

# Check toplevel ADMS/ in git ls-files
result = subprocess.run(
    ["git", "ls-files", "--", "ADMS/"],
    capture_output=True, text=True, cwd=root
)

lines = result.stdout.strip().split('\n')
# Get first-level items under ADMS/
items = set()
for line in lines:
    parts = line.split('/')
    if len(parts) >= 2:
        items.add(parts[1])

print("All top-level items under ADMS/ in git:")
for item in sorted(items):
    print(" ", item)

# Check specifically if accounts/models.py is in git at ADMS level
print("\nChecking ADMS/accounts in git:")
r2 = subprocess.run(
    ["git", "ls-files", "--", "ADMS/accounts/models.py"],
    capture_output=True, text=True, cwd=root
)
print(r2.stdout or "(not found in git)")

print("\nChecking ADMS/manager_api in git:")
r3 = subprocess.run(
    ["git", "ls-files", "--", "ADMS/manager_api/models.py"],
    capture_output=True, text=True, cwd=root
)
print(r3.stdout or "(not found in git)")

print("\nChecking ADMS/api in git:")
r4 = subprocess.run(
    ["git", "ls-files", "--", "ADMS/api/views.py"],
    capture_output=True, text=True, cwd=root
)
print(r4.stdout or "(not found in git)")

print("\nChecking ADMS/chat in git:")
r5 = subprocess.run(
    ["git", "ls-files", "--", "ADMS/chat/models.py"],
    capture_output=True, text=True, cwd=root
)
print(r5.stdout or "(not found in git)")
