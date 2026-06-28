"""
app.py
Flask API cho Python ML Recommendation Service.
Port: 5000

Endpoints:
  GET /health                              → kiểm tra service đang chạy
  GET /recommend/user/<customer_id>?top_n=10  → Hybrid CF+CBF
  GET /recommend/similar/<product_id>?top_n=8 → Content-Based Similar
  GET /recommend/popular?top_n=10          → Top bán chạy
  POST /retrain                            → Retrain model với data mới
"""
from flask import Flask, jsonify, request
from flask_cors import CORS
from recommender import HybridRecommender
import threading

app = Flask(__name__)
CORS(app)

# ────────────────────────────────────────────
# Khởi tạo và train model khi server start
# ────────────────────────────────────────────
recommender = HybridRecommender()
_train_lock = threading.Lock()


def train_in_background():
    with _train_lock:
        try:
            recommender.train()
        except Exception as e:
            import traceback
            traceback.print_exc()
            print(f"Error during training: {e}")


# Train ngay khi start (chạy trong background thread để không block)
thread = threading.Thread(target=train_in_background, daemon=True)
thread.start()


# ────────────────────────────────────────────
# Health check
# ────────────────────────────────────────────
@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status":     "ok",
        "is_trained": recommender.is_trained
    })


# ────────────────────────────────────────────
# Hybrid recommendation cho user
# ────────────────────────────────────────────
@app.route("/recommend/user/<int:customer_id>", methods=["GET"])
def recommend_for_user(customer_id: int):
    top_n = request.args.get("top_n", 10, type=int)

    if not recommender.is_trained:
        # Trả về danh sách rỗng → Java sẽ fallback về top-selling từ DB
        return jsonify({"recommended_ids": [], "source": "not_trained_yet"})

    ids = recommender.recommend_for_user(customer_id, top_n)
    return jsonify({
        "customer_id":    customer_id,
        "recommended_ids": ids,
        "count":          len(ids),
        "source":         "hybrid_cf_cbf"
    })


# ────────────────────────────────────────────
# Similar products (Content-Based)
# ────────────────────────────────────────────
@app.route("/recommend/similar/<int:product_detail_id>", methods=["GET"])
def similar_products(product_detail_id: int):
    top_n = request.args.get("top_n", 8, type=int)

    if not recommender.is_trained:
        return jsonify({"similar_ids": [], "source": "not_trained_yet"})

    ids = recommender.similar_products(product_detail_id, top_n)
    return jsonify({
        "product_detail_id": product_detail_id,
        "similar_ids":       ids,
        "count":             len(ids),
        "source":            "content_based"
    })


# ────────────────────────────────────────────
# Top-selling (fallback)
# ────────────────────────────────────────────
@app.route("/recommend/popular", methods=["GET"])
def popular():
    top_n = request.args.get("top_n", 10, type=int)
    ids = recommender.get_top_selling(top_n)
    return jsonify({
        "recommended_ids": ids,
        "count":           len(ids),
        "source":          "top_selling"
    })


# ────────────────────────────────────────────
# Retrain (gọi sau khi có đơn hàng mới)
# ────────────────────────────────────────────
@app.route("/retrain", methods=["POST"])
def retrain():
    thread = threading.Thread(target=train_in_background, daemon=True)
    thread.start()
    return jsonify({"message": "Retrain đang chạy trong background"})


# ────────────────────────────────────────────
if __name__ == "__main__":
    print("=" * 50)
    print("  Python ML Recommendation Service")
    print("  Port: 5000")
    print("=" * 50)
    app.run(host="0.0.0.0", port=5000, debug=False)
