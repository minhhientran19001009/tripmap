<?php

use App\Models\Relic;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

Route::get('/relics', function () {
    return Relic::with('historicalPeriod')
        ->where('status', 'active')
        ->get()
        ->map(function ($relic) {
            return [
                'id' => $relic->id,
                'name' => $relic->name,
                'relic_category' => $relic->relic_category,
                'relic_type' => $relic->relic_type,
                'construction_year' => $relic->construction_year,
                'approved_year' => $relic->approved_year,
                'address' => $relic->address,
                'lat' => (float) $relic->lat,
                'lng' => (float) $relic->lng,
                'image' => $relic->image ? (Str::startsWith($relic->image, 'http') ? $relic->image : url('/api/storage/' . $relic->image)) : null,
                'historical_period_id' => $relic->historical_period_id,
                'historical_period_name' => $relic->historicalPeriod?->name,
                'administrative_unit_id' => $relic->administrative_unit_id,
                'description' => $relic->description,
                'images_360' => $relic->images_360 ? array_map(function ($item) {
                    return [
                        'title' => $item['title'] ?? '',
                        'type' => $item['type'] ?? 'upload',
                        'upload' => !empty($item['upload']) ? url('/api/storage/' . $item['upload']) : null,
                        'url' => $item['url'] ?? null,
                    ];
                }, $relic->images_360) : [],
            ];
        });
});

Route::get('/storage/{path}', function (string $path) {
    if (!Storage::disk('public')->exists($path)) {
        abort(404);
    }

    $filePath = Storage::disk('public')->path($path);

    return response()->file($filePath, [
        'Access-Control-Allow-Origin' => '*',
        'Access-Control-Allow-Methods' => 'GET, HEAD, OPTIONS',
        'Access-Control-Allow-Headers' => 'Origin, Content-Type, Accept, Authorization, X-Requested-With',
    ]);
})->where('path', '.*');

Route::get('/provinces', function () {
    return \App\Models\Province::orderBy('name')->get(['code', 'name', 'full_name', 'latitude', 'longitude']);
});

Route::get('/provinces/{code}/wards', function (string $code) {
    return \App\Models\AdministrativeUnit::where('province_code', $code)
        ->orderBy('name')
        ->get(['id', 'code', 'name', 'type', 'latitude', 'longitude', 'district_name']);
});

Route::get('/provinces/{code}/boundary', function (string $code) {
    $geojsonBaseDir = base_path('../scratch/vietnamese-provinces-database/json/geojson');
    $directories = glob($geojsonBaseDir . '/' . $code . '_*');
    if (!empty($directories)) {
        $dirPath = $directories[0];
        $dirName = basename($dirPath);
        $filePath = $dirPath . '/' . $dirName . '.geojson';
        if (file_exists($filePath)) {
            return response()->file($filePath, [
                'Content-Type' => 'application/json',
                'Access-Control-Allow-Origin' => '*',
                'Access-Control-Allow-Methods' => 'GET, OPTIONS',
            ]);
        }
    }
    return response()->json(['error' => 'Province boundary not found'], 404);
});


Route::get('/administrative-units/{id}', function (int $id) {
    $unit = \App\Models\AdministrativeUnit::findOrFail($id);
    return [
        'id' => $unit->id,
        'code' => $unit->code,
        'name' => $unit->name,
        'type' => $unit->type,
        'lat' => (float) $unit->latitude,
        'lng' => (float) $unit->longitude,
        'link' => $unit->link,
        'boundary' => $unit->boundary_data,
    ];
});

Route::get('/administrative-units', function () {
    // Trả về danh sách xã của Ninh Bình (37) để tương thích ngược
    return \App\Models\AdministrativeUnit::where('province_code', '37')
        ->get()
        ->map(function ($unit) {
            return [
                'id' => $unit->id,
                'name' => $unit->name,
                'type' => $unit->type,
                'lat' => (float) $unit->latitude,
                'lng' => (float) $unit->longitude,
                'link' => $unit->link,
                'boundary' => $unit->boundary_data,
            ];
        });
});

