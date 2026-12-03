from datetime import datetime, timedelta
import sqlite3
from werkzeug.security import generate_password_hash

DB_PATH = "retail_system.db"


def get_connection():
  conn = sqlite3.connect(DB_PATH)
  conn.row_factory = sqlite3.Row
  conn.execute("PRAGMA foreign_keys = ON;")
  return conn


def init_db():
  conn = get_connection()
  cursor = conn.cursor()

  # 1. Users table (Authentication)
  cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            full_name TEXT,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'user',
            created_at TEXT NOT NULL
        );
    """)

  # 2. Products table
  cursor.execute("""
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sku TEXT NOT NULL UNIQUE,
            name TEXT NOT NULL,
            item_code INTEGER NOT NULL,
            category TEXT NOT NULL,
            unit_price REAL NOT NULL DEFAULT 0.0,
            reorder_level INTEGER NOT NULL DEFAULT 15,
            created_at TEXT NOT NULL
        );
    """)

  # 3. Inventory / Stock table (Opening, Purchased, Sold, Closing)
  cursor.execute("""
        CREATE TABLE IF NOT EXISTS inventory (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            product_id INTEGER NOT NULL,
            store_id INTEGER NOT NULL,
            opening_stock INTEGER NOT NULL DEFAULT 0,
            purchased_stock INTEGER NOT NULL DEFAULT 0,
            sold_stock INTEGER NOT NULL DEFAULT 0,
            closing_stock INTEGER NOT NULL DEFAULT 0,
            updated_at TEXT NOT NULL,
            UNIQUE(product_id, store_id),
            FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
        );
    """)

  # 4. Sales history table
  cursor.execute("""
        CREATE TABLE IF NOT EXISTS sales_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            date TEXT NOT NULL,
            store_id INTEGER NOT NULL,
            product_id INTEGER NOT NULL,
            quantity_sold INTEGER NOT NULL,
            revenue REAL NOT NULL DEFAULT 0.0,
            FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
        );
    """)

  conn.commit()
  seed_initial_data(conn)
  conn.close()


def seed_initial_data(conn):
  cursor = conn.cursor()
  now = datetime.utcnow().isoformat()

  # Demo user (username: admin, password: password123)
  cursor.execute("SELECT id FROM users WHERE username = ?", ("admin",))
  if cursor.fetchone() is None:
    cursor.execute(
        """
            INSERT INTO users (username, full_name, password_hash, role, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
        (
            "admin",
            "System Administrator",
            generate_password_hash("password123"),
            "admin",
            now,
        ),
    )

  # Seed sample products aligned with item_code 1..4
  sample_products = [
      ("SKU-001", "Item 1 - Classic Retail Pack", 1, "General", 12000.0, 20),
      ("SKU-002", "Item 2 - Daily Essentials", 2, "Groceries", 8500.0, 15),
      ("SKU-003", "Item 3 - Home & Kitchen", 3, "Household", 25000.0, 20),
      ("SKU-004", "Item 4 - Personal Care", 4, "Care", 15000.0, 15),
  ]

  for sku, name, item_code, category, price, reorder in sample_products:
    cursor.execute("SELECT id FROM products WHERE sku = ?", (sku,))
    if cursor.fetchone() is None:
      cursor.execute(
          """
                INSERT INTO products (sku, name, item_code, category, unit_price, reorder_level, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
          (sku, name, item_code, category, price, reorder, now),
      )

  cursor.execute("SELECT id, unit_price FROM products ORDER BY id ASC")
  products = cursor.fetchall()

  # Seed inventory for stores 1 and 2
  sample_stock = [
      (0, 1, 100, 50, 35),  # closing = 115
      (1, 1, 80, 20, 21),  # closing = 79
      (2, 2, 90, 40, 48),  # closing = 82
      (3, 2, 70, 30, 18),  # closing = 82
  ]

  for prod_idx, store_id, opening, purchased, sold in sample_stock:
    if prod_idx < len(products):
      prod_id = products[prod_idx]["id"]
      closing = opening + purchased - sold
      cursor.execute(
          """
                INSERT OR IGNORE INTO inventory
                (product_id, store_id, opening_stock, purchased_stock, sold_stock, closing_stock, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
          (prod_id, store_id, opening, purchased, sold, closing, now),
      )

  # Seed last 14 days of sales history if empty
  cursor.execute("SELECT COUNT(*) AS cnt FROM sales_history")
  if cursor.fetchone()["cnt"] == 0 and products:
    base_date = datetime.utcnow().date() - timedelta(days=13)
    for day_offset in range(14):
      d_str = (base_date + timedelta(days=day_offset)).isoformat()
      for store_id in [1, 2]:
        for idx, prod in enumerate(products):
          qty = 12 + ((day_offset + store_id + idx) * 3) % 20
          rev = qty * prod["unit_price"]
          cursor.execute(
              """
                            INSERT INTO sales_history (date, store_id, product_id, quantity_sold, revenue)
                            VALUES (?, ?, ?, ?, ?)
                            """,
              (d_str, store_id, prod["id"], qty, rev),
          )

  conn.commit()


if __name__ == "__main__":
  init_db()
  print("Database initialized successfully:", DB_PATH)