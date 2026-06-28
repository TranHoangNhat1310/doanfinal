import os
import pandas as pd
import numpy as np
from sqlalchemy import create_engine, text
from dotenv import load_dotenv

load_dotenv()

DB_SERVER   = os.getenv("DB_SERVER",   "localhost")
DB_PORT     = os.getenv("DB_PORT",     "1433")
DB_NAME     = os.getenv("DB_NAME",     "final")
DB_USER     = os.getenv("DB_USER",     "admin")
DB_PASSWORD = os.getenv("DB_PASSWORD", "123456")

CONNECTION_STRING = (
    f"mssql+pyodbc://{DB_USER}:{DB_PASSWORD}@{DB_SERVER}:{DB_PORT}/{DB_NAME}"
    "?driver=ODBC+Driver+18+for+SQL+Server&TrustServerCertificate=yes"
)

def get_engine():
    return create_engine(CONNECTION_STRING, fast_executemany=True)

def generate_views():
    engine = get_engine()
    print("Fetching orders and products...")
    
    # Lấy các giao dịch mua hàng
    with engine.connect() as conn:
        purchases = pd.read_sql(text("""
            SELECT o.customer_id, od.product_detail_id
            FROM order_detail od
            JOIN orders o ON od.order_id = o.id
            WHERE o.customer_id IS NOT NULL AND od.deleted = 0
        """), conn)
        
        products = pd.read_sql(text("SELECT id FROM product_detail WHERE deleted = 0"), conn)
        customers = pd.read_sql(text("SELECT id FROM customer WHERE deleted = 0"), conn)

    np.random.seed(42)
    view_data = []

    # 1. Nếu đã mua, chắc chắn phải xem (số lần xem ngẫu nhiên từ 3 đến 15)
    for _, row in purchases.iterrows():
        customer_id = row['customer_id']
        product_detail_id = row['product_detail_id']
        views = np.random.randint(3, 16)
        view_data.append({'customer_id': customer_id, 'product_detail_id': product_detail_id, 'view_count': views})

    # 2. Sinh ngẫu nhiên thêm các lượt xem cho những sản phẩm chưa mua
    # Lấy danh sách id
    product_ids = products['id'].tolist()
    customer_ids = purchases['customer_id'].unique() # Chỉ tạo cho những khách có hoạt động, hoặc tất cả
    
    if len(customer_ids) == 0:
        customer_ids = customers['id'].tolist()
        
    print(f"Generating random views for {len(customer_ids)} customers and {len(product_ids)} products...")
    
    for cid in customer_ids:
        # Mỗi khách hàng sẽ xem ngẫu nhiên thêm 5-20 sản phẩm khác
        num_random_views = np.random.randint(5, 21)
        random_products = np.random.choice(product_ids, size=num_random_views, replace=False)
        for pid in random_products:
            views = np.random.randint(1, 6) # Xem ít hơn so với mua
            view_data.append({'customer_id': cid, 'product_detail_id': pid, 'view_count': views})

    # Tạo DataFrame và gộp các bản ghi trùng lặp (nếu có)
    df_views = pd.DataFrame(view_data)
    if not df_views.empty:
        df_views = df_views.groupby(['customer_id', 'product_detail_id'], as_index=False).sum()
        
        # Lưu ra CSV
        output_path = os.path.join(os.path.dirname(__file__), 'views_log.csv')
        df_views.to_csv(output_path, index=False)
        print(f"Generated {len(df_views)} view records successfully to {output_path}.")
    else:
        print("No data to generate.")

if __name__ == '__main__':
    generate_views()
