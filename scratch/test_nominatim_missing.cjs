const http = require('https');

async function getOSMID(query) {
    return new Promise((resolve) => {
        const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5`;
        const options = {
            headers: {
                'User-Agent': 'TripMapBoundaryFetcher/2.0'
            }
        };
        http.get(url, options, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => {
                try {
                    const json = JSON.parse(data);
                    resolve(json);
                } catch (e) {
                    resolve({ error: 'JSON Parse Error' });
                }
            });
        }).on('error', (e) => {
            resolve({ error: e.message });
        });
    });
}

async function run() {
    const queries = [
        "Tân Thanh, Thanh Liêm, Ninh Bình, Việt Nam",
        "Thanh Bình, Thanh Liêm, Ninh Bình, Việt Nam",
        "Thị trấn Tân Thanh, Thanh Liêm, Ninh Bình, Việt Nam",
        "Tân Thanh, Thanh Liêm, Việt Nam",
        "Thanh Bình, Thanh Liêm, Việt Nam",
        "Liêm Sơn, Thanh Liêm, Ninh Bình, Việt Nam",
        "Thanh Thủy, Thanh Liêm, Ninh Bình, Việt Nam"
    ];

    for (const q of queries) {
        console.log(`\n--- Searching: "${q}" ---`);
        const results = await getOSMID(q);
        if (Array.isArray(results)) {
            if (results.length === 0) {
                console.log("No results found.");
            } else {
                results.forEach((r, idx) => {
                    console.log(`[${idx + 1}] ID: ${r.osm_id} (${r.osm_type}) | Class: ${r.class} | Type: ${r.type}\n    Name: ${r.display_name}`);
                });
            }
        } else {
            console.log("Error:", results.error);
        }
        await new Promise(r => setTimeout(r, 1000));
    }
}

run();
