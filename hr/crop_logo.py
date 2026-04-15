from PIL import Image
import os
import glob

brain_dir = r"C:\Users\ASUS\.gemini\antigravity\brain\a23adaaf-2697-4708-8ddd-17da1cae8bd5"
public_dir = r"d:\backup\5\CODE\hr\public"

# Get latest media file
files = glob.glob(os.path.join(brain_dir, "media__*.png"))
latest_file = max(files, key=os.path.getmtime)

print(f"Opening: {latest_file}")
im = Image.open(latest_file)

# Get bounding box of non-transparent areas
bbox = im.getbbox()

if bbox:
    print(f"Cropping to {bbox}")
    cropped = im.crop(bbox)
    
    out_path = os.path.join(public_dir, "aura_sidebar_cropped.png")
    cropped.save(out_path)
    print(f"Successfully saved to {out_path}")
else:
    print("Image is entirely transparent or empty!")
    
