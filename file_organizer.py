import os
import shutil

# Nee Downloads folder path - idi marchaku
folder = r"C:\Users\archa\Downloads"

# File types
file_types = {
    "Images": [".jpg", ".png", ".jpeg", ".gif"],
    "Videos": [".mp4", ".mkv", ".mov"],
    "Documents": [".pdf", ".docx", ".txt", ".pptx"],
    "Music": [".mp3", ".wav"],
    "Code": [".py", ".html", ".css", ".js"]
}

for file in os.listdir(folder):
    file_path = os.path.join(folder, file)
    if os.path.isfile(file_path):
        _, ext = os.path.splitext(file)
        for folder_name, extensions in file_types.items():
            if ext.lower() in extensions:
                new_folder = os.path.join(folder, folder_name)
                os.makedirs(new_folder, exist_ok=True)
                shutil.move(file_path, os.path.join(new_folder, file))
                print(f"Moved {file} -> {folder_name}")
                break

print("Done! Files Organized ✅")