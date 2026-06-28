import pyodbc
conn_str = 'DRIVER={ODBC Driver 18 for SQL Server};SERVER=localhost;PORT=1433;DATABASE=final;UID=admin;PWD=123456;TrustServerCertificate=yes'
conn = pyodbc.connect(conn_str)
cursor = conn.cursor()

# Check top selling
try:
    cursor.execute("""
        SELECT TOP(10) od.product_detail_id, SUM(od.quantity) as sum_qty
        FROM order_detail od
        JOIN orders o ON od.order_id = o.id
        WHERE od.deleted = 0
          AND o.status IN ('DELIVERED', 'COMPLETED')
        GROUP BY od.product_detail_id
        ORDER BY SUM(od.quantity) DESC
    """)
    rows = cursor.fetchall()
    print("Top Selling ProductDetail IDs:", rows)
except Exception as e:
    print("Top selling error:", e)

# Check newest
cursor.execute("""
    SELECT TOP(10) id
    FROM product_detail
    WHERE deleted = 0
    ORDER BY id DESC
""")
rows = cursor.fetchall()
print("Newest ProductDetail IDs:", rows)

conn.close()
