import os
import platform
import shutil

import PyInstaller.__main__


def main() -> None:
    system = platform.system()
    if system == "Windows":
        target_triple = "x86_64-pc-windows-msvc"
        ext = ".exe"
    else:
        target_triple = "x86_64-unknown-linux-gnu"
        ext = ""

    print(f"Building backend sidecar for {target_triple}...")

    # Create output directory if it doesn't exist
    binaries_dir = os.path.join("src-tauri", "binaries")
    os.makedirs(binaries_dir, exist_ok=True)

    hidden_imports = [
        "--hidden-import=faster_whisper",
        "--hidden-import=lancedb",
        "--hidden-import=sentence_transformers",
        "--hidden-import=sklearn.utils._typedefs",
        "--collect-all=lancedb",
        "--exclude-module=PyQt5",
        "--exclude-module=PyQt6",
    ]

    try:
        PyInstaller.__main__.run(
            [
                "backend/main.py",
                "--name=backend",
                "--onefile",
                "--distpath=src-tauri/binaries",
                "--clean",
                *hidden_imports,
            ]
        )
    except Exception as e:
        print(f"❌ PyInstaller build failed: {e}")
        raise

    src = os.path.join("src-tauri", "binaries", f"backend{ext}")
    dest = os.path.join("src-tauri", "binaries", f"backend-{target_triple}{ext}")

    # Validate that the output file was created
    if not os.path.exists(src):
        raise FileNotFoundError(
            f"Build output not found at {src}. PyInstaller build may have failed."
        )

    if os.path.exists(dest):
        os.remove(dest)
    shutil.move(src, dest)

    # Validate that the final file exists
    if not os.path.exists(dest):
        raise FileNotFoundError(f"Failed to create final binary at {dest}")

    print(f"✅ Sidecar built: {dest}")


if __name__ == "__main__":
    main()
