# IRIS VISION AI — API + local vision engines
FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 \
    IRIS_DATA_DIR=/data IRIS_MODELS_DIR=/app/models

# Tesseract (Apache-2.0) with French + English data; DejaVu for rendered labels/reports.
RUN apt-get update \
 && apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-fra tesseract-ocr-eng fonts-dejavu-core libglib2.0-0 \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt

COPY scripts ./scripts
# Model weights are downloaded and verified (SHA-256) at build time, never committed.
RUN python scripts/download_models.py --dest /app/models

COPY iris ./iris
COPY eval ./eval

RUN useradd --system --uid 10001 --home /nonexistent iris && mkdir -p /data && chown iris /data
USER iris
VOLUME ["/data"]
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD python -c "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:8000/api/health', timeout=4).status == 200 else 1)"
CMD ["uvicorn", "iris.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1"]
