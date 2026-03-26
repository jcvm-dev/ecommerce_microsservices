FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --upgrade pip && \
    pip uninstall -y bcrypt && \
    pip install bcrypt==3.2.2 && \
    pip install -r requirements.txt

COPY . .

RUN chmod +x entrypoint.sh

EXPOSE 8002

CMD ["./entrypoint.sh"]
