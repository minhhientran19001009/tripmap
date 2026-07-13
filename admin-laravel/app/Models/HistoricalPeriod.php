<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HistoricalPeriod extends Model
{
    protected $guarded = [];

    public function relics()
    {
        return $this->hasMany(Relic::class);
    }
}
