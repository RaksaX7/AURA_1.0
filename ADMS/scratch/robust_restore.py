import os
import shutil
import sqlite3

SRC = r'D:\backup\8\CODE\ADMS\ADMS\db.sqlite3'
DST = r'd:\backup\5\CODE\ADMS\db.sqlite3'

def restore():
    print(f"Restoring from {SRC} to {DST}")
    
    # 1. Paths to cleanup
    dst_wal = DST + "-wal"
    dst_shm = DST + "-shm"
    
    # 2. Delete existing files
    for f in [DST, dst_wal, dst_shm]:
        if os.path.exists(f):
            try:
                os.remove(f)
                print(f"Deleted: {f}")
            except Exception as e:
                print(f"Could not delete {f}: {e}")
                return False
    
    # 3. Copy new file
    try:
        shutil.copy2(SRC, DST)
        print(f"Copied: {SRC} -> {DST}")
    except Exception as e:
        print(f"Copy failed: {e}")
        return False
        
    # 4. Verify integrity
    try:
        conn = sqlite3.connect(DST)
        count = conn.execute("SELECT count(*) FROM accounts_attendance").fetchone()[0]
        print(f"Restoration Verified! Attendance count: {count}")
        conn.close()
        return True
    except Exception as e:
        print(f"Verification FAILED: {e}")
        return False

if __name__ == "__main__":
    restore()
