const fs = require('fs');

async function renameProducts() {
    const baseUrl = 'http://localhost:8080/api/v1';

    try {
        console.log("Fetching all products...");
        const res = await fetch(`${baseUrl}/product/product-list`);
        const data = await res.json();
        const products = Array.isArray(data) ? data : (data.data || []);

        let updatedCount = 0;

        for (const product of products) {
            // Check if the name ends with a space followed by a number (1 to 50)
            const match = product.name.match(/^(.*) \d+$/);
            if (match) {
                const originalName = match[1]; // The name without the number

                const updateReq = {
                    code: product.code,
                    name: originalName,
                    description: product.description
                };

                try {
                    const updateRes = await fetch(`${baseUrl}/product/update/${product.id}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(updateReq)
                    });

                    if (updateRes.ok) {
                        console.log(`Renamed: "${product.name}" -> "${originalName}"`);
                        updatedCount++;
                    } else {
                        console.error(`Failed to rename ${product.name}`);
                    }
                } catch (err) {
                    console.error(`Error updating product ${product.id}`, err);
                }
            }
        }

        console.log(`Successfully renamed ${updatedCount} products.`);
    } catch (e) {
        console.error("Failed to fetch products or process rename:", e);
    }
}

renameProducts();
