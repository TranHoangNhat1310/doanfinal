import pandas as pd
import random
import os
from data_loader import get_engine

def generate_mock_views_log():
    print("Dang ket noi Database de lay danh sach Product Detail ID...")
    engine = get_engine()
    
    # Lấy danh sách ID sản phẩm có sẵn
    try:
        df_pd = pd.read_sql("SELECT id FROM product_detail WHERE deleted = 0", engine)
        valid_ids = df_pd['id'].tolist()
        print(f"Da lay duoc {len(valid_ids)} san pham co san.")
    except Exception as e:
        print(f"Loi khi truy van DB: {e}")
        return

    if len(valid_ids) < 20:
        print("Khong du san pham de tao mock data.")
        return

    # Chia sản phẩm thành 2 nhóm để tạo quy luật (pattern) cho AI học
    # Nhóm 1: Dành cho User thích thể thao/mùa hè (giả lập)
    group_1_items = valid_ids[:len(valid_ids)//2]
    # Nhóm 2: Dành cho User thích đồ công sở/mùa đông (giả lập)
    group_2_items = valid_ids[len(valid_ids)//2:]

    mock_data = []
    
    print("Bat dau sinh 1000 luot xem gia lap cho 50 nguoi dung...")
    for user_id in range(101, 151): # Tạo 50 user ID từ 101 đến 150
        # Gán User này vào nhóm 1 hoặc nhóm 2
        user_group = 1 if random.random() > 0.5 else 2
        pool = group_1_items if user_group == 1 else group_2_items
        
        # Mỗi user xem ngẫu nhiên 15 - 25 sản phẩm trong nhóm sở thích của mình
        num_views = random.randint(15, 25)
        viewed_items = random.sample(pool, min(num_views, len(pool)))
        
        for item_id in viewed_items:
            # Số lần xem ngẫu nhiên từ 1 đến 5
            view_count = random.randint(1, 5)
            mock_data.append({
                "customer_id": user_id,
                "product_detail_id": item_id,
                "view_count": view_count
            })

    # Tạo DataFrame và lưu ra file
    df_mock = pd.DataFrame(mock_data)
    
    # Lưu đè lên file views_log.csv
    csv_path = os.path.join(os.path.dirname(__file__), 'views_log.csv')
    df_mock.to_csv(csv_path, index=False)
    
    print(f"Da tao thanh cong {len(df_mock)} luot xem ao!")
    print(f"Du lieu duoc luu tai: {csv_path}")
    print("===> BAN HAY CHAY LAI FILE evaluate_model.py DE XEM SU KHAC BIET <===")

if __name__ == "__main__":
    generate_mock_views_log()
