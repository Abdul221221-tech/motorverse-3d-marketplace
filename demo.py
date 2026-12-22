"""Start the local showroom with disposable demo accounts."""

import os
import shutil
import subprocess
import sys
from pathlib import Path

os.chdir(Path(__file__).parent)
npm = shutil.which("npm")
if not npm or not Path("node_modules/next").exists():
    sys.exit("Install Node.js and run npm ci first.")
env = dict(
    os.environ,
    DEMO_MODE="1",
    DB_PATH="motorverse-demo.db",
    HTTPS_ONLY="0",
    API_ORIGIN="http://127.0.0.1:8000",
)
for name in (
    "DATABASE_URL",
    "OPENAI_API_KEY",
    "CUSTOMER_PASSWORD",
    "ADMIN_PASSWORD",
    "DEALER_PASSWORD",
):
    env.pop(name, None)
server = subprocess.Popen(
    [
        sys.executable,
        "-m",
        "uvicorn",
        "api.main:app",
        "--host",
        "127.0.0.1",
        "--port",
        "8000",
    ],
    env=env,
)
try:
    subprocess.run([npm, "run", "dev", "--", "-H", "127.0.0.1"], env=env, check=True)
except KeyboardInterrupt:
    pass
finally:
    server.terminate()
    server.wait()
