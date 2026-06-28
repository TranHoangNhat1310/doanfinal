"""
recommender.py
Hybrid Recommendation Engine:
  - Collaborative Filtering (Matrix Factorization - SVD)
  - Content-Based Filtering (TF-IDF, One-Hot Encoding, Min-Max Scaling)
  - Weighted Hybrid: score = alpha * CF + (1 - alpha) * CBF
"""
import numpy as np
import pandas as pd
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.preprocessing import MinMaxScaler
from sklearn.feature_extraction.text import TfidfVectorizer
from surprise import Dataset, Reader, SVD

from data_loader import (
    load_implicit_feedback,
    load_product_features,
    load_top_selling,
)

class HybridRecommender:

    def __init__(self):
        self.purchase_df    = None   # [customer_id, product_detail_id, rating]
        self.product_df     = None   # [product_detail_id, price, brand_name, ...]
        self.svd_model      = None   # Mô hình SVD từ surprise
        self.cbf_sim_matrix = None   # Cosine similarity giữa products (CBF)
        self.product_ids    = []     # Danh sách product_detail_id
        self.top_selling    = []     # Cache top-selling
        self.user_interactions = {}  # Đếm số lần tương tác của từng user
        self.is_trained     = False

    # ────────────────────────────────────────────────────────────
    #  Train / Retrain
    # ────────────────────────────────────────────────────────────
    def train(self):
        print("[Recommender] Loading data...")
        self.purchase_df = load_implicit_feedback()
        self.product_df  = load_product_features()
        self.top_selling = load_top_selling(limit=20)

        if self.product_df.empty:
            print("[Recommender] No product data found.")
            self.is_trained = False
            return

        self._build_cbf()

        if not self.purchase_df.empty:
            self._build_cf()
        else:
            print("[Recommender] No purchase history found; using CBF only.")

        self.is_trained = True
        print("[Recommender] Training completed.")

    # ─────────────── Content-Based Filtering ───────────────────
    def _build_cbf(self):
        """
        Tạo vector đặc trưng bằng cách kết hợp TF-IDF (mô tả),
        One-Hot Encoding (phân loại), và Min-Max Scaling (giá).
        """
        df = self.product_df.copy()

        # 1. TF-IDF cho text (product_name, description)
        text_cols = ["product_name"]
        if "description" in df.columns:
            text_cols.append("description")
            
        for col in text_cols:
            df[col] = df[col].fillna("").astype(str)
            
        df["feature_text"] = df[text_cols].apply(lambda row: " ".join(row.values), axis=1)
        
        tfidf = TfidfVectorizer(analyzer="word", token_pattern=r"[^\s]+")
        tfidf_matrix = tfidf.fit_transform(df["feature_text"])
        tfidf_features = tfidf_matrix.toarray()

        # 2. One-Hot Encoding cho các thuộc tính phân loại
        cat_cols = [
            "brand_name", "material_name", "collar_name", "sleeve_name",
            "style_name", "texture_name", "color_name", "origin_name",
            "thickness_name", "elasticity_name"
        ]
        cat_cols = [c for c in cat_cols if c in df.columns]
        
        for col in cat_cols:
            df[col] = df[col].fillna("Unknown").astype(str)
            
        df_cat = pd.get_dummies(df[cat_cols])
        cat_features = df_cat.values

        # 3. Min-Max Scaling cho giá
        price_features = np.zeros((len(df), 1))
        if "price" in df.columns:
            df["price"] = pd.to_numeric(df["price"], errors="coerce").fillna(0)
            scaler = MinMaxScaler()
            price_features = scaler.fit_transform(df[["price"]])

        # 4. Gộp tất cả các đặc trưng
        combined_features = np.hstack((tfidf_features, cat_features, price_features))
        
        # Tính Cosine Similarity
        self.cbf_sim_matrix = cosine_similarity(combined_features, combined_features)
        self.product_ids = df["product_detail_id"].tolist()
        print(f"[CBF] Built similarity matrix {self.cbf_sim_matrix.shape} for {len(self.product_ids)} products.")

    # ─────────────── Collaborative Filtering ───────────────────
    def _build_cf(self):
        """
        Sử dụng thuật toán SVD để Matrix Factorization trên ma trận Implicit Feedback.
        """
        df = self.purchase_df.copy()
        
        if df.empty or 'rating' not in df.columns:
            print("[CF] Không đủ dữ liệu Implicit Feedback để train SVD.")
            self.svd_model = None
            return

        # Lưu lại số lượt tương tác để áp dụng trọng số động alpha
        self.user_interactions = df.groupby('customer_id').size().to_dict()

        min_rating = df['rating'].min()
        max_rating = df['rating'].max()
        # Đảm bảo rating_scale hợp lệ ngay cả khi max_rating = min_rating
        if max_rating == min_rating:
            max_rating = min_rating + 1.0
            
        reader = Reader(rating_scale=(min_rating, max_rating))
        dataset = Dataset.load_from_df(df[['customer_id', 'product_detail_id', 'rating']], reader)
        
        trainset = dataset.build_full_trainset()
        self.svd_model = SVD(n_factors=100, random_state=42)
        self.svd_model.fit(trainset)
        
        print(f"[CF] SVD trained on {trainset.n_users} users and {trainset.n_items} items.")

    # ────────────────────────────────────────────────────────────
    #  Public API: Gợi ý theo user (Hybrid)
    # ────────────────────────────────────────────────────────────
    def recommend_for_user(self, customer_id: int, top_n: int = 10) -> list:
        """
        Trả về list product_detail_id gợi ý cho customer_id.
        """
        if not self.is_trained:
            return self.top_selling[:top_n]

        cf_scores  = self._cf_score_for_user(customer_id)
        cbf_scores = self._cbf_score_for_user(customer_id)

        all_ids = set(cf_scores.keys()) | set(cbf_scores.keys())

        # Loại bỏ sản phẩm user đã tương tác (hoặc chỉ loại bỏ đã mua)
        interacted = self._get_interacted_by_user(customer_id)
        # Giả định nếu mua thì rating cao nhất (>=1.0), ta loại bỏ những món này
        bought = {pid for pid, r in interacted.items() if r >= 1.0}
        all_ids -= bought

        # Tính alpha dựa trên số lượng tương tác
        interactions = self.user_interactions.get(customer_id, 0)
        if interactions < 5:
            alpha = 0.2
        elif interactions <= 20:
            alpha = 0.5
        else:
            alpha = 0.7

        hybrid = {}
        for pid in all_ids:
            cf_s  = cf_scores.get(pid,  0.0)
            cbf_s = cbf_scores.get(pid, 0.0)
            hybrid[pid] = alpha * cf_s + (1 - alpha) * cbf_s

        if not hybrid:
            return self.top_selling[:top_n]

        sorted_items = sorted(hybrid.items(), key=lambda x: x[1], reverse=True)
        return [int(pid) for pid, _ in sorted_items[:top_n]]

    # ────────────────────────────────────────────────────────────
    #  Public API: Sản phẩm tương tự (CBF thuần)
    # ────────────────────────────────────────────────────────────
    def similar_products(self, product_detail_id: int, top_n: int = 8) -> list:
        """
        Trả về list product_detail_id tương tự với product_detail_id đã cho.
        """
        if self.cbf_sim_matrix is None or product_detail_id not in self.product_ids:
            return [p for p in self.top_selling if p != product_detail_id][:top_n]

        idx = self.product_ids.index(product_detail_id)
        sim_scores = list(enumerate(self.cbf_sim_matrix[idx]))
        sim_scores = sorted(sim_scores, key=lambda x: x[1], reverse=True)

        result = []
        for i, score in sim_scores:
            pid = self.product_ids[i]
            if pid != product_detail_id and score > 0:
                result.append(int(pid))
            if len(result) >= top_n:
                break

        return result

    # ────────────────────────────────────────────────────────────
    #  Internal helpers
    # ────────────────────────────────────────────────────────────
    def _get_interacted_by_user(self, customer_id: int) -> dict:
        """Trả về dict {product_detail_id: rating} cho các tương tác của user"""
        if self.purchase_df is None or self.purchase_df.empty:
            return {}
        user_data = self.purchase_df[self.purchase_df["customer_id"] == customer_id]
        if user_data.empty:
            return {}
        if 'rating' in user_data.columns:
            return dict(zip(user_data["product_detail_id"], user_data["rating"]))
        else:
            return {pid: 1.0 for pid in user_data["product_detail_id"]}

    def _cf_score_for_user(self, customer_id: int) -> dict:
        """
        Điểm CF cho tất cả sản phẩm dùng SVD.
        """
        if not hasattr(self, 'svd_model') or self.svd_model is None:
            return {}

        scores = {}
        for pid in self.product_ids:
            pred = self.svd_model.predict(customer_id, pid)
            scores[pid] = pred.est
            
        # Chuẩn hóa về [0, 1]
        if scores:
            min_val = min(scores.values())
            max_val = max(scores.values())
            if max_val > min_val:
                scores = {k: (v - min_val) / (max_val - min_val) for k, v in scores.items()}
            else:
                scores = {k: 0.5 for k, v in scores.items()}
                
        return scores

    def _cbf_score_for_user(self, customer_id: int) -> dict:
        """
        Dùng profile của user (trung bình có trọng số các SP đã tương tác)
        để tính điểm CBF.
        """
        if self.cbf_sim_matrix is None:
            return {}

        interacted = self._get_interacted_by_user(customer_id)
        if not interacted:
            return {}

        # Trung bình có trọng số của các vector sản phẩm
        agg = np.zeros(len(self.product_ids))
        total_weight = 0.0
        
        for pid, weight in interacted.items():
            if pid in self.product_ids:
                idx = self.product_ids.index(pid)
                agg += self.cbf_sim_matrix[idx] * weight
                total_weight += weight

        if total_weight <= 0:
            return {}

        agg /= total_weight
        scores = {self.product_ids[i]: float(agg[i]) for i in range(len(self.product_ids))}
        return scores

    def get_top_selling(self, top_n: int = 10) -> list:
        return [int(x) for x in self.top_selling[:top_n]]

