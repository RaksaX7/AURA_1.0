import shutil
import os

def move_apps():
    apps_dir = r"d:\backup\5\CODE\ADMS\apps"
    source_dir = r"d:\backup\5\CODE\ADMS"
    
    apps_to_move = ["api", "admin_api"]
    
    for app in apps_to_move:
        src = os.path.join(source_dir, app)
        dst = os.path.join(apps_dir, app)
        
        if os.path.exists(src):
            print(f"Moving {src} to {dst}...")
            # If destination already exists partially (like admin_api vs admin_api_nested), we might need to be careful.
            # But api didn't exist in apps/ so we are good.
            if os.path.exists(dst):
                print(f"Warning: Destination {dst} already exists. Removing old copy...")
                shutil.rmtree(dst)
            shutil.move(src, dst)
            print("Done.")
        else:
            print(f"Error: {src} not found.")

if __name__ == "__main__":
    move_apps()
