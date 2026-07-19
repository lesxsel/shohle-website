from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import requests
import os
import shutil
import sqlite3

app = FastAPI()

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -------------------------------------------------------------
# НАСТРОЙКИ TELEGRAM (Вставь сюда свои данные внутрь кавычек!)
TELEGRAM_TOKEN = "8807172117:AAEPAt4wRkKiOzSiAIinwa_U0xuJiMH3IhU"
TELEGRAM_CHAT_ID = "8767283501"
# -------------------------------------------------------------

DB_PATH = "shohle_base.db"

def init_db():
    conn = sqlite3.connect(DB_PATH, timeout=20)
    cursor = conn.cursor()
    
    # ТАБЛИЦА КАТАЛОГА (Ткани с кодами и ценами) - создается только ОДИН раз
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS catalog (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            code TEXT NOT NULL,
            price INTEGER NOT NULL,
            category TEXT NOT NULL,
            image_url TEXT NOT NULL,
            filename TEXT
        )
    ''')
    
    # ТАБЛИЦА ЧИСТОЙ ГАЛЕРЕИ (Фотографии окон) - создается только ОДИН раз
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS gallery (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            image_url TEXT NOT NULL,
            filename TEXT
        )
    ''')
    conn.commit()
    
    # Заливаем базовую ткань только если таблица ВООБЩЕ пустая
    cursor.execute("SELECT COUNT(*) FROM catalog")
    if cursor.fetchone()[0] == 0:
        cursor.execute('''
            INSERT INTO catalog (title, code, price, category, image_url, filename)
            VALUES ('Плиссе Оранж Премиум', 'PL-01', 350, 'Плиссе', 'https://unsplash.com', '')
        ''')
        conn.commit()
        
    conn.close()


init_db()

class Order(BaseModel):
    width: int
    height: int
    fabricType: str
    color: str
    price: int
    phone: str
    address: str

# --- ИСПРАВЛЕННАЯ ФУНКЦИЯ ОТПРАВКИ ЗАЯВКИ ПАПЕ ---
@app.post("/api/order")
def create_order(order: Order):
    message = (
        "🔔 **НОВАЯ ЗАЯВКА НА ЗАМЕР!**\n\n"
        "📐 **Параметры окна:**\n"
        f"— Ширина: {order.width} см\n"
        f"— Высота: {order.height} см\n\n"
        f"🎨 **Выбранный цвет:** {order.color}\n"
        f"🧵 **Код ткани:** `{order.fabricType}`\n\n"
        f"💰 **Предварительная цена:** {order.price} манат\n\n"
        "📱 **Контакты клиента:**\n"
        f"— Телефон: `{order.phone}`\n"
        f"— Адрес выезда: `{order.address}`\n\n"
        "📥 *Мастер, свяжитесь с клиентом для подтверждения времени выезда!*"
    )
    
    # Жестко собираем адрес, чтобы исключить любые ошибки склеивания строк
    full_url = f"https://api.telegram.org/bot{TELEGRAM_TOKEN}/sendMessage"
    
    payload = {
        "chat_id": TELEGRAM_CHAT_ID,
        "text": message,
        "parse_mode": "Markdown"
    }
    
    try:
        res = requests.post(full_url, json=payload)
        print("Статус отправки в ТГ:", res.status_code)
    except Exception as e:
        print("Ошибка сети при отправке в ТГ:", e)
        
    return {"success": True}

# --- НАДЕЖНЫЕ ЭНДПОИНТЫ ДЛЯ КАТАЛОГА ТКАНЕЙ ---
@app.get("/api/catalog")
def get_catalog():
    with sqlite3.connect(DB_PATH, timeout=20) as conn:
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM catalog ORDER BY id DESC")
        rows = cursor.fetchall()
    return [dict(row) for row in rows]

@app.post("/api/catalog")
async def add_catalog_item(title: str = Form(...), code: str = Form(...), price: int = Form(...), category: str = Form(...), file: UploadFile = File(...)):
    file_path = os.path.join(UPLOAD_DIR, file.filename)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    with sqlite3.connect(DB_PATH, timeout=20) as conn:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO catalog (title, code, price, category, image_url, filename) VALUES (?, ?, ?, ?, ?, ?)",
            (title, code, price, category, f"http://localhost:8000/uploads/{file.filename}", file.filename)
        )
    return {"success": True}

@app.delete("/api/catalog/{item_id}")
def delete_catalog_item(item_id: int):
    with sqlite3.connect(DB_PATH, timeout=20) as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT filename FROM catalog WHERE id = ?", (item_id,))
        row = cursor.fetchone()
        if row and row[0]:
            file_path = os.path.join(UPLOAD_DIR, row[0])
            if os.path.exists(file_path): 
                os.remove(file_path)
        cursor.execute("DELETE FROM catalog WHERE id = ?", (item_id,))
    return {"success": True}

# --- НАДЕЖНЫЕ ЭНДПОИНТЫ ДЛЯ ГАЛЕРЕИ ГОТОВЫХ ОКАН ---
@app.get("/api/gallery")
def get_gallery():
    with sqlite3.connect(DB_PATH, timeout=20) as conn:
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM gallery ORDER BY id DESC")
        rows = cursor.fetchall()
    return [dict(row) for row in rows]

@app.post("/api/gallery")
async def add_gallery_image(file: UploadFile = File(...)):
    file_path = os.path.join(UPLOAD_DIR, file.filename)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    with sqlite3.connect(DB_PATH, timeout=20) as conn:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO gallery (image_url, filename) VALUES (?, ?)", 
            (f"http://localhost:8000/uploads/{file.filename}", file.filename)
        )
    return {"success": True}

@app.delete("/api/gallery/{item_id}")
def delete_gallery_image(item_id: int):
    with sqlite3.connect(DB_PATH, timeout=20) as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT filename FROM gallery WHERE id = ?", (item_id,))
        row = cursor.fetchone()
        if row and row[0]:
            file_path = os.path.join(UPLOAD_DIR, row[0])
            if os.path.exists(file_path): 
                os.remove(file_path)
        cursor.execute("DELETE FROM gallery WHERE id = ?", (item_id,))
    return {"success": True}
