import os

base = r'd:\backup\5\CODE\ADMS\apps\accounts'
print("Files in accounts:")
for f in os.listdir(base):
    full = os.path.join(base, f)
    typ = "[DIR]" if os.path.isdir(full) else "[FILE]"
    print(f"  {typ} {f}")
