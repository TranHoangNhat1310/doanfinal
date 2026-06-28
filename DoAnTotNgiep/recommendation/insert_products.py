import pyodbc
from datetime import datetime
import uuid

conn_str = 'DRIVER={ODBC Driver 18 for SQL Server};SERVER=localhost;PORT=1433;DATABASE=final;UID=admin;PWD=123456;TrustServerCertificate=yes'
try:
    conn = pyodbc.connect(conn_str)
    cursor = conn.cursor()

    products = [
        ("Áo sơ mi nam công sở", "Áo sơ mi nam dài tay, chất liệu cotton thoáng mát"),
        ("Áo sơ mi nữ lụa", "Áo sơ mi nữ lụa mát, tay ngắn thanh lịch"),
        ("Áo khoác gió dù", "Áo khoác gió 2 lớp chống nước, chống gió"),
        ("Áo khoác nỉ hoodie", "Áo hoodie nỉ bông ấm áp mùa đông"),
        ("Quần âu nam", "Quần âu dáng slimfit ống đứng"),
        ("Quần jeans skinny", "Quần jeans nữ ôm dáng lưng cao"),
        ("Váy đầm chữ A", "Váy đầm chữ A chất liệu voan nhẹ nhàng"),
        ("Váy đầm dáng suông", "Váy đầm dáng suông thoải mái dạo phố"),
        ("Áo cardigan len nữ", "Áo cardigan len mỏng nhẹ mùa thu đông"),
        ("Quần short kaki nam", "Quần short kaki năng động dạo phố"),
        ("Quần thun thể thao", "Quần thể thao thun co giãn thoải mái"),
        ("Bộ thể thao nam", "Bộ quần áo thể thao thấm hút mồ hôi tốt"),
        ("Set đồ ngủ lụa satin", "Bộ đồ ngủ lụa satin cao cấp mềm mại"),
        ("Áo thun polo cá sấu", "Áo thun polo nam cổ bẻ lịch sự, đi chơi hay đi làm đều đẹp"),
        ("Áo thun oversize", "Áo phông dáng oversize nữ cá tính form rộng"),
        ("Áo khoác denim", "Áo khoác bò nam nữ cực chất"),
        ("Chân váy xòe", "Chân váy xòe vintage dễ thương"),
        ("Quần ống rộng lụa", "Quần ống suông lụa mát mẻ mùa hè"),
        ("Áo len cổ lọ", "Áo len cổ lọ dày dặn giữ ấm"),
        ("Set vest nam", "Bộ vest nam lịch lãm cho công sở và tiệc cưới")
    ]

    count = 0
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    for name, desc in products:
        # Check if product name exists
        cursor.execute("SELECT id FROM product WHERE name = ?", name)
        row = cursor.fetchone()
        if not row:
            # Generate random 8-char code
            code = "SP_" + str(uuid.uuid4()).split("-")[0].upper()
            cursor.execute("""
                INSERT INTO product (code, name, description, deleted, created_date, updated_date)
                VALUES (?, ?, ?, 0, ?, ?)
            """, code, name, desc, now, now)
            count += 1

    conn.commit()
    print(f"Thêm thành công {count} sản phẩm mới vào Database!")
except Exception as e:
    print(f"Lỗi: {e}")
