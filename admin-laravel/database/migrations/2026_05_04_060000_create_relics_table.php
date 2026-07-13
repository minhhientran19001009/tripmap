<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('relics', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('relic_category')->default('national'); // special_national, national, provincial
            $table->string('relic_type')->default('other'); // pagoda, temple, church, citadel, battleground, other
            $table->foreignId('historical_period_id')->nullable()->constrained('historical_periods')->onDelete('set null');
            $table->string('construction_year')->nullable();
            $table->integer('approved_year')->nullable();
            $table->string('address')->nullable();
            $table->decimal('lat', 10, 7)->nullable();
            $table->decimal('lng', 10, 7)->nullable();
            $table->string('image')->nullable();
            $table->foreignId('administrative_unit_id')->nullable()->constrained('administrative_units')->onDelete('set null');
            $table->string('status')->default('active'); // active, maintenance
            $table->text('description')->nullable();
            $table->text('history_details')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('relics');
    }
};
