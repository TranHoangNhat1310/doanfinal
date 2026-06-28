const fs = require('fs');

async function seedProducts() {
    const baseUrl = 'http://localhost:8080/api/v1';

    async function fetchList(endpoint) {
        try {
            const res = await fetch(`${baseUrl}${endpoint}`);
            const data = await res.json();
            return Array.isArray(data) ? data : (data.data || []);
        } catch (e) {
            console.error(`Error fetching ${endpoint}`, e);
            return [];
        }
    }

    async function deleteProduct(id) {
        try {
            await fetch(`${baseUrl}/product/delete/${id}`, { method: 'DELETE' });
            console.log(`Deleted product ID: ${id}`);
        } catch (e) {
            console.error(`Error deleting product ${id}`, e);
        }
    }

    console.log("Fetching existing data...");
    const existingProducts = await fetchList('/product/product-list');
    
    // Soft-delete all existing test products
    console.log(`Soft-deleting ${existingProducts.length} existing products...`);
    for (const p of existingProducts) {
        await deleteProduct(p.id);
    }

    const brands = await fetchList('/brand/brand-list');
    const origins = await fetchList('/origin/origin-list');
    const styles = await fetchList('/style/style-list');
    const collars = await fetchList('/collar/collar-list');
    const sleeves = await fetchList('/sleeve/sleeve-list');
    const thicknesses = await fetchList('/thickness/thickness-list');
    const textures = await fetchList('/texture/texture-list');
    const elasticities = await fetchList('/elasticity/elasticity-list');
    const colors = await fetchList('/color/color-list');
    const sizes = await fetchList('/size/size-list');
    const materials = await fetchList('/material/material-list');

    const getRandom = (arr) => arr && arr.length ? arr[Math.floor(Math.random() * arr.length)] : { id: 1 };
    const generateUUID = () => require('crypto').randomUUID();

    const productNames = [
        "Áo thun nam tay ngắn thể thao",
        "Áo sơ mi nam công sở cao cấp",
        "Quần jean nam ống suông",
        "Quần kaki túi hộp phong cách",
        "Áo khoác gió chống nước",
        "Áo len cổ lọ nam mùa đông",
        "Quần short thể thao co giãn",
        "Áo polo nam thanh lịch",
        "Quần âu nam cạp chun",
        "Áo hoodie nỉ bông ấm áp",
        "Áo thun polo nam phối viền",
        "Quần đùi chạy bộ nam",
        "Áo khoác denim nam cá tính",
        "Quần jogger nam nỉ dệt",
        "Áo tank top nam tập gym",
        "Áo sơ mi lụa tơ tằm nam",
        "Quần dài nỉ mặc nhà",
        "Áo khoác bomber nam thời trang",
        "Áo len nam họa tiết",
        "Quần jean rách gối nam",
        "Áo thun oversize nam phong cách Hàn",
        "Quần âu sọc caro nam",
        "Áo dạ nam măng tô dài",
        "Quần tây ống đứng form chuẩn",
        "Áo khoác dù hai lớp",
        "Áo nỉ sweater in logo",
        "Quần short kaki nam đi biển",
        "Áo cổ chữ V ôm body",
        "Quần baggy jeans nam",
        "Áo chống nắng nam có mũ"
    ];

    const imageLinks = [
        "https://res.cloudinary.com/drwg837tu/image/upload/v1781949155/sragsthbzgex2rfjaszu.webp",
        "https://res.cloudinary.com/drwg837tu/image/upload/v1781949155/someotherimage1.jpg",
        "https://res.cloudinary.com/drwg837tu/image/upload/v1781949155/someotherimage2.jpg"
    ];

    console.log(`Creating ${productNames.length} new base products...`);
    const newProductsList = [];
    for (const name of productNames) {
        const pReq = {
            code: generateUUID().substring(0, 5), // Short random code for base product
            name: name,
            description: `<p>Mô tả chi tiết cho sản phẩm <strong>${name}</strong>. Chất lượng cao, phù hợp mọi vóc dáng.</p>`
        };
        try {
            const res = await fetch(`${baseUrl}/product/save`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(pReq)
            });
            if (res.ok) {
                const savedProduct = await res.json();
                newProductsList.push(savedProduct);
            }
        } catch (e) {
            console.error("Failed to create product:", name);
        }
    }

    console.log(`Created ${newProductsList.length} base products.`);

    const newProductDetails = [];
    
    // For each new product, generate 2-3 variations
    for (const product of newProductsList) {
        const numVariations = Math.floor(Math.random() * 2) + 2; // 2 to 3
        
        for (let i = 0; i < numVariations; i++) {
            const detail = {
                id: Date.now() + Math.floor(Math.random() * 1000000),
                code: generateUUID(),
                product: product,
                color: getRandom(colors),
                size: getRandom(sizes),
                brand: getRandom(brands),
                origin: getRandom(origins),
                style: getRandom(styles),
                collar: getRandom(collars),
                sleeve: getRandom(sleeves),
                thickness: getRandom(thicknesses),
                texture: getRandom(textures),
                elasticity: getRandom(elasticities),
                material: getRandom(materials),
                price: Math.floor(Math.random() * 50 + 10) * 10000, // 100k - 600k
                quantity: Math.floor(Math.random() * 100) + 10,
                mass: Math.floor(Math.random() * 300) + 200,
                images: [
                    {
                        id: Date.now() + Math.floor(Math.random() * 1000000),
                        code: generateUUID(),
                        url: imageLinks[Math.floor(Math.random() * imageLinks.length)],
                        deleted: false,
                        createdDate: new Date().toISOString(),
                        modifiedDate: new Date().toISOString()
                    }
                ],
                deleted: false,
                createdDate: new Date().toISOString(),
                modifiedDate: new Date().toISOString()
            };
            newProductDetails.push(detail);
        }
    }

    console.log(`Sending ${newProductDetails.length} variations to server...`);
    try {
        const res = await fetch(`${baseUrl}/productDetails/saveAll`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newProductDetails)
        });
        
        if (res.ok) {
            console.log("Successfully seeded database with 30 realistic products and their variations!");
        } else {
            console.error("Failed to add variations", res.status, await res.text());
        }
    } catch (e) {
        console.error("Request failed", e);
    }
}

seedProducts();
