const fs = require('fs');

async function completelyChangeNames() {
    const baseUrl = 'http://localhost:8080/api/v1';

    try {
        console.log("Fetching all products...");
        const res = await fetch(`${baseUrl}/product/product-list`);
        const data = await res.json();
        const products = Array.isArray(data) ? data : (data.data || []);

        const targetProducts = products.filter(p => p.name.includes('(Mẫu mới)'));

        const brandNewNames = [
            "Áo thun thể thao Dri-Fit",
            "Quần short dù nam tập gym",
            "Áo polo nam họa tiết kẻ sọc",
            "Quần jean ống suông rách nhẹ",
            "Áo khoác dù bomber trơn",
            "Áo len cổ lọ dệt kim nam",
            "Quần kaki túi xéo cơ bản",
            "Bộ thể thao nỉ nam cao cấp",
            "Áo sơ mi đũi nam cổ trụ",
            "Quần đùi cotton nam mặc nhà",
            "Áo khoác gió thể thao nam",
            "Quần âu nam dáng ôm Hàn Quốc",
            "Áo hoodie nam form rộng chữ nổi",
            "Áo thun tay dài nam mùa thu",
            "Quần jogger dù nam bo gấu",
            "Áo ba lỗ nam tập thể hình",
            "Sơ mi nam tay ngắn họa tiết biển",
            "Quần đùi jean nam thời trang",
            "Áo khoác phao nam trần bông",
            "Áo dạ tweed nam sang trọng",
            "Quần tây nam kẻ caro chìm",
            "Áo len nam cổ chữ V viền màu",
            "Quần kaki túi hộp nam dã ngoại",
            "Áo thun polo nam cổ bẻ viền",
            "Quần short nỉ nam viền hông",
            "Áo khoác da nam lót lông ấm",
            "Sơ mi nhung tăm nam Vintage",
            "Quần âu ống rộng nam xếp ly",
            "Áo nỉ sweater nam in hình",
            "Áo chống nắng nam kèm khẩu trang",
            // Extras just in case
            "Áo tank top nam dạo phố",
            "Quần bò nam wash rách",
            "Áo thun nam dệt kim cao cấp"
        ];

        let updatedCount = 0;

        for (let i = 0; i < targetProducts.length; i++) {
            const product = targetProducts[i];
            const newName = brandNewNames[i] || `Sản phẩm thời trang mới ${i}`;
            
            const updateReq = {
                code: product.code,
                name: newName,
                description: product.description.replace('(Mẫu mới)', '')
            };

            try {
                const updateRes = await fetch(`${baseUrl}/product/update/${product.id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(updateReq)
                });

                if (updateRes.ok) {
                    console.log(`Completely Renamed: "${product.name}" -> "${newName}"`);
                    updatedCount++;
                } else {
                    console.error(`Failed to rename ${product.name}`);
                }
            } catch (err) {
                console.error(`Error updating product ${product.id}`, err);
            }
        }

        console.log(`Successfully renamed ${updatedCount} products with completely new names.`);
    } catch (e) {
        console.error("Failed to fetch products or process rename:", e);
    }
}

completelyChangeNames();
