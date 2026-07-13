export interface Place {
    id: number;
    name: string;
    lat: number;
    lng: number;
    relic_category: 'special_national' | 'national' | 'provincial';
    relic_type: 'pagoda' | 'temple' | 'church' | 'citadel' | 'battleground' | 'other';
    construction_year?: string;
    approved_year?: number;
    address?: string;
    image?: string | null;
    historical_period_id?: number;
    historical_period_name?: string;
    administrative_unit_id?: number;
    description?: string;
    images_360?: Array<{
        title: string;
        type: 'upload' | 'url';
        upload: string | null;
        url: string | null;
    }>;
}

export interface AdminUnit {
    id: number;
    code: string;
    name: string;
    type: string;
    lat: number;
    lng: number;
    district_name?: string | null;
}

export interface Province {
    code: string;
    name: string;
    full_name: string;
    latitude: number | null;
    longitude: number | null;
}

