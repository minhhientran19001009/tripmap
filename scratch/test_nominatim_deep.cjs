const http = require('https');

async function getOSMID(query) {
    return new Promise((resolve) => {
        const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=10`;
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
        "Tân Thanh, Hà Nam",
        "Thanh Bình, Hà Nam",
        "Thị trấn Tân Thanh, Hà Nam",
        "Thanh Liêm, Hà Nam",
        "Tân Thanh, Ninh Bình",
        "Thanh Bình, Ninh Bình",
        "Thị trấn Tân Thanh",
        "Thanh Liêm"
    ];

    for (const q of queries) {
        console.log(`\n--- Searching: "${q}" ---`);
        const results = await getOSMID(q);
        if (Array.isArray(results)) {
            const adminResults = results.filter(r => r.osm_type === 'relation' && r.class === 'boundary');
            if (adminResults.length === 0) {
                console.log("No boundary relation found. First raw results:");
                results.slice(0, 2).forEach((r, idx) => {
                    console.log(`  [Raw ${idx + 1}] ID: ${r.osm_id} (${r.osm_type}) | Class: ${r.class} | Name: ${r.display_name}`);
                });
            } else {
                adminResults.forEach((r, idx) => {
                    console.log(`  [Boundary ${idx + 1}] ID: ${r.osm_id} (${r.osm_type}) | Type: ${r.type}\n    Name: ${r.display_name}`);
                });
            }
        } else {
            console.log("Error:", results.error);
        }
        await new Promise(r => setTimeout(r, 1000));
    }
}

run();
