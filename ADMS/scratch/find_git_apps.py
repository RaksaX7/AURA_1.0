import subprocess

root = r"d:\backup\5\CODE"

# List all paths in git that include 'accounts' or 'accounts/models'
print("Git ls-files | searching for app paths...")
result = subprocess.run(
    ["git", "ls-files", "--", "ADMS/ADMS/"],
    capture_output=True, text=True, cwd=root
)

lines = result.stdout.strip().split('\n')
# Only show first-level app folders
apps = set()
for line in lines:
    parts = line.split('/')
    # ADMS/ADMS/<app_name>/...  -> parts[2]
    if len(parts) >= 3:
        apps.add(parts[2])

print("Apps found in git under ADMS/ADMS/:")
for a in sorted(apps):
    print(" ", a)
