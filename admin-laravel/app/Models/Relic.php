<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class Relic extends Model
{
    protected $guarded = [];

    protected $casts = [
        'images_360' => 'array',
    ];

    protected static function booted()
    {
        static::saving(function ($relic) {
            // 1. Clean up unused fields inside each item of the repeater
            if ($relic->images_360 && is_array($relic->images_360)) {
                $cleaned = [];
                foreach ($relic->images_360 as $item) {
                    $type = $item['type'] ?? 'upload';
                    if ($type === 'upload') {
                        $item['url'] = null;
                    } elseif ($type === 'url') {
                        if (!empty($item['upload'])) {
                            Storage::disk('public')->delete($item['upload']);
                            $item['upload'] = null;
                        }
                    }
                    $cleaned[] = $item;
                }
                $relic->images_360 = $cleaned;
            }

            // 2. Clean up deleted files from the repeater list
            if ($relic->isDirty('images_360')) {
                $oldImages = $relic->getOriginal('images_360');
                if ($oldImages && is_string($oldImages)) {
                    $oldImages = json_decode($oldImages, true);
                }
                $newImages = $relic->images_360;

                if (is_array($oldImages)) {
                    $newUploads = array_filter(array_column($newImages ?? [], 'upload'));
                    foreach ($oldImages as $oldItem) {
                        if (!empty($oldItem['upload']) && !in_array($oldItem['upload'], $newUploads)) {
                            Storage::disk('public')->delete($oldItem['upload']);
                        }
                    }
                }
            }
        });

        static::deleting(function ($relic) {
            // Delete all uploaded images inside the repeater
            if ($relic->images_360 && is_array($relic->images_360)) {
                foreach ($relic->images_360 as $item) {
                    if (!empty($item['upload'])) {
                        Storage::disk('public')->delete($item['upload']);
                    }
                }
            }
            // Delete main image
            if ($relic->image) {
                Storage::disk('public')->delete($relic->image);
            }
        });
    }

    public function historicalPeriod()
    {
        return $this->belongsTo(HistoricalPeriod::class, 'historical_period_id');
    }

    public function administrativeUnit()
    {
        return $this->belongsTo(AdministrativeUnit::class, 'administrative_unit_id');
    }
}
