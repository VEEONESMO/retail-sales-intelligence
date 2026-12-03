from datetime import date, datetime, timezone
from functools import wraps
from auth_service import authenticate_user, decode_token, register_user
from database import get_connection, init_db
from flask import Flask, g, jsonify, request
from flask_cors import CORS
from forecast_service import SalesForecastService

app = Flask(__name__)
CORS(app)

# Hakikisha database na model vimeandaliwa
init_db()
forecast_service = SalesForecastService()


def token_required(f):
  @wraps(f)
  def decorated(*args, **kwargs):
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
      return jsonify({"error": "Authentication token is missing."}), 401

    token = auth_header.split(" ", 1)[1].strip()
    payload, err = decode_token(token)
    if err or not payload:
      return jsonify({"error": err or "Invalid token."}), 401

    g.current_user = payload
    return f(*args, **kwargs)

  return decorated


@app.get("/api/health")
def health_check():
  return jsonify({
      "status": "ok",
      "model_loaded": forecast_service.is_ready(),
      "model_name": forecast_service.model_name,
      "model_path": forecast_service.model_path,
  })


# ---------------- AUTH ROUTES ----------------
@app.post("/api/auth/register")
def api_register():
  data = request.get_json(silent=True) or {}
  conn = get_connection()
  try:
    result, status = register_user(
        conn,
        username=data.get("username", ""),
        password=data.get("password", ""),
        full_name=data.get("full_name", ""),
    )
    return jsonify(result), status
  finally:
    conn.close()


@app.post("/api/auth/login")
def api_login():
  data = request.get_json(silent=True) or {}
  conn = get_connection()
  try:
    result, status = authenticate_user(
        conn,
        username=data.get("username", ""),
        password=data.get("password", ""),
    )
    return jsonify(result), status
  finally:
    conn.close()


@app.get("/api/auth/me")
@token_required
def api_me():
  return jsonify({"user": g.current_user})


# ---------------- DASHBOARD & SALES ROUTES ----------------
@app.get("/api/dashboard/summary")
@token_required
def dashboard_summary():
  conn = get_connection()
  try:
    cur = conn.cursor()

    cur.execute(
        "SELECT COALESCE(SUM(quantity_sold), 0) AS total_units,"
        " COALESCE(SUM(revenue), 0) AS total_revenue FROM sales_history"
    )
    sales_totals = dict(cur.fetchone())

    cur.execute(
        "SELECT COUNT(*) AS total_products FROM products"
    )
    total_products = cur.fetchone()["total_products"]

    cur.execute("""
            SELECT COUNT(*) AS low_stock_count
            FROM inventory i
            JOIN products p ON p.id = i.product_id
            WHERE i.closing_stock <= p.reorder_level
        """)
    low_stock_count = cur.fetchone()["low_stock_count"]

    cur.execute("""
            SELECT date, SUM(quantity_sold) AS units_sold, SUM(revenue) AS revenue
            FROM sales_history
            GROUP BY date
            ORDER BY date ASC
            LIMIT 14
        """)
    daily_trend = [dict(r) for r in cur.fetchall()]

    return jsonify({
        "total_units_sold": int(sales_totals["total_units"]),
        "total_revenue": float(sales_totals["total_revenue"]),
        "total_products": int(total_products),
        "low_stock_count": int(low_stock_count),
        "model_name": forecast_service.model_name,
        "daily_trend": daily_trend,
    })
  finally:
    conn.close()


@app.get("/api/sales/history")
@token_required
def sales_history():
  store_id = request.args.get("store_id", type=int)
  product_id = request.args.get("product_id", type=int)

  query = """
        SELECT s.id, s.date, s.store_id, s.product_id,
               p.name AS product_name, p.sku, p.item_code,
               s.quantity_sold, s.revenue
        FROM sales_history s
        JOIN products p ON p.id = s.product_id
        WHERE 1=1
    """
  params = []
  if store_id:
    query += " AND s.store_id = ?"
    params.append(store_id)
  if product_id:
    query += " AND s.product_id = ?"
    params.append(product_id)

  query += " ORDER BY s.date DESC, s.id DESC LIMIT 200"

  conn = get_connection()
  try:
    cur = conn.cursor()
    cur.execute(query, params)
    return jsonify({"sales": [dict(r) for r in cur.fetchall()]})
  finally:
    conn.close()


@app.post("/api/sales")
@token_required
def record_sale():
  data = request.get_json(silent=True) or {}
  product_id = data.get("product_id")
  store_id = int(data.get("store_id", 1))
  quantity = int(data.get("quantity_sold", 0))
  sale_date = data.get("date") or date.today().isoformat()

  if not product_id or quantity <= 0:
    return jsonify(
        {"error": "Valid product_id and quantity_sold (> 0) are required."}
    ), 400

  conn = get_connection()
  try:
    cur = conn.cursor()
    cur.execute("SELECT id, unit_price FROM products WHERE id = ?", (product_id,))
    product = cur.fetchone()
    if not product:
      return jsonify({"error": "Product not found."}), 404

    revenue = quantity * float(product["unit_price"])
    cur.execute(
        """
            INSERT INTO sales_history (date, store_id, product_id, quantity_sold, revenue)
            VALUES (?, ?, ?, ?, ?)
            """,
        (sale_date, store_id, product_id, quantity, revenue),
    )

    now = datetime.now(timezone.utc).isoformat()
    cur.execute(
        """
            SELECT id, opening_stock, purchased_stock, sold_stock
            FROM inventory WHERE product_id = ? AND store_id = ?
            """,
        (product_id, store_id),
    )
    inv = cur.fetchone()
    if inv:
      new_sold = inv["sold_stock"] + quantity
      new_closing = inv["opening_stock"] + inv["purchased_stock"] - new_sold
      cur.execute(
          """
                UPDATE inventory
                SET sold_stock = ?, closing_stock = ?, updated_at = ?
                WHERE id = ?
                """,
          (new_sold, new_closing, now, inv["id"]),
      )
    else:
      closing = -quantity
      cur.execute(
          """
                INSERT INTO inventory
                (product_id, store_id, opening_stock, purchased_stock, sold_stock, closing_stock, updated_at)
                VALUES (?, ?, 0, 0, ?, ?, ?)
                """,
          (product_id, store_id, quantity, closing, now),
      )

    conn.commit()
    return (
        jsonify({"message": "Sale recorded and inventory updated."}),
        201,
    )
  finally:
    conn.close()


# ---------------- FORECAST ROUTE ----------------
@app.post("/api/forecast")
@token_required
def predict_sales():
  data = request.get_json(silent=True) or {}
  store_id = int(data.get("store_id", 1))
  days = int(data.get("days", 7))
  product_id = data.get("product_id")
  item_code = data.get("item_code")

  conn = get_connection()
  try:
    cur = conn.cursor()
    if product_id:
      cur.execute(
          "SELECT id, name, item_code FROM products WHERE id = ?", (product_id,)
      )
      prod = cur.fetchone()
      if not prod:
        return jsonify({"error": "Product not found."}), 404
      resolved_product_id = prod["id"]
      resolved_item_code = int(prod["item_code"])
      product_name = prod["name"]
    else:
      resolved_item_code = int(item_code or 1)
      cur.execute(
          "SELECT id, name, item_code FROM products WHERE item_code = ? LIMIT 1",
          (resolved_item_code,),
      )
      prod = cur.fetchone()
      resolved_product_id = prod["id"] if prod else None
      product_name = (
          prod["name"] if prod else f"Item {resolved_item_code}"
      )

    if resolved_product_id is not None:
      cur.execute(
          """
                SELECT date, SUM(quantity_sold) AS quantity_sold
                FROM sales_history
                WHERE store_id = ? AND product_id = ?
                GROUP BY date
                ORDER BY date ASC
                """,
          (store_id, resolved_product_id),
      )
      history_rows = [dict(r) for r in cur.fetchall()]
    else:
      history_rows = []

    forecasts = forecast_service.predict_next_days(
        store_id=store_id,
        item_code=resolved_item_code,
        history_rows=history_rows,
        days=days,
    )
    total_predicted = sum(item["predicted_sales"] for item in forecasts)

    return jsonify({
        "store_id": store_id,
        "product_id": resolved_product_id,
        "item_code": resolved_item_code,
        "product_name": product_name,
        "model_name": forecast_service.model_name,
        "total_predicted_units": total_predicted,
        "forecasts": forecasts,
    })
  finally:
    conn.close()


# ---------------- PRODUCT & STOCK ROUTES ----------------
@app.get("/api/products")
@token_required
def list_products():
  conn = get_connection()
  try:
    cur = conn.cursor()
    cur.execute("SELECT * FROM products ORDER BY id ASC")
    return jsonify({"products": [dict(r) for r in cur.fetchall()]})
  finally:
    conn.close()


@app.post("/api/products")
@token_required
def create_product():
  data = request.get_json(silent=True) or {}
  sku = (data.get("sku") or "").strip()
  name = (data.get("name") or "").strip()
  item_code = int(data.get("item_code", 1))
  category = (data.get("category") or "General").strip()
  unit_price = float(data.get("unit_price", 0.0))
  reorder_level = int(data.get("reorder_level", 15))
  store_id = int(data.get("store_id", 1))
  opening_stock = int(data.get("opening_stock", 0))

  if not sku or not name:
    return jsonify({"error": "SKU and product name are required."}), 400

  conn = get_connection()
  try:
    cur = conn.cursor()
    now = datetime.now(timezone.utc).isoformat()
    cur.execute(
        """
            INSERT INTO products (sku, name, item_code, category, unit_price, reorder_level, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
        (sku, name, item_code, category, unit_price, reorder_level, now),
    )
    product_id = cur.lastrowid

    cur.execute(
        """
            INSERT INTO inventory
            (product_id, store_id, opening_stock, purchased_stock, sold_stock, closing_stock, updated_at)
            VALUES (?, ?, ?, 0, 0, ?, ?)
            """,
        (product_id, store_id, opening_stock, opening_stock, now),
    )
    conn.commit()
    return (
        jsonify({"message": "Product created.", "product_id": product_id}),
        201,
    )
  except Exception as exc:
    return jsonify({"error": str(exc)}), 400
  finally:
    conn.close()


@app.get("/api/stock")
@token_required
def get_stock():
  store_id = request.args.get("store_id", type=int)
  query = """
        SELECT i.id, i.store_id, i.product_id, p.sku, p.name AS product_name,
               p.category, p.reorder_level, i.opening_stock, i.purchased_stock,
               i.sold_stock, i.closing_stock, i.updated_at
        FROM inventory i
        JOIN products p ON p.id = i.product_id
        WHERE 1=1
    """
  params = []
  if store_id:
    query += " AND i.store_id = ?"
    params.append(store_id)
  query += " ORDER BY i.store_id ASC, p.id ASC"

  conn = get_connection()
  try:
    cur = conn.cursor()
    cur.execute(query, params)
    rows = []
    for r in cur.fetchall():
      item = dict(r)
      item["status"] = (
          "Low Stock" if item["closing_stock"] <= item["reorder_level"] else "Healthy"
      )
      rows.append(item)
    return jsonify({"stock": rows})
  finally:
    conn.close()


@app.post("/api/stock/movement")
@token_required
def stock_movement():
  data = request.get_json(silent=True) or {}
  product_id = data.get("product_id")
  store_id = int(data.get("store_id", 1))
  movement_type = (data.get("movement_type") or "purchase").strip().lower()
  quantity = int(data.get("quantity", 0))

  if not product_id or quantity <= 0:
    return jsonify(
        {"error": "Valid product_id and quantity (> 0) are required."}
    ), 400

  conn = get_connection()
  try:
    cur = conn.cursor()
    now = datetime.now(timezone.utc).isoformat()
    cur.execute(
        "SELECT id, opening_stock, purchased_stock, sold_stock FROM inventory WHERE product_id = ? AND store_id = ?",
        (product_id, store_id),
    )
    inv = cur.fetchone()

    if not inv:
      opening = quantity if movement_type == "opening" else 0
      purchased = quantity if movement_type == "purchase" else 0
      sold = quantity if movement_type == "sale" else 0
      closing = opening + purchased - sold
      cur.execute(
          """
                INSERT INTO inventory
                (product_id, store_id, opening_stock, purchased_stock, sold_stock, closing_stock, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
          (product_id, store_id, opening, purchased, sold, closing, now),
      )
    else:
      opening = inv["opening_stock"]
      purchased = inv["purchased_stock"]
      sold = inv["sold_stock"]

      if movement_type == "purchase":
        purchased += quantity
      elif movement_type == "sale":
        sold += quantity
      elif movement_type == "opening":
        opening += quantity
      else:
        return jsonify({
            "error": (
                "movement_type must be 'purchase', 'sale', or 'opening'."
            )
        }), 400

      closing = opening + purchased - sold
      cur.execute(
          """
                UPDATE inventory
                SET opening_stock = ?, purchased_stock = ?, sold_stock = ?, closing_stock = ?, updated_at = ?
                WHERE id = ?
                """,
          (opening, purchased, sold, closing, now, inv["id"]),
      )

    conn.commit()
    return jsonify({"message": "Stock movement updated successfully."})
  finally:
    conn.close()


@app.get("/api/reports/summary")
@token_required
def reports_summary():
  conn = get_connection()
  try:
    cur = conn.cursor()
    cur.execute("""
            SELECT p.id, p.sku, p.name, p.category,
                   COALESCE(SUM(s.quantity_sold), 0) AS total_units_sold,
                   COALESCE(SUM(s.revenue), 0) AS total_revenue
            FROM products p
            LEFT JOIN sales_history s ON s.product_id = p.id
            GROUP BY p.id, p.sku, p.name, p.category
            ORDER BY total_revenue DESC
        """)
    by_product = [dict(r) for r in cur.fetchall()]
    return jsonify({"by_product": by_product})
  finally:
    conn.close()


if __name__ == "__main__":
  app.run(host="0.0.0.0", port=5000, debug=True)