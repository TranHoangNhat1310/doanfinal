const fs = require('fs');

async function fixDuplicateNames() {
    const baseUrl = 'http://localhost:8080/api/v1';

    try {
        console.log("Fetching all products...");
        const res = await fetch(`${baseUrl}/product/product-list`);
        const data = await res.json();
        const products = Array.isArray(data) ? data : (data.data || []);

        const oldProducts = products.filter(p => !p.code.startsWith('SP'));
        const newProducts = products.filter(p => p.code.startsWith('SP'));

        const oldNames = oldProducts.map(p => p.name.toLowerCase().trim());
        
        let updatedCount = 0;

        for (const newProd of newProducts) {
            const newNameLower = newProd.name.toLowerCase().trim();
            if (oldNames.includes(newNameLower)) {
                // Collision found! Let's rename the new product
                const originalName = newProd.name;
                const newName = originalName + " (Mẫu mới)";
                
                const updateReq = {
                    code: newProd.code,
                    name: newName,
                    description: newProd.description
                };

                try {
                    const updateRes = await fetch(`${baseUrl}/product/update/${newProd.id}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(updateReq)
                    });

                    if (updateRes.ok) {
                        console.log(`Renamed duplicate: "${originalName}" -> "${newName}"`);
                        updatedCount++;
                    } else {
                        console.error(`Failed to rename ${originalName}`);
                    }
                } catch (err) {
                    console.error(`Error updating product ${newProd.id}`, err);
                }
            }
        }

        if (updatedCount === 0) {
            console.log("No new products share a name with old products.");
        } else {
            console.log(`Successfully fixed ${updatedCount} products with duplicate names.`);
        }
    } catch (e) {
        console.error("Failed to fetch products or process rename:", e);
    }
}

fixDuplicateNames();
