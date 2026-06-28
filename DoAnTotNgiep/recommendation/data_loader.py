"""
data_loader.py
Kết nối MSSQL và load dữ liệu cho hệ thống gợi ý sản phẩm.
"""
import os
import pandas as pd
from sqlalchemy import create_engine, text
from dotenv import load_dotenv

load_dotenv()

# ──────────────────────────────────────────────
# Cấu hình kết nối DB (khớp với application.properties)
# ──────────────────────────────────────────────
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


# ──────────────────────────────────────────────
# Load lịch sử mua hàng (dùng cho Collaborative Filtering)
# ──────────────────────────────────────────────
PURCHASE_QUERY = text("""
    SELECT
        o.customer_id,
        od.product_detail_id  AS product_detail_id,
        SUM(od.quantity)     AS total_qty
    FROM order_detail od
    JOIN orders o ON od.order_id = o.id
    WHERE
        o.customer_id IS NOT NULL
        AND od.deleted = 0
        AND o.status IN ('DELIVERED', 'COMPLETED')
    GROUP BY o.customer_id, od.product_detail_id
""")

def load_implicit_feedback() -> pd.DataFrame:
    """
    Tính toán Implicit Feedback theo công thức:
    r = 1 * [đã mua] + 0.3 * [đã xem] + 0.2 * (số lần xem / max(số lần xem))
    Trả về DataFrame: [customer_id, product_detail_id, rating]
    """
    try:
        engine = get_engine()
        with engine.connect() as conn:
            df_purchases = pd.read_sql(PURCHASE_QUERY, conn)
            
        if not df_purchases.empty:
            df_purchases['bought'] = 1
        else:
            df_purchases = pd.DataFrame(columns=["customer_id", "product_detail_id", "total_qty", "bought"])

        # Đọc dữ liệu lượt xem giả lập
        views_path = os.path.join(os.path.dirname(__file__), 'views_log.csv')
        if os.path.exists(views_path):
            df_views = pd.read_csv(views_path)
            df_views['viewed'] = 1
        else:
            df_views = pd.DataFrame(columns=['customer_id', 'product_detail_id', 'view_count', 'viewed'])

        if not df_purchases.empty and not df_views.empty:
            df_merged = pd.merge(df_views, df_purchases, on=['customer_id', 'product_detail_id'], how='outer')
        elif not df_purchases.empty:
            df_merged = df_purchases.copy()
            df_merged['view_count'] = df_merged['total_qty'].clip(lower=1)
            df_merged['viewed'] = 1
        else:
            df_merged = df_views.copy()
            df_merged['bought'] = 0

        df_merged['bought'] = df_merged['bought'].fillna(0)
        df_merged['viewed'] = df_merged['viewed'].fillna(0)
        df_merged['view_count'] = df_merged['view_count'].fillna(0)

        max_views = df_merged['view_count'].max()
        if max_views == 0 or pd.isna(max_views):
            max_views = 1

        df_merged['rating'] = (1.0 * df_merged['bought']) + (0.3 * df_merged['viewed']) + (0.2 * (df_merged['view_count'] / max_views))

        return df_merged[['customer_id', 'product_detail_id', 'rating']]
    except Exception as e:
        print(f"[DataLoader] load_implicit_feedback error: {e}")
        return pd.DataFrame(columns=["customer_id", "product_detail_id", "rating"])



# ──────────────────────────────────────────────
# Load đặc trưng sản phẩm (dùng cho Content-Based Filtering)
# ──────────────────────────────────────────────
PRODUCT_QUERY = text("""
    SELECT
        pd.id              AS product_detail_id,
        pd.price,
        p.name             AS product_name,
        s.name             AS size_name,
        c.name             AS color_name,
        tex.name           AS texture_name,
        ori.name           AS origin_name,
        b.name             AS brand_name,
        col.name           AS collar_name,
        sl.name            AS sleeve_name,
        st.name            AS style_name,
        mat.name           AS material_name,
        th.name            AS thickness_name,
        ela.name           AS elasticity_name
    FROM product_detail pd
    LEFT JOIN product    p   ON pd.product_id   = p.id
    LEFT JOIN size       s   ON pd.size_id       = s.id
    LEFT JOIN color      c   ON pd.color_id      = c.id
    LEFT JOIN texture    tex ON pd.texture_id    = tex.id
    LEFT JOIN origin     ori ON pd.origin_id     = ori.id
    LEFT JOIN brand      b   ON pd.brand_id      = b.id
    LEFT JOIN collar     col ON pd.collar_id     = col.id
    LEFT JOIN sleeve     sl  ON pd.sleeve_id     = sl.id
    LEFT JOIN style      st  ON pd.style_id      = st.id
    LEFT JOIN material   mat ON pd.material_id   = mat.id
    LEFT JOIN thickness  th  ON pd.thickness_id  = th.id
    LEFT JOIN elasticity ela ON pd.elasticity_id = ela.id
    WHERE pd.deleted = 0
      AND p.deleted  = 0
      AND pd.quantity > 0
""")

def load_product_features() -> pd.DataFrame:
    """
    Trả về DataFrame: [product_detail_id, price, brand_name, material_name, ...]
    """
    try:
        engine = get_engine()
        with engine.connect() as conn:
            df = pd.read_sql(PRODUCT_QUERY, conn)
        return df
    except Exception as e:
        print(f"[DataLoader] load_product_features error: {e}")
        return pd.DataFrame()


# ──────────────────────────────────────────────
# Top-selling products (fallback khi chưa đăng nhập hoặc CF thất bại)
# ──────────────────────────────────────────────
TOP_SELLING_QUERY = text("""
    SELECT TOP(:limit)
        od.product_detail_id AS product_detail_id,
        SUM(od.quantity)    AS total_sold
    FROM order_detail od
    JOIN orders o ON od.order_id = o.id
    WHERE od.deleted = 0
      AND o.status IN ('DELIVERED', 'COMPLETED')
    GROUP BY od.product_detail_id
    ORDER BY total_sold DESC
""")

def load_top_selling(limit: int = 10) -> list:
    """
    Trả về list product_detail_id bán chạy nhất.
    """
    try:
        engine = get_engine()
        with engine.connect() as conn:
            df = pd.read_sql(TOP_SELLING_QUERY, conn, params={"limit": limit})
        return df["product_detail_id"].tolist()
    except Exception as e:
        print(f"[DataLoader] load_top_selling error: {e}")
        return []
