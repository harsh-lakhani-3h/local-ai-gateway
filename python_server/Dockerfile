FROM python:3.11-slim

WORKDIR /app/python_server

COPY python_server/requirements.txt ./

RUN pip install --no-cache-dir --upgrade pip \
        && pip install --no-cache-dir -r requirements.txt

COPY python_server/ ./

RUN rm -rf /var/lib/apt/lists/*

CMD ["uvicorn", "embedding_api:app", "--host", "0.0.0.0", "--port", "8001"]