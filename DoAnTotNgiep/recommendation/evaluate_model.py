import numpy as np
import pandas as pd
from collections import defaultdict
from surprise import Dataset, Reader, SVD
from surprise.model_selection import train_test_split
from surprise import accuracy

from data_loader import load_implicit_feedback
from recommender import HybridRecommender

def evaluate_cf():
    print("--- DANH GIA COLLABORATIVE FILTERING (SVD) ---")
    df = load_implicit_feedback()
    if df.empty or 'rating' not in df.columns:
        print("Khong du du lieu de danh gia.")
        return None

    min_rating = df['rating'].min()
    max_rating = df['rating'].max()
    if max_rating == min_rating:
        max_rating = min_rating + 1.0

    reader = Reader(rating_scale=(min_rating, max_rating))
    dataset = Dataset.load_from_df(df[['customer_id', 'product_detail_id', 'rating']], reader)
    
    # Chia 80% train, 20% test
    trainset, testset = train_test_split(dataset, test_size=0.2, random_state=42)
    
    algo = SVD(n_factors=100, random_state=42)
    algo.fit(trainset)
    predictions = algo.test(testset)
    
    # RMSE và MAE
    rmse = accuracy.rmse(predictions, verbose=False)
    mae = accuracy.mae(predictions, verbose=False)
    
    print(f"RMSE (Root Mean Square Error) = {rmse:.4f}")
    print(f"MAE (Mean Absolute Error)     = {mae:.4f}")
    
    return predictions

def precision_recall_at_k(predictions, k=10, threshold=1.0):
    """
    Tính Precision@K và Recall@K.
    Sản phẩm liên quan (relevant) là sản phẩm có rating thực tế >= threshold.
    """
    user_est_true = defaultdict(list)
    for uid, _, true_r, est, _ in predictions:
        user_est_true[uid].append((est, true_r))
        
    precisions = dict()
    recalls = dict()
    
    for uid, user_ratings in user_est_true.items():
        # Sắp xếp theo điểm dự đoán giảm dần
        user_ratings.sort(key=lambda x: x[0], reverse=True)
        
        # Số lượng relevant items
        n_rel = sum((true_r >= threshold) for (_, true_r) in user_ratings)
        
        # Số lượng recommended items trong top k
        n_rec_k = sum((est >= threshold) for (est, _) in user_ratings[:k])
        
        # Số lượng items vừa recommended trong top k vừa relevant
        n_rel_and_rec_k = sum(((true_r >= threshold) and (est >= threshold)) for (est, true_r) in user_ratings[:k])
        
        # Precision@K
        precisions[uid] = n_rel_and_rec_k / k if k != 0 else 0
        
        # Recall@K
        recalls[uid] = n_rel_and_rec_k / n_rel if n_rel != 0 else 0
        
    avg_precision = sum(precisions.values()) / len(precisions) if precisions else 0
    avg_recall = sum(recalls.values()) / len(recalls) if recalls else 0
    
    return avg_precision, avg_recall

def evaluate_hybrid():
    print("\n--- DANH GIA HYBRID RECOMMENDER ---")
    recommender = HybridRecommender()
    recommender.train()
    
    users = recommender.purchase_df['customer_id'].unique()[:3]
    if len(users) == 0:
        print("Khong co nguoi dung nao de test goi y.")
        return
        
    for uid in users:
        recs = recommender.recommend_for_user(customer_id=uid, top_n=5)
        print(f"User {uid} - Top 5 Recommendations (Product IDs): {recs}")

if __name__ == "__main__":
    preds = evaluate_cf()
    if preds:
        # Đặt threshold = 0.5 (vì rating của implicit feedback dao động từ 0-1.5, mức >= 0.5 coi như relevant)
        avg_p, avg_r = precision_recall_at_k(preds, k=10, threshold=0.5)
        print(f"Precision@10 = {avg_p:.4f}")
        print(f"Recall@10    = {avg_r:.4f}")
        
    evaluate_hybrid()
