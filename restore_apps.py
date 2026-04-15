import subprocess
import os

def restore_git():
    print("Attempting to restore api and admin_api via git...")
    try:
        # Try git checkout using subprocess
        result = subprocess.run(
            ["git", "checkout", "HEAD", "--", "ADMS/api", "ADMS/admin_api"],
            capture_output=True,
            text=True,
            cwd=r"d:\backup\5\CODE"
        )
        print("STDOUT:", result.stdout)
        print("STDERR:", result.stderr)
        if result.returncode == 0:
            print("Successfully restored files!")
        else:
            print("Failed to restore files via subprocess.")
            
    except Exception as e:
        print(f"An error occurred: {e}")

if __name__ == "__main__":
    restore_git()
