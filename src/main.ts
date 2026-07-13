import './style.css'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import Swiper from 'swiper'
import { Navigation, Pagination } from 'swiper/modules'
// @ts-ignore
import 'swiper/css'
// @ts-ignore
import 'swiper/css/navigation'
import 'leaflet-routing-machine'
import 'leaflet.markercluster'
import 'leaflet.markercluster/dist/MarkerCluster.css'
import 'leaflet.markercluster/dist/MarkerCluster.Default.css'

import type { Place, AdminUnit, Province } from './types';
import { initWeatherWidget } from './services/weather';

function removeVietnameseTones(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

// Core Module
class MapApp {
  private map: L.Map
  private markers: L.Marker[] = []
  private places: Place[] = []
  private adminUnits: AdminUnit[] = []
  private provinces: Province[] = []
  private selectedProvinceCode: string = '37' // Ninh Binh default
  private boundaryLayer: L.FeatureGroup = L.featureGroup()
  private boundaries: Record<string, any> = {}
  private locationLayer: L.LayerGroup = L.layerGroup()
  private searchLayer: L.LayerGroup = L.layerGroup()
  private clusterGroup: any
  private baseLayers: Record<string, L.TileLayer> = {}
  private currentBase: string = 'cleanmap'

  // Selection State
  private selectionMarker: L.Marker | null = null
  private currentPlace: Place | null = null

  // Mini Map properties
  private vietnamGeoJSON: any = null
  private currentProvinceGeoJSON: any = null
  private hoverProvinceCode: string | null = null

  constructor() {
    const vietnamBounds = L.latLngBounds(
      L.latLng(4.0, 100.0), // Cực Nam và Tây
      L.latLng(25.0, 120.0) // Cực Bắc và Đông (bao gồm biển đảo Việt Nam)
    );

    this.map = L.map('map', {
      zoomControl: false,
      attributionControl: false,
      // Smooth zoom settings
      zoomAnimation: true,
      zoomAnimationThreshold: 4,
      zoomSnap: 0.25,          // fractional zoom levels = smoother
      zoomDelta: 0.5,          // smaller step per scroll tick
      wheelPxPerZoomLevel: 80, // more pixels needed per level = gentler
      wheelDebounceTime: 20,   // lower debounce = more responsive
      minZoom: 5.5,            // Không cho phép zoom out quá xa
      maxBounds: vietnamBounds,
      maxBoundsViscosity: 1.0  // Bó cứng ranh giới kéo bản đồ chỉ ở Việt Nam
    }).setView([20.54, 105.93], 11)

    this.initBaseLayer()
    initWeatherWidget()
    this.initPlaces()
    this.initSwiper()
    this.initAdminData()
    this.initBoundaryData()
    this.initSearch()
    this.initLayerSwitcher()
    this.initEventListeners()
    this.updateZoomPercent()

    // Init Marker Cluster Group
    this.initClusterGroup()

    // Add layers to map
    this.boundaryLayer.addTo(this.map)
    this.locationLayer.addTo(this.map)
    this.searchLayer.addTo(this.map)
    this.clusterGroup.addTo(this.map)
    this.initTour()
    this.initMiniMap()
  }

  private initBaseLayer() {
    // 1. Google Satellite
    this.baseLayers.satellite = L.tileLayer('https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
      maxZoom: 20,
      attribution: '© Google Maps'
    })

    // 3. Google Roadmap
    this.baseLayers.roadmap = L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      maxZoom: 20,
      attribution: '© Google Maps'
    })

    // 4. Google Roadmap (Clean - No POIs/Labels)
    this.baseLayers.cleanmap = L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&apistyle=s.t%3A2%7Cp.v%3Aoff', {
      maxZoom: 20,
      attribution: '© Google Maps'
    })

    // Add default
    this.baseLayers.cleanmap.addTo(this.map)
  }

  // Removed custom routing logic.


  private initLayerSwitcher() {
    const switcher = document.getElementById('layer-switcher')
    const toggleBtn = document.getElementById('layer-toggle')
    const menu = document.getElementById('layer-menu')
    const options = document.querySelectorAll('.layer-option')
    const currentThumb = document.getElementById('current-layer-thumb')

    if (!toggleBtn || !menu || !currentThumb) return

    const updateOptions = () => {
      options.forEach(opt => {
        const type = opt.getAttribute('data-layer')
        if (type === this.currentBase) {
          (opt as HTMLElement).classList.add('hidden')
        } else {
          (opt as HTMLElement).classList.remove('hidden')
        }
      })
    }

    // Toggle dropdown
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation()
      updateOptions()
      menu.classList.toggle('open')
    })

    // Click outside to close
    document.addEventListener('click', (e) => {
      if (!switcher?.contains(e.target as Node)) {
        menu.classList.remove('open')
      }
    })

    // Handle selection
    options.forEach(opt => {
      opt.addEventListener('click', (e) => {
        e.stopPropagation()
        const type = opt.getAttribute('data-layer')
        if (!type || !this.baseLayers[type] || type === this.currentBase) {
          menu.classList.remove('open')
          return
        }

        // Switch map layer
        this.map.removeLayer(this.baseLayers[this.currentBase])
        this.baseLayers[type].addTo(this.map)
        this.currentBase = type

        // Update main button UI
        currentThumb.innerHTML = opt.innerHTML

        // Update visibility of options
        updateOptions()

        // Close menu
        menu.classList.remove('open')
      })
    })

    // Initial run
    updateOptions()
  }


  private getRelicTypeIcon(type: string): string {
    switch (type) {
      case 'pagoda':
        return 'temple_buddhist';
      case 'temple':
        return 'temple_buddhist';
      case 'church':
        return 'church';
      case 'citadel':
        return 'castle';
      case 'battleground':
        return 'military_tech';
      default:
        return 'museum';
    }
  }

  private getRelicCategoryInfo(category: string) {
    switch (category) {
      case 'special_national':
        return {
          label: 'QG Đặc biệt',
          gradient: 'from-amber-500 via-orange-500 to-rose-600',
          border: 'border-yellow-400 ring-2 ring-yellow-400/50',
          textColor: 'text-yellow-100',
          badgeClass: 'bg-gradient-to-r from-amber-500 to-rose-600 text-white border-yellow-400'
        };
      case 'national':
        return {
          label: 'Quốc gia',
          gradient: 'from-blue-600 to-indigo-700',
          border: 'border-blue-200 ring-2 ring-blue-500/30',
          textColor: 'text-blue-100',
          badgeClass: 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-blue-200'
        };
      case 'provincial':
      default:
        return {
          label: 'Cấp tỉnh',
          gradient: 'from-teal-600 to-emerald-700',
          border: 'border-emerald-200 ring-2 ring-emerald-500/30',
          textColor: 'text-emerald-100',
          badgeClass: 'bg-gradient-to-r from-teal-600 to-emerald-600 text-white border-emerald-200'
        };
    }
  }

  private createCustomIcon(name: string, type: string, category: string) {
    const zoom = this.map ? this.map.getZoom() : 11;
    const catInfo = this.getRelicCategoryInfo(category);
    const iconName = this.getRelicTypeIcon(type);

    if (zoom <= 12) {
      return L.divIcon({
        html: `
          <div class="relative w-8 h-8 rounded-full bg-gradient-to-tr ${catInfo.gradient} ${catInfo.border} shadow-lg flex items-center justify-center text-white active:scale-95 duration-200">
            <span class="material-symbols-outlined text-[16px]">${iconName}</span>
          </div>
        `,
        className: 'custom-cluster-icon-fallback',
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });
    }

    return L.divIcon({
      className: 'bg-transparent border-none',
      html: `
        <div class="flex flex-col items-center group cursor-pointer">
          <div class="relative flex flex-col items-center transform transition-all duration-500 group-hover:-translate-y-2 group-hover:scale-110">
            <!-- Icon bubble -->
            <div class="w-10 h-10 rounded-full bg-gradient-to-tr ${catInfo.gradient} ${catInfo.border} shadow-lg flex items-center justify-center text-white relative z-10">
               <span class="material-symbols-outlined text-[20px] font-semibold">${iconName}</span>
            </div>
            <!-- Small Stem -->
            <div class="w-0.5 h-2 bg-gradient-to-b from-white to-transparent shadow-sm"></div>
          </div>

          <!-- Glassmorphism Label -->
          <div class="relative mt-0.5">
            <div class="absolute inset-0 bg-gradient-to-r from-[#F27024] to-[#ff9d5c] rounded-xl blur-md opacity-10 group-hover:opacity-30 transition-opacity"></div>
            <div class="relative bg-white/95 backdrop-blur-sm px-3 py-1 rounded-xl shadow-[0_4px_12px_rgba(0,0,0,0.1)] border border-white/50 whitespace-nowrap transition-all group-hover:bg-[#F27024] group-hover:border-orange-400 pointer-events-none">
              <span class="text-[11px] font-extrabold tracking-tight text-slate-800 group-hover:text-white transition-colors">
                ${name}
              </span>
            </div>
          </div>

          <!-- Bottom Dot -->
          <div class="w-1.5 h-1.5 bg-[#F27024] rounded-full mt-1 shadow-[0_0_8px_rgba(242,112,36,0.8)] border border-white"></div>
        </div>
      `,
      iconSize: [140, 90],
      iconAnchor: [70, 80]
    });
  }

  private async initPlaces() {
    const listContainer = document.getElementById('places-list')
    if (!listContainer) return

    try {
      const response = await fetch('http://127.0.0.1:8005/api/relics');
      const relics = await response.json();
      this.places = []; // Clear previous data

      relics.forEach((relic: any) => {
        const place: Place = {
          id: relic.id,
          name: relic.name,
          lat: relic.lat,
          lng: relic.lng,
          relic_category: relic.relic_category,
          relic_type: relic.relic_type,
          construction_year: relic.construction_year || 'Đang cập nhật',
          approved_year: relic.approved_year || undefined,
          address: relic.address || 'Đang cập nhật',
          image: relic.image,
          historical_period_id: relic.historical_period_id,
          historical_period_name: relic.historical_period_name || 'Đang cập nhật',
          administrative_unit_id: relic.administrative_unit_id,
          description: relic.description || 'Chưa có mô tả',
          images_360: relic.images_360 || []
        };
        this.places.push(place);

        // Add Marker
        const marker = L.marker([place.lat, place.lng], {
          icon: this.createCustomIcon(place.name, place.relic_type, place.relic_category),
          // @ts-ignore
          place: place
        })
          .on('click', () => {
            this.map.flyTo([place.lat, place.lng], 15)
            this.showDetail(place)
          })
        this.clusterGroup.addLayer(marker)
        this.markers.push(marker)

        // Relic category info for carousel
        const catInfo = this.getRelicCategoryInfo(place.relic_category);
        const imgUrl = place.image || 'https://images.unsplash.com/photo-1590076275577-282435998886?q=80&w=800&auto=format&fit=crop';

        // Add Card to Carousel
        const slide = document.createElement('div')
        slide.className = 'swiper-slide'
        slide.style.width = 'auto'
        slide.innerHTML = `
          <div class="flex-shrink-0 w-44 h-28 rounded-2xl overflow-hidden relative group cursor-pointer shadow-md transition-transform hover:-translate-y-1 border border-white/20">
            <img class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" src="${imgUrl}" alt="${place.name}">
            <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
            <div class="absolute bottom-2 left-3 right-3 flex flex-col pointer-events-none">
              <span class="text-orange-400 text-[9px] uppercase font-bold tracking-wider mb-0.5" style="text-shadow: 0 1px 2px rgba(0,0,0,0.8);">${catInfo.label}</span>
              <p class="text-white text-[11px] font-bold leading-tight drop-shadow-md">${place.name}</p>
            </div>
          </div>
        `
        slide.onclick = () => {
          this.map.flyTo([place.lat, place.lng], 15)
          this.showDetail(place)
        }
        listContainer.appendChild(slide)
      });

      // Re-init swiper after adding slides
      this.initSwiper()

    } catch (error) {
      console.error('Error fetching relics:', error);
    }
  }

  private initSwiper() {
    new Swiper('#hot-places-swiper', {
      modules: [Navigation, Pagination],
      slidesPerView: 'auto',
      spaceBetween: 16,
      freeMode: true,
      grabCursor: true
    })
  }

  private removeAccents(str: string): string {
    return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D")
  }

  private initSearch() {
    const input = document.getElementById('search-input') as HTMLInputElement
    const resultsContainer = document.getElementById('search-results')
    if (!input || !resultsContainer) return

    let debounceTimer: any

    input.oninput = () => {
      clearTimeout(debounceTimer)
      const query = input.value.trim()

      if (query.length < 2) {
        resultsContainer.innerHTML = ''
        resultsContainer.classList.add('hidden')
        resultsContainer.classList.remove('flex')
        return
      }

      debounceTimer = setTimeout(async () => {
        const normalizedQuery = this.removeAccents(query.toLowerCase())

        // 1. Filter local Companies (this.places)
        const matchedPlaces = this.places.filter((p: Place) =>
          this.removeAccents(p.name.toLowerCase()).includes(normalizedQuery)
        )

        // 2. Filter local Admin Units
        const matchedUnits = this.adminUnits.filter(u =>
          this.removeAccents(u.name.toLowerCase()).includes(normalizedQuery)
        )

        // 3. Optional: Search external via Nominatim (limited to Vietnam/Ha Nam)
        let externalResults: any[] = []
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query + ', Hà Nam, Việt Nam')}&limit=3`)
          externalResults = await res.json()
        } catch (e) {
          console.error('Nominatim error:', e)
        }

        this.renderSearchResults(matchedPlaces, matchedUnits, externalResults)
      }, 300)
    }

    // Close results when clicking outside
    document.addEventListener('click', (e) => {
      if (!input.contains(e.target as Node) && !resultsContainer.contains(e.target as Node)) {
        resultsContainer.classList.add('hidden')
        resultsContainer.classList.remove('flex')
      }
    })
  }

  private renderSearchResults(places: Place[], units: AdminUnit[], external: any[]) {
    const resultsContainer = document.getElementById('search-results')
    if (!resultsContainer) return

    resultsContainer.innerHTML = ''

    if (places.length === 0 && units.length === 0 && external.length === 0) {
      resultsContainer.innerHTML = '<div class="p-4 text-xs text-slate-400 text-center italic">Không tìm thấy địa điểm nào</div>'
      resultsContainer.classList.remove('hidden')
      resultsContainer.classList.add('flex')
      return
    }

    const addItem = (title: string, subtitle: string, iconOrImg: string, onClick: () => void) => {
      const item = document.createElement('div')
      item.className = 'search-item'

      const isImg = iconOrImg.startsWith('http')
      const visualHtml = isImg
        ? `<img src="${iconOrImg}" class="search-img" alt="${title}">`
        : `<span class="material-symbols-outlined text-[#F27024] text-xl">${iconOrImg}</span>`

      item.innerHTML = `
        ${visualHtml}
        <div class="flex flex-col">
          <span class="item-title">${title}</span>
          <span class="item-subtitle">${subtitle}</span>
        </div>
      `
      item.onclick = onClick
      resultsContainer.appendChild(item)
    }

    // Render Monuments
    places.forEach(p => {
      const catInfo = this.getRelicCategoryInfo(p.relic_category);
      const imgUrl = p.image || 'https://images.unsplash.com/photo-1590076275577-282435998886?q=80&w=800&auto=format&fit=crop';
      addItem(p.name, catInfo.label, imgUrl, () => {
        this.map.flyTo([p.lat, p.lng], 15)
        this.showDetail(p)
        resultsContainer.classList.add('hidden')
      })
    })

    // Render Admin Units
    units.forEach(u => {
      addItem(u.name, `${u.type}`, 'distance', () => {
        this.showBoundary(u)
        resultsContainer.classList.add('hidden')
      })
    })

    // Render External Addresses
    external.forEach(ex => {
      // Avoid duplicates if already in local
      const name = ex.display_name.split(',')[0]
      if (places.some(p => p.name === name) || units.some(u => u.name === name)) return

      addItem(name, ex.display_name, 'location_on', () => {
        const lat = parseFloat(ex.lat)
        const lon = parseFloat(ex.lon)
        this.map.flyTo([lat, lon], 16)

        // Add temporary marker
        this.searchLayer.clearLayers()
        L.marker([lat, lon], {
          icon: L.divIcon({
            className: '',
            html: '<div class="w-4 h-4 bg-primary border-2 border-white rounded-full shadow-lg"></div>',
            iconSize: [16, 16],
            iconAnchor: [8, 8]
          })
        }).addTo(this.searchLayer)

        resultsContainer.classList.add('hidden')
      })
    })

    resultsContainer.classList.remove('hidden')
    resultsContainer.classList.add('flex')
  }

  // Load boundary GeoJSON data from API once on start
  private async initBoundaryData() {
    try {
      // 1. Load danh sách tỉnh
      const provResponse = await fetch('http://127.0.0.1:8005/api/provinces');
      this.provinces = await provResponse.json();
      this.populateProvinceSelect();

      // 2. Load xã phường của tỉnh mặc định (Ninh Bình - 37)
      await this.loadWardsForProvince(this.selectedProvinceCode);
    } catch (e) {
      console.warn('Could not load administrative data:', e);
    }
  }

  private async loadWardsForProvince(provinceCode: string) {
    try {
      const response = await fetch(`http://127.0.0.1:8005/api/provinces/${provinceCode}/wards`);
      const data = await response.json();

      this.adminUnits = data.map((item: any) => ({
        id: item.id,
        code: item.code,
        name: item.name,
        type: item.type,
        lat: item.latitude,
        lng: item.longitude,
        district_name: item.district_name
      }));

      // Clear boundaries cache for new province lazy loads
      this.boundaries = {};

      console.log(`Wards loaded for province ${provinceCode}: ${this.adminUnits.length}`);
      this.populateWardSelect();
      
      // Filter relics based on the new province's wards list
      this.filterByWard(null);
    } catch (e) {
      console.warn(`Could not load wards for province ${provinceCode}:`, e);
    }
  }

  private populateProvinceSelect() {
    const listEl = document.getElementById('province-dropdown-list')
    const dropdown = document.getElementById('province-dropdown')
    const label = document.getElementById('province-dropdown-label')
    if (!listEl || !dropdown || !label) return
    listEl.innerHTML = ''

    // Thêm container chứa ô tìm kiếm nhanh
    const searchContainer = document.createElement('div')
    searchContainer.className = 'sticky top-0 bg-white p-2 border-b border-slate-100 z-10'
    const searchInput = document.createElement('input')
    searchInput.type = 'text'
    searchInput.placeholder = 'Tìm nhanh tỉnh thành...'
    searchInput.className = 'w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#F27024]/50'
    
    searchContainer.onclick = (e) => e.stopPropagation()
    searchContainer.onkeydown = (e) => e.stopPropagation()
    
    searchContainer.appendChild(searchInput)
    listEl.appendChild(searchContainer)

    const items: { el: HTMLDivElement; name: string }[] = []

    this.provinces.forEach(p => {
      const item = document.createElement('div')
      item.className = 'dropdown-item'
      if (p.code === this.selectedProvinceCode) {
        item.classList.add('selected');
        label.textContent = p.name;
      }
      item.textContent = p.name;
      item.onclick = async (e) => {
        e.stopPropagation()
        label.textContent = p.name
        document.querySelectorAll('#province-dropdown-list .dropdown-item').forEach(el => el.classList.remove('selected'))
        item.classList.add('selected')
        dropdown.classList.remove('open')

        this.selectedProvinceCode = p.code;
        this.boundaryLayer.clearLayers();
        this.updateMiniMapSelection(p.code);
        
        // Load danh sách xã phường của tỉnh mới
        await this.loadWardsForProvince(p.code);

        // Fly map đến vị trí trung tâm tỉnh
        if (p.latitude && p.longitude) {
          this.map.flyTo([p.latitude, p.longitude], 10, {
            animate: true,
            duration: 1.8,
            easeLinearity: 0.2
          });
        }
      }
      listEl.appendChild(item)
      items.push({ el: item, name: p.name })
    })

    // Sự kiện gõ tìm kiếm
    searchInput.oninput = () => {
      const query = removeVietnameseTones(searchInput.value.toLowerCase().trim())
      items.forEach(it => {
        const nameClean = removeVietnameseTones(it.name.toLowerCase())
        if (nameClean.includes(query)) {
          it.el.style.display = ''
        } else {
          it.el.style.display = 'none'
        }
      })
    }

    listEl.classList.remove('hidden')

    // Dropdown toggle
    if (!(dropdown as any).dataset.hasListener) {
      dropdown.addEventListener('click', (e) => {
        e.stopPropagation()
        dropdown.classList.toggle('open')
        if (dropdown.classList.contains('open')) {
          setTimeout(() => searchInput.focus(), 100)
        }
      })

      document.addEventListener('click', (e) => {
        if (!dropdown.contains(e.target as Node)) {
          dropdown.classList.remove('open')
        }
      })
      ;(dropdown as any).dataset.hasListener = 'true';
    }
  }

  // Show the boundary polygon for a selected admin unit
  private async showBoundary(unit: AdminUnit) {
    // Remove previous boundary
    this.boundaryLayer.clearLayers();

    let feature = this.boundaries[unit.name];

    // Lazy load boundary data if not cached
    if (!feature) {
      try {
        const response = await fetch(`http://127.0.0.1:8005/api/administrative-units/${unit.id}`);
        const data = await response.json();
        feature = data.boundary;
        if (feature) {
          this.boundaries[unit.name] = feature;
        }
      } catch (e) {
        console.warn(`Could not lazy load boundary for ward ${unit.id}:`, e);
      }
    }

    if (feature && (feature.geometry?.type === 'Polygon' || feature.geometry?.type === 'MultiPolygon')) {
      // Draw exact polygon boundary from GeoJSON data
      const geoLayer = L.geoJSON(feature, {
        style: {
          color: '#F27024',
          weight: 3,
          dashArray: '10, 10',
          fillColor: '#F27024',
          fillOpacity: 0.06
        }
      }).addTo(this.boundaryLayer);

      // Zoom to fit the full boundary
      this.map.fitBounds(geoLayer.getBounds(), {
        padding: [50, 50],
        animate: true,
        duration: 1.2
      });
    } else {
      // Fallback: draw dashed circle when no polygon data exists
      const approxRadius = 3500; // ~3.5km radius, typical for a Vietnamese commune
      L.circle([unit.lat, unit.lng], {
        radius: approxRadius,
        color: '#F27024',
        weight: 3,
        dashArray: '10, 10',
        fillColor: '#F27024',
        fillOpacity: 0.06,
        interactive: false
      }).addTo(this.boundaryLayer);

      this.map.flyTo([unit.lat, unit.lng], 13, {
        animate: true,
        duration: 1.5,
        easeLinearity: 0.25
      });
    }
  }

  private async initAdminData() {
    // Consolidated into initBoundaryData
  }

  private populateWardSelect() {
    const listEl = document.getElementById('dropdown-list')
    const dropdown = document.getElementById('ward-dropdown')
    const label = document.getElementById('dropdown-label')
    if (!listEl || !dropdown || !label) return
    // Clear list first
    listEl.innerHTML = ''

    // Reset label text to default when wards populate
    label.textContent = 'Tất cả Phường/Xã'

    // Thêm container chứa ô tìm kiếm nhanh
    const searchContainer = document.createElement('div')
    searchContainer.className = 'sticky top-0 bg-white p-2 border-b border-slate-100 z-10'
    const searchInput = document.createElement('input')
    searchInput.type = 'text'
    searchInput.placeholder = 'Tìm nhanh xã phường...'
    searchInput.className = 'w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#F27024]/50'
    
    searchContainer.onclick = (e) => e.stopPropagation()
    searchContainer.onkeydown = (e) => e.stopPropagation()
    
    searchContainer.appendChild(searchInput)
    listEl.appendChild(searchContainer)

    const items: { el: HTMLDivElement; name: string }[] = []

    // Add 'All' option
    const allItem = document.createElement('div')
    allItem.className = 'dropdown-item selected'
    allItem.textContent = 'Tất cả Phường/Xã'
    allItem.onclick = (e) => {
      e.stopPropagation()
      label.textContent = 'Tất cả Phường/Xã'
      document.querySelectorAll('#dropdown-list .dropdown-item').forEach(el => el.classList.remove('selected'))
      allItem.classList.add('selected')
      this.boundaryLayer.clearLayers()

      // Fly map đến trung tâm tỉnh được chọn
      const currentProv = this.provinces.find(p => p.code === this.selectedProvinceCode);
      if (currentProv && currentProv.latitude && currentProv.longitude) {
        this.map.flyTo([currentProv.latitude, currentProv.longitude], 10, {
          animate: true,
          duration: 1.8,
          easeLinearity: 0.2
        })
      }
      this.filterByWard(null)
      dropdown.classList.remove('open')
    }
    listEl.appendChild(allItem);

    // Sort and populate
    const sortedUnits = [...this.adminUnits].sort((a, b) => a.name.localeCompare(b.name));
    sortedUnits.forEach(u => {
      const item = document.createElement('div')
      item.className = 'dropdown-item'
      item.textContent = `${u.name} (${u.type})`
      item.onclick = (e) => {
        e.stopPropagation()
        label.textContent = u.name
        document.querySelectorAll('#dropdown-list .dropdown-item').forEach(el => el.classList.remove('selected'))
        item.classList.add('selected')
        this.showBoundary(u)
        this.filterByWard(u.id)
        dropdown.classList.remove('open')
      }
      listEl.appendChild(item)
      items.push({ el: item, name: u.name })
    })

    // Sự kiện gõ tìm kiếm
    searchInput.oninput = () => {
      const query = removeVietnameseTones(searchInput.value.toLowerCase().trim())
      items.forEach(it => {
        const nameClean = removeVietnameseTones(it.name.toLowerCase())
        if (nameClean.includes(query)) {
          it.el.style.display = ''
        } else {
          it.el.style.display = 'none'
        }
      })
    }

    // Remove initial hidden class (FOUC prevention)
    listEl.classList.remove('hidden')

    // Dropdown toggle (Attach only once)
    if (!(dropdown as any).dataset.hasListener) {
      dropdown.addEventListener('click', (e) => {
        e.stopPropagation()
        dropdown.classList.toggle('open')
        if (dropdown.classList.contains('open')) {
          setTimeout(() => searchInput.focus(), 100)
        }
      })

      // Close when clicking outside
      document.addEventListener('click', (e) => {
        if (!dropdown.contains(e.target as Node)) {
          dropdown.classList.remove('open')
        }
      })
      ;(dropdown as any).dataset.hasListener = 'true';
    }
  }

  private filterByWard(unitId: number | null) {
    const statsPanel = document.getElementById('stats-panel');
    const statsWardName = document.getElementById('stats-ward-name');
    const statsTotal = document.getElementById('stats-total');

    const currentProv = this.provinces.find(p => p.code === this.selectedProvinceCode);
    const provName = currentProv ? currentProv.name : '';

    if (unitId) {
      const selectedUnit = this.adminUnits.find(u => u.id === unitId);
      if (statsWardName) statsWardName.textContent = selectedUnit ? `${selectedUnit.name} (${selectedUnit.type})` : 'Khu vực';
      if (statsPanel) statsPanel.classList.remove('translate-x-[-120%]');
    } else {
      if (statsWardName) statsWardName.textContent = provName || 'Khu vực';
      if (statsPanel) statsPanel.classList.remove('translate-x-[-120%]');
    }

    // 1. Filter Markers and Calculate Stats
    this.clusterGroup.clearLayers()
    const filteredPlaces: Place[] = [];

    const activeWardIds = new Set(this.adminUnits.map(u => u.id));

    this.markers.forEach(marker => {
      // @ts-ignore
      const place = marker.options.place as Place
      
      const isMatch = unitId 
        ? place.administrative_unit_id === unitId 
        : activeWardIds.has(place.administrative_unit_id || 0);

      if (isMatch) {
        this.clusterGroup.addLayer(marker)
        filteredPlaces.push(place)
      }
    })

    // Update UI Stats
    if (statsTotal) statsTotal.textContent = filteredPlaces.length.toString();

    // 2. Filter Carousel
    const listContainer = document.getElementById('places-list')
    if (!listContainer) return
    listContainer.innerHTML = ''

    this.places.forEach(place => {
      const isMatch = unitId 
        ? place.administrative_unit_id === unitId 
        : activeWardIds.has(place.administrative_unit_id || 0);

      if (isMatch) {
        const catInfo = this.getRelicCategoryInfo(place.relic_category);
        const imgUrl = place.image || 'https://images.unsplash.com/photo-1590076275577-282435998886?q=80&w=800&auto=format&fit=crop';
        
        const slide = document.createElement('div')
        slide.className = 'swiper-slide'
        slide.style.width = 'auto'
        slide.innerHTML = `
          <div class="flex-shrink-0 w-44 h-28 rounded-2xl overflow-hidden relative group cursor-pointer shadow-md transition-transform hover:-translate-y-1 border border-white/20">
            <img class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" src="${imgUrl}" alt="${place.name}">
            <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
            <div class="absolute bottom-2 left-3 right-3 flex flex-col pointer-events-none">
              <span class="text-orange-400 text-[9px] uppercase font-bold tracking-wider mb-0.5" style="text-shadow: 0 1px 2px rgba(0,0,0,0.8);">${catInfo.label}</span>
              <p class="text-white text-[11px] font-bold leading-tight drop-shadow-md">${place.name}</p>
            </div>
          </div>
        `
        slide.onclick = () => {
          this.map.flyTo([place.lat, place.lng], 15)
          this.showDetail(place)
        }
        listContainer.appendChild(slide)
      }
    })

    this.initSwiper()
  }

  private showDetail(place: Place) {
    const sidebar = document.getElementById('sidebar')
    const nameEl = document.getElementById('sidebar-name')
    const descEl = document.getElementById('sidebar-desc')
    const imgEl = document.getElementById('sidebar-img') as HTMLImageElement
    const catEl = document.getElementById('sidebar-category')
    const addressEl = document.getElementById('sidebar-address')
    
    const categoryRelicEl = document.getElementById('sidebar-category-relic')
    const typeEl = document.getElementById('sidebar-type')
    const approvedYearEl = document.getElementById('sidebar-approved-year')

    this.currentPlace = place
    if (sidebar && nameEl && descEl && imgEl) {
      nameEl.textContent = place.name
      descEl.textContent = place.description || 'Chưa có mô tả'
      imgEl.src = place.image || 'https://images.unsplash.com/photo-1590076275577-282435998886?q=80&w=800&auto=format&fit=crop'
      
      const catInfo = this.getRelicCategoryInfo(place.relic_category);
      if (catEl) {
        catEl.textContent = catInfo.label;
        catEl.className = `inline-block px-3 py-1 ${catInfo.badgeClass} rounded-full text-xs font-bold uppercase tracking-wide self-start shadow-sm border`
      }
      
      if (addressEl) addressEl.textContent = place.address || 'Đang cập nhật'
      
      if (categoryRelicEl) {
        let categoryText = 'Cấp tỉnh';
        if (place.relic_category === 'special_national') categoryText = 'Quốc gia đặc biệt';
        if (place.relic_category === 'national') categoryText = 'Quốc gia';
        categoryRelicEl.textContent = categoryText;
      }
      if (typeEl) {
        let typeText = 'Khác';
        if (place.relic_type === 'pagoda') typeText = 'Chùa';
        if (place.relic_type === 'temple') typeText = 'Đền';
        if (place.relic_type === 'church') typeText = 'Nhà thờ';
        if (place.relic_type === 'citadel') typeText = 'Thành lũy';
        if (place.relic_type === 'battleground') typeText = 'Chiến trường';
        typeEl.textContent = typeText;
      }
      if (approvedYearEl) approvedYearEl.textContent = place.approved_year ? `Năm ${place.approved_year}` : 'Đang cập nhật'

      // Check if 360 image is configured
      const panoramaBtn = document.getElementById('sidebar-panorama-360');
      if (panoramaBtn) {
        const has360 = !!(place.images_360 && place.images_360.length > 0);
        if (has360) {
          panoramaBtn.classList.remove('hidden');
        } else {
          panoramaBtn.classList.add('hidden');
        }
      }

      // Reset active tab to Info tab
      const infoTabBtn = document.getElementById('sidebar-tab-info');
      const descTabBtn = document.getElementById('sidebar-tab-desc');
      const infoContent = document.getElementById('sidebar-content-info');
      const descContent = document.getElementById('sidebar-content-desc');

      infoTabBtn?.classList.add('text-[#F27024]', 'border-[#F27024]', 'font-black');
      infoTabBtn?.classList.remove('text-slate-500', 'border-transparent', 'font-bold');

      descTabBtn?.classList.remove('text-[#F27024]', 'border-[#F27024]', 'font-black');
      descTabBtn?.classList.add('text-slate-500', 'border-transparent', 'font-bold');

      infoContent?.classList.remove('hidden');
      descContent?.classList.add('hidden');

      // Open sidebar using Tailwind translation classes
      sidebar.classList.remove('translate-x-full')
      sidebar.classList.add('translate-x-0')
    }
  }

  private renderScene(placeName: string, scene: { title: string, type: 'upload' | 'url', upload: string | null, url: string | null }) {
    const title = document.getElementById('panorama-title');
    const loader = document.getElementById('panorama-loader');
    const viewer = document.getElementById('panorama-viewer');
    const iframe = document.getElementById('panorama-iframe') as HTMLIFrameElement;

    if (title) title.textContent = `${placeName} — ${scene.title}`;
    if (loader) loader.classList.remove('hidden');

    // Clean up previous viewer & iframe
    if (viewer) {
      viewer.innerHTML = '';
      viewer.classList.add('hidden');
    }
    if (iframe) {
      iframe.src = 'about:blank';
      iframe.classList.add('hidden');
    }

    let panoramaUrl: string | null = null;
    if (scene.type === 'upload') {
      panoramaUrl = scene.upload;
    } else if (scene.type === 'url') {
      panoramaUrl = scene.url;
    }

    if (!panoramaUrl) {
      if (loader) loader.classList.add('hidden');
      if (viewer) {
        viewer.classList.remove('hidden');
        viewer.innerHTML = '<div class="flex items-center justify-center h-full text-slate-400 text-sm">Không có dữ liệu ảnh 360°</div>';
      }
      return;
    }

    // Check if URL is a direct image (use Pannellum) or an embed link (use iframe)
    const isDirectImage = panoramaUrl.match(/\.(jpeg|jpg|gif|png|webp)($|\?)/i);
    const isEmbedCode = panoramaUrl.includes('<iframe');

    let sourceMode: 'pannellum' | 'iframe' = 'pannellum';
    if (isEmbedCode) {
      sourceMode = 'iframe';
      const match = panoramaUrl.match(/src="([^"]+)"/);
      if (match && match[1]) {
        panoramaUrl = match[1];
      }
    } else if (!isDirectImage) {
      sourceMode = 'iframe';
    }

    if (sourceMode === 'pannellum') {
      if (viewer) {
        viewer.classList.remove('hidden');
        // @ts-ignore
        if (window.pannellum) {
          try {
            // @ts-ignore
            const panoViewer = window.pannellum.viewer('panorama-viewer', {
              type: 'equirectangular',
              panorama: panoramaUrl,
              autoLoad: true,
              compass: false,
              showZoomCtrl: true,
              mouseZoom: true,
              autoRotate: -2,
              autoRotateInactivityDelay: 3000,
            });
            panoViewer.on('load', () => {
              if (loader) loader.classList.add('hidden');
            });
            panoViewer.on('error', () => {
              if (loader) loader.classList.add('hidden');
              viewer.innerHTML = '<div class="flex items-center justify-center h-full text-slate-400 text-sm">Lỗi tải ảnh 360°. Vui lòng kiểm tra lại nguồn ảnh.</div>';
            });
            // Fallback timeout
            setTimeout(() => {
              if (loader && !loader.classList.contains('hidden')) {
                loader.classList.add('hidden');
              }
            }, 8000);
          } catch (e) {
            console.error('Pannellum init error:', e);
            if (loader) loader.classList.add('hidden');
            viewer.innerHTML = '<div class="flex items-center justify-center h-full text-slate-400 text-sm">Lỗi khởi tạo trình xem 360°</div>';
          }
        } else {
          if (loader) loader.classList.add('hidden');
          viewer.innerHTML = '<div class="flex items-center justify-center h-full text-slate-400 text-sm">Thư viện Pannellum chưa sẵn sàng. Vui lòng tải lại trang.</div>';
        }
      }
    } else {
      // iframe mode
      if (iframe) {
        iframe.classList.remove('hidden');
        iframe.src = panoramaUrl;
        iframe.onload = () => {
          if (loader) loader.classList.add('hidden');
        };
        setTimeout(() => {
          if (loader && !loader.classList.contains('hidden')) {
            loader.classList.add('hidden');
          }
        }, 8000);
      }
    }
  }

  private openPanorama(place: Place) {
    const modal = document.getElementById('panorama-modal');
    const scenesContainer = document.getElementById('panorama-scenes-container');

    if (!modal) return;

    // Show modal
    modal.classList.remove('hidden');
    modal.classList.add('flex');

    const scenes = place.images_360 || [];

    if (scenes.length === 0) {
      const title = document.getElementById('panorama-title');
      const loader = document.getElementById('panorama-loader');
      const viewer = document.getElementById('panorama-viewer');
      if (title) title.textContent = `${place.name} — Không gian 360°`;
      if (loader) loader.classList.add('hidden');
      if (viewer) {
        viewer.classList.remove('hidden');
        viewer.innerHTML = '<div class="flex items-center justify-center h-full text-slate-400 text-sm">Không có dữ liệu ảnh 360°</div>';
      }
      if (scenesContainer) {
        scenesContainer.classList.add('hidden');
        scenesContainer.innerHTML = '';
      }
      return;
    }

    // Render switcher buttons if there's more than 1 scene
    if (scenesContainer) {
      if (scenes.length > 1) {
        scenesContainer.classList.remove('hidden');
        scenesContainer.innerHTML = '';

        scenes.forEach((scene, index) => {
          const btn = document.createElement('button');
          btn.textContent = scene.title || `Cảnh ${index + 1}`;
          
          // Setup active/inactive class styles
          const setActiveStyle = (active: boolean) => {
            if (active) {
              btn.className = 'px-4 py-2 rounded-full text-xs font-bold bg-[#F27024] text-white shadow-md shadow-[#F27024]/20 scale-105 transition-all duration-300 transform';
            } else {
              btn.className = 'px-4 py-2 rounded-full text-xs font-semibold bg-slate-800/80 hover:bg-slate-700/90 text-slate-300 hover:text-white transition-all duration-300 border border-slate-700/50 hover:border-slate-600/50';
            }
          };

          // Default styling
          setActiveStyle(index === 0);

          btn.addEventListener('click', () => {
            // Update active state in UI
            Array.from(scenesContainer.children).forEach((child) => {
              const otherBtn = child as HTMLButtonElement;
              if (otherBtn === btn) {
                otherBtn.className = 'px-4 py-2 rounded-full text-xs font-bold bg-[#F27024] text-white shadow-md shadow-[#F27024]/20 scale-105 transition-all duration-300 transform';
              } else {
                otherBtn.className = 'px-4 py-2 rounded-full text-xs font-semibold bg-slate-800/80 hover:bg-slate-700/90 text-slate-300 hover:text-white transition-all duration-300 border border-slate-700/50 hover:border-slate-600/50';
              }
            });

            this.renderScene(place.name, scene);
          });

          scenesContainer.appendChild(btn);
        });
      } else {
        scenesContainer.classList.add('hidden');
        scenesContainer.innerHTML = '';
      }
    }

    // Load first scene by default
    this.renderScene(place.name, scenes[0]);
  }

  private closePanorama() {
    const modal = document.getElementById('panorama-modal');
    const viewer = document.getElementById('panorama-viewer');
    const iframe = document.getElementById('panorama-iframe') as HTMLIFrameElement;
    const scenesContainer = document.getElementById('panorama-scenes-container');

    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }

    if (viewer) {
      viewer.innerHTML = '';
    }

    if (iframe) {
      iframe.src = 'about:blank';
    }

    if (scenesContainer) {
      scenesContainer.innerHTML = '';
      scenesContainer.classList.add('hidden');
    }
  }

  private initEventListeners() {
    // Sidebar Tab Switching events
    const infoTabBtn = document.getElementById('sidebar-tab-info');
    const descTabBtn = document.getElementById('sidebar-tab-desc');
    const infoContent = document.getElementById('sidebar-content-info');
    const descContent = document.getElementById('sidebar-content-desc');

    infoTabBtn?.addEventListener('click', () => {
      infoTabBtn.classList.add('text-[#F27024]', 'border-[#F27024]', 'font-black');
      infoTabBtn.classList.remove('text-slate-500', 'border-transparent', 'font-bold');

      descTabBtn?.classList.remove('text-[#F27024]', 'border-[#F27024]', 'font-black');
      descTabBtn?.classList.add('text-slate-500', 'border-transparent', 'font-bold');

      infoContent?.classList.remove('hidden');
      descContent?.classList.add('hidden');
    });

    descTabBtn?.addEventListener('click', () => {
      descTabBtn.classList.add('text-[#F27024]', 'border-[#F27024]', 'font-black');
      descTabBtn.classList.remove('text-slate-500', 'border-transparent', 'font-bold');

      infoTabBtn?.classList.remove('text-[#F27024]', 'border-[#F27024]', 'font-black');
      infoTabBtn?.classList.add('text-slate-500', 'border-transparent', 'font-bold');

      descContent?.classList.remove('hidden');
      infoContent?.classList.add('hidden');
    });

    // Panorama 360 events
    document.getElementById('sidebar-panorama-360')?.addEventListener('click', () => {
      if (this.currentPlace) {
        this.openPanorama(this.currentPlace);
      }
    });

    document.getElementById('close-panorama')?.addEventListener('click', () => {
      this.closePanorama();
    });

    document.getElementById('panorama-modal')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) {
        this.closePanorama();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closePanorama();
      }
    });

    // Close Sidebar
    document.getElementById('close-sidebar')?.addEventListener('click', () => {
      const sidebar = document.getElementById('sidebar')
      if (sidebar) {
        sidebar.classList.remove('translate-x-0')
        sidebar.classList.add('translate-x-full')
      }
    })

    // Close Stats Panel
    document.getElementById('close-stats')?.addEventListener('click', () => {
      const statsPanel = document.getElementById('stats-panel')
      if (statsPanel) {
        statsPanel.classList.add('translate-x-[-120%]')
      }
    })

    // Map Controls - Zoom
    document.getElementById('zoom-in')?.addEventListener('click', () => {
      this.map.zoomIn()
    })
    document.getElementById('zoom-out')?.addEventListener('click', () => {
      this.map.zoomOut()
    })

    // Directions from Sidebar
    document.getElementById('sidebar-directions')?.addEventListener('click', () => {
      if (!this.currentPlace) return
      window.open(`https://www.google.com/maps/dir/?api=1&destination=${this.currentPlace.lat},${this.currentPlace.lng}`, '_blank')
    })

    // Map Click - Create selection marker
    this.map.on('click', (e: L.LeafletMouseEvent) => {
      if (this.selectionMarker) {
        this.map.removeLayer(this.selectionMarker)
      }
      const { lat, lng } = e.latlng

      const markerIcon = L.divIcon({
        className: 'bg-transparent border-none',
        html: `
          <div class="flex flex-col items-center drop-shadow-md">
            <span class="material-symbols-outlined text-rose-500 text-4xl" style="font-variation-settings: 'FILL' 1;">location_on</span>
          </div>
        `,
        iconSize: [40, 40],
        iconAnchor: [20, 40]
      })

      this.selectionMarker = L.marker([lat, lng], { icon: markerIcon }).addTo(this.map)

      const popupContent = `
        <div class="flex flex-col items-center p-1 gap-2">
          <span class="text-[11px] font-bold text-slate-700">Vị trí đã chọn</span>
          <button onclick="window.open('https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}', '_blank')" 
            class="flex items-center gap-1 bg-sky-600 text-white px-3 py-2 rounded-lg text-xs font-bold hover:bg-sky-700 transition">
            <span class="material-symbols-outlined text-[14px]">directions</span>
            Chỉ đường
          </button>
        </div>
      `
      this.selectionMarker.bindPopup(popupContent, {
        className: 'custom-popup popup-glass',
        closeButton: false,
        offset: [0, -30]
      }).openPopup()
    })

    // Map Controls - Locate
    document.getElementById('btn-locate')?.addEventListener('click', () => {
      this.map.locate({ setView: true, maxZoom: 16 })
    })

    // Handle location found — draw red marker + accuracy circle
    this.map.on('locationfound', (e: L.LocationEvent) => {
      // Clear previous location markers
      this.locationLayer.clearLayers()

      const { latlng, accuracy } = e

      // Accuracy circle (blue translucent)
      L.circle(latlng, {
        radius: accuracy,
        color: '#3b82f6',
        weight: 1.5,
        fillColor: '#3b82f6',
        fillOpacity: 0.12,
        interactive: false
      }).addTo(this.locationLayer)

      // Pulsing red dot marker (custom divIcon)
      const pulseIcon = L.divIcon({
        className: '',
        html: `
          <div style="
            position: relative;
            width: 20px; height: 20px;
            display: flex; align-items: center; justify-content: center;
          ">
            <!-- Pulse ring -->
            <div style="
              position: absolute;
              width: 36px; height: 36px;
              border-radius: 50%;
              background: rgba(239,68,68,0.25);
              animation: location-pulse 1.6s ease-out infinite;
              top: 50%; left: 50%;
              transform: translate(-50%, -50%);
            "></div>
            <!-- Red dot -->
            <div style="
              width: 14px; height: 14px;
              border-radius: 50%;
              background: #ef4444;
              border: 2.5px solid white;
              box-shadow: 0 2px 8px rgba(239,68,68,0.6);
              z-index: 1;
            "></div>
          </div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10]
      })

      L.marker(latlng, { icon: pulseIcon, zIndexOffset: 1000 })
        .addTo(this.locationLayer)
    })

    this.map.on('locationerror', () => {
      alert('Không thể lấy vị trí của bạn. Vui lòng kiểm tra quyền truy cập vị trí.')
    })

    // Update zoom percent on zoom
    this.map.on('zoomend', () => {
      this.updateZoomPercent()
      this.updateMarkerIcons()
    })

    // Toggle Company List Carousel
    const toggleListBtn = document.getElementById('btn-layers')
    const listContainer = document.getElementById('carousel-container') as HTMLElement
    if (toggleListBtn && listContainer) {
      toggleListBtn.addEventListener('click', () => {
        listContainer.classList.toggle('hidden')
        listContainer.classList.toggle('flex')

        const isHidden = listContainer.classList.contains('hidden')
        const icon = toggleListBtn.querySelector('.material-symbols-outlined')
        if (icon) {
          icon.textContent = isHidden ? 'keyboard_arrow_up' : 'keyboard_arrow_down'
        }
      })
    }
  }

  private updateZoomPercent() {
    const zoom = this.map.getZoom();
    const maxZoom = this.map.getMaxZoom() || 20;
    const percent = Math.round((zoom / maxZoom) * 100);
    const element = document.getElementById('zoom-percent');
    if (element) {
      element.innerText = `${percent}%`;
    }
  }

  private updateMarkerIcons() {
    this.markers.forEach(marker => {
      // @ts-ignore
      const place = marker.options.place as Place
      if (place) {
        marker.setIcon(this.createCustomIcon(place.name, place.relic_type, place.relic_category))
      }
    })
  }

  private initClusterGroup() {
    // @ts-ignore
    this.clusterGroup = L.markerClusterGroup({
      showCoverageOnHover: false,
      zoomToBoundsOnClick: true,
      spiderfyOnMaxZoom: true,
      maxClusterRadius: 50,
      animate: true,
      animateAddingMarkers: true,
      // @ts-ignore
      animationDuration: 400,
      // Custom Cluster Icon
      iconCreateFunction: (cluster: any) => {
        const count = cluster.getChildCount();
        let size = 40;
        let colorClass = 'from-rose-500 to-rose-600';
        let glowClass = 'bg-rose-400/30';

        if (count > 10) {
          size = 48;
          colorClass = 'from-orange-500 to-rose-600';
          glowClass = 'bg-orange-400/30';
        }
        if (count > 50) {
          size = 56;
          colorClass = 'from-amber-500 to-rose-600';
          glowClass = 'bg-amber-400/30';
        }

        return L.divIcon({
          html: `
            <div class="flex items-center justify-center relative group" style="width: ${size}px; height: ${size}px;">
              <!-- Outer Glow Pulsing -->
              <div class="absolute inset-[-4px] ${glowClass} rounded-full animate-pulse blur-sm"></div>
              
              <!-- Scale-in Animation Wrapper -->
              <div class="w-full h-full rounded-full bg-gradient-to-br ${colorClass} shadow-2xl border-[3px] border-white flex items-center justify-center transform transition-all duration-300 group-hover:scale-110 active:scale-95 z-10"
                   style="animation: clusterIn 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);">
                <span class="text-white font-black text-sm drop-shadow-md select-none">${count}</span>
              </div>

              <!-- Animated Ring -->
              <div class="absolute inset-0 border-2 border-white/40 rounded-full animate-ping opacity-20 pointer-events-none"></div>
            </div>
          `,
          className: 'marker-cluster-custom',
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2]
        });
      }
    });
  }

  private initTour() {
    // @ts-ignore
    const driverObj = window.driver.js.driver({
      showProgress: true,
      steps: [
        {
          element: '#app-logo',
          popover: {
            title: 'Chào mừng bạn!',
            description: 'Đây là Bản đồ số Di tích Lịch sử Hà Nam, nơi bạn có thể tra cứu thông tin các di tích lịch sử, đình, chùa, đền miếu trong khu vực.',
            side: "bottom",
            align: 'start'
          }
        },
        {
          element: '#search-container',
          popover: {
            title: 'Tìm kiếm nhanh',
            description: 'Nhập tên di tích lịch sử hoặc từ khóa để tìm kiếm nhanh trên bản đồ.',
            side: "bottom",
            align: 'start'
          }
        },
        {
          element: '#ward-dropdown',
          popover: {
            title: 'Lọc theo khu vực',
            description: 'Chọn Phường/Xã cụ thể để thu hẹp phạm vi tìm kiếm.',
            side: "bottom",
            align: 'start'
          }
        },
        {
          element: '#stats-panel',
          popover: {
            title: 'Bảng thống kê',
            description: 'Khi chọn một khu vực, bảng này sẽ hiển thị tổng số di tích lịch sử và phân loại theo thời kỳ/triều đại.',
            side: "right",
            align: 'start'
          }
        },
        {
          element: '#map',
          popover: {
            title: 'Bản đồ tương tác',
            description: 'Bạn có thể di chuyển, phóng to/thu nhỏ và nhấn vào các biểu tượng di tích để xem thông tin chi tiết.',
            side: "top",
            align: 'center'
          }
        },
        {
          element: '#help-button',
          popover: {
            title: 'Trợ giúp',
            description: 'Nhấn vào đây bất cứ lúc nào để xem lại hướng dẫn sử dụng trang web.',
            side: "bottom",
            align: 'end'
          }
        }
      ]
    });

    document.getElementById('help-button')?.addEventListener('click', () => {
      driverObj.drive();
    });
    
    // Start tour automatically on first visit
    if (!localStorage.getItem('tour-completed')) {
      setTimeout(() => {
        driverObj.drive();
        localStorage.setItem('tour-completed', 'true');
      }, 2000);
    }
  }

  private initMiniMap() {
    const miniMapPanel = document.getElementById('mini-map-panel');
    const miniMapExpanded = document.getElementById('mini-map-expanded');
    const miniMapCollapsed = document.getElementById('mini-map-collapsed');
    const btnMinimizeMinimap = document.getElementById('btn-minimize-minimap');

    if (!miniMapPanel || !miniMapExpanded || !miniMapCollapsed || !btnMinimizeMinimap) return;

    // Toggle Collapse/Expand
    btnMinimizeMinimap.addEventListener('click', () => {
      miniMapPanel.classList.add('collapsed');
      
      // Move carousel container back to left side
      const carouselContainer = document.getElementById('carousel-container');
      if (carouselContainer) {
        carouselContainer.classList.remove('md:ml-[320px]');
      }
      setTimeout(() => {
        const swiperEl = document.getElementById('hot-places-swiper') as any;
        if (swiperEl && swiperEl.swiper) {
          swiperEl.swiper.update();
        }
      }, 300);
    });

    miniMapCollapsed.addEventListener('click', () => {
      const isCollapsed = miniMapPanel.classList.contains('collapsed');
      const carouselContainer = document.getElementById('carousel-container');
      
      if (isCollapsed) {
        // Expand minimap
        miniMapPanel.classList.remove('collapsed');
        
        // Push carousel container to the right
        if (carouselContainer) {
          carouselContainer.classList.add('md:ml-[320px]');
        }
        
        // Re-render minimap drawings
        setTimeout(() => {
          this.drawVietnamMinimap();
          this.updateMiniMapSelection(this.selectedProvinceCode);
        }, 300);
      } else {
        // Collapse minimap
        miniMapPanel.classList.add('collapsed');
        
        // Move carousel container back to left side
        if (carouselContainer) {
          carouselContainer.classList.remove('md:ml-[320px]');
        }
      }
      
      setTimeout(() => {
        const swiperEl = document.getElementById('hot-places-swiper') as any;
        if (swiperEl && swiperEl.swiper) {
          swiperEl.swiper.update();
        }
      }, 300);
    });

    // Load GeoJSON Việt Nam
    fetch('/vietnam_provinces_simplified.geojson')
      .then(res => res.json())
      .then(data => {
        this.vietnamGeoJSON = data;
        this.drawVietnamMinimap();
        
        // Vẽ tỉnh mặc định (Ninh Bình - 37)
        this.updateMiniMapSelection(this.selectedProvinceCode);
      })
      .catch(err => {
        console.error('Error loading simplified Vietnam GeoJSON:', err);
      });

    // Click on Vietnam Canvas to select province
    const canvasVN = document.getElementById('canvas-vietnam') as HTMLCanvasElement;
    if (canvasVN) {
      canvasVN.addEventListener('click', (e) => {
        if (!this.vietnamGeoJSON) return;

        const rect = canvasVN.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // Bounding Box của Việt Nam đất liền
        const bbox = { minLng: 102.0, maxLng: 109.6, minLat: 8.2, maxLat: 23.4 };
        const scaleInfo = this.getScaleAndOffset(bbox, canvasVN.width, canvasVN.height, 8);

        // Tìm tỉnh chứa điểm click
        let foundProvince: any = null;
        for (const feature of this.vietnamGeoJSON.features) {
          if (this.isPointInGeometry(x, y, feature.geometry, bbox, scaleInfo)) {
            foundProvince = feature.properties;
            break;
          }
        }

        if (foundProvince) {
          const provCode = foundProvince.code;
          const provName = foundProvince.name;
          console.log(`Clicked on province: ${provName} (code: ${provCode})`);
          
          // Kích hoạt chọn tỉnh từ dropdown
          const prov = this.provinces.find(p => p.code === provCode);
          if (prov) {
            // Cập nhật label dropdown
            const label = document.getElementById('province-dropdown-label');
            if (label) label.textContent = prov.name;
            
            // Highlight selected item in dropdown
            document.querySelectorAll('#province-dropdown-list .dropdown-item').forEach(el => {
              if (el.textContent === prov.name) {
                el.classList.add('selected');
              } else {
                el.classList.remove('selected');
              }
            });

            this.selectedProvinceCode = prov.code;
            this.boundaryLayer.clearLayers();
            this.updateMiniMapSelection(prov.code);

            // Load wards
            this.loadWardsForProvince(prov.code);

            // Fly map
            if (prov.latitude && prov.longitude) {
              this.map.flyTo([prov.latitude, prov.longitude], 10, {
                animate: true,
                duration: 1.8,
                easeLinearity: 0.2
              });
            }
          }
        }
      });

      // Hover effect on Vietnam Canvas
      canvasVN.addEventListener('mousemove', (e) => {
        if (!this.vietnamGeoJSON) return;

        const rect = canvasVN.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const bbox = { minLng: 102.0, maxLng: 109.6, minLat: 8.2, maxLat: 23.4 };
        const scaleInfo = this.getScaleAndOffset(bbox, canvasVN.width, canvasVN.height, 8);

        let hoveredCode: string | null = null;
        for (const feature of this.vietnamGeoJSON.features) {
          if (this.isPointInGeometry(x, y, feature.geometry, bbox, scaleInfo)) {
            hoveredCode = feature.properties.code;
            break;
          }
        }

        if (hoveredCode !== this.hoverProvinceCode) {
          this.hoverProvinceCode = hoveredCode;
          canvasVN.style.cursor = hoveredCode ? 'pointer' : 'default';
          this.drawVietnamMinimap();
        }
      });

      canvasVN.addEventListener('mouseleave', () => {
        if (this.hoverProvinceCode !== null) {
          this.hoverProvinceCode = null;
          this.drawVietnamMinimap();
        }
      });
    }
  }

  private getScaleAndOffset(bbox: { minLng: number; maxLng: number; minLat: number; maxLat: number }, width: number, height: number, padding: number) {
    const w = width - padding * 2;
    const h = height - padding * 2;

    const lngDiff = bbox.maxLng - bbox.minLng;
    const latDiff = bbox.maxLat - bbox.minLat;

    const scaleX = w / lngDiff;
    const scaleY = h / latDiff;
    const scale = Math.min(scaleX, scaleY);

    const offsetX = padding + (w - lngDiff * scale) / 2;
    const offsetY = padding + (h - latDiff * scale) / 2;

    return { scale, offsetX, offsetY };
  }

  private isPointInGeometry(x: number, y: number, geometry: any, bbox: any, scaleInfo: any): boolean {
    if (geometry.type === 'Polygon') {
      return this.isPointInRing(x, y, geometry.coordinates[0], bbox, scaleInfo);
    } else if (geometry.type === 'MultiPolygon') {
      for (const polygon of geometry.coordinates) {
        if (this.isPointInRing(x, y, polygon[0], bbox, scaleInfo)) {
          return true;
        }
      }
    }
    return false;
  }

  private isPointInRing(x: number, y: number, ring: any[], bbox: any, scaleInfo: any): boolean {
    let inside = false;
    const n = ring.length;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const ptI = ring[i];
      const ptJ = ring[j];

      const xi = scaleInfo.offsetX + (ptI[0] - bbox.minLng) * scaleInfo.scale;
      const yi = scaleInfo.offsetY + (bbox.maxLat - ptI[1]) * scaleInfo.scale;

      const xj = scaleInfo.offsetX + (ptJ[0] - bbox.minLng) * scaleInfo.scale;
      const yj = scaleInfo.offsetY + (bbox.maxLat - ptJ[1]) * scaleInfo.scale;

      const intersect = ((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  // Color palette for provinces by latitude band (North→South)
  private getProvinceColor(feature: any): { top: [string, string]; side: string; border: string } {
    // Calculate centroid latitude from the geometry to determine color region
    let latSum = 0, count = 0;
    const coords = feature.geometry.type === 'Polygon'
      ? [feature.geometry.coordinates]
      : feature.geometry.coordinates;
    
    for (const polygon of coords) {
      for (const pt of polygon[0]) {
        latSum += pt[1];
        count++;
      }
    }
    const avgLat = count > 0 ? latSum / count : 16;
    
    // Map latitude to color regions (Vietnam spans ~8.5 to ~23.3)
    if (avgLat >= 21.0) {
      // Bắc Bộ (Tây Bắc, Đông Bắc, Đồng bằng sông Hồng) — Xanh ngọc bích
      return { top: ['#34d399', '#059669'], side: '#047857', border: '#a7f3d0' };
    } else if (avgLat >= 19.0) {
      // Bắc Trung Bộ — Xanh dương / Teal
      return { top: ['#22d3ee', '#0891b2'], side: '#0e7490', border: '#a5f3fc' };
    } else if (avgLat >= 15.0) {
      // Trung Trung Bộ — Xanh cobalt / Indigo
      return { top: ['#818cf8', '#6366f1'], side: '#4338ca', border: '#c7d2fe' };
    } else if (avgLat >= 11.0) {
      // Nam Trung Bộ + Tây Nguyên — Tím hồng / Fuchsia
      return { top: ['#e879f9', '#c026d3'], side: '#a21caf', border: '#f5d0fe' };
    } else {
      // Nam Bộ (Đông Nam Bộ, Đồng bằng sông Cửu Long) — Vàng ánh kim
      return { top: ['#fbbf24', '#f59e0b'], side: '#d97706', border: '#fde68a' };
    }
  }

  private drawVietnamMinimap() {
    const canvas = document.getElementById('canvas-vietnam') as HTMLCanvasElement;
    if (!canvas || !this.vietnamGeoJSON) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Nền gradient tối cho canvas (như trang tham khảo)
    const bgGrad = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, 10, canvas.width / 2, canvas.height / 2, canvas.height * 0.8);
    bgGrad.addColorStop(0, '#1e293b');
    bgGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const bbox = { minLng: 102.0, maxLng: 109.6, minLat: 8.2, maxLat: 23.4 };
    const scaleInfo = this.getScaleAndOffset(bbox, canvas.width, canvas.height, 8);

    // 0. Vẽ ambient glow cho toàn bản đồ
    ctx.save();
    ctx.shadowColor = 'rgba(56, 189, 248, 0.15)';
    ctx.shadowBlur = 15;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 3;
    this.vietnamGeoJSON.features.forEach((feature: any) => {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.05)';
      ctx.strokeStyle = 'transparent';
      this.drawFeatureGeometry(ctx, feature.geometry, bbox, scaleInfo, 0, 0);
    });
    ctx.restore();

    // 1. Vẽ lớp đùn 3D (extrusion) cho toàn bộ các tỉnh
    const extrusionHeight = 5;
    for (let h = extrusionHeight; h > 0; h--) {
      this.vietnamGeoJSON.features.forEach((feature: any) => {
        const isSelected = feature.properties.code === this.selectedProvinceCode;
        const isHovered = feature.properties.code === this.hoverProvinceCode;
        const colors = this.getProvinceColor(feature);
        
        ctx.save();
        const alpha = 0.4 + (h / extrusionHeight) * 0.4; // Darker at bottom
        if (isSelected) {
          ctx.fillStyle = `rgba(194, 65, 12, ${alpha})`; // Cam đỏ sẫm
          ctx.strokeStyle = `rgba(194, 65, 12, ${alpha})`;
        } else if (isHovered) {
          ctx.fillStyle = `rgba(14, 165, 233, ${alpha})`; // Xanh da trời
          ctx.strokeStyle = `rgba(14, 165, 233, ${alpha})`;
        } else {
          // Sử dụng side color riêng cho từng tỉnh
          ctx.fillStyle = colors.side;
          ctx.strokeStyle = colors.side;
          ctx.globalAlpha = 0.5 + (h / extrusionHeight) * 0.3;
        }
        ctx.lineWidth = 0.3;
        this.drawFeatureGeometry(ctx, feature.geometry, bbox, scaleInfo, 0, h);
        ctx.restore();
      });
    }

    // 2. Vẽ mặt trên cùng (Top Face) — mỗi tỉnh có sắc màu riêng
    this.vietnamGeoJSON.features.forEach((feature: any) => {
      const isSelected = feature.properties.code === this.selectedProvinceCode;
      const isHovered = feature.properties.code === this.hoverProvinceCode;
      const colors = this.getProvinceColor(feature);

      ctx.save();

      if (isSelected) {
        // Glow effect cho tỉnh đang chọn
        ctx.shadowColor = '#F27024';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 0;
      }

      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      if (isSelected) {
        grad.addColorStop(0, '#fdba74'); // Cam sáng rực
        grad.addColorStop(0.5, '#F27024'); // Cam chủ đạo
        grad.addColorStop(1, '#ea580c'); // Cam đậm
      } else if (isHovered) {
        grad.addColorStop(0, '#7dd3fc'); // Xanh sáng
        grad.addColorStop(1, '#0ea5e9'); // Xanh da trời
      } else {
        grad.addColorStop(0, colors.top[0]);
        grad.addColorStop(1, colors.top[1]);
      }

      ctx.fillStyle = grad;
      ctx.strokeStyle = isSelected ? '#ffffff' : (isHovered ? '#bae6fd' : 'rgba(255,255,255,0.25)');
      ctx.lineWidth = isSelected ? 1.5 : (isHovered ? 1 : 0.4);

      this.drawFeatureGeometry(ctx, feature.geometry, bbox, scaleInfo, 0, 0);
      ctx.restore();
    });

    // 3. Quần đảo Hoàng Sa và Trường Sa — biểu tượng
    // Hoàng Sa: ~16.5°N, 112°E (giữa Biển Đông, ngang Đà Nẵng, phía đông đất liền)
    // Trường Sa: ~8.5-11.5°N, 111-117°E (phía đông nam xa, giữa Biển Đông)
    // Trên canvas: đặt biểu tượng ở phía đông (bên phải), vĩ độ tương đối chính xác
    ctx.save();

    // Hoàng Sa — phía đông ngang miền Trung (~vĩ độ 16.5°N)
    const hsX = 115, hsY = 80;
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 6;
    ctx.fillStyle = '#22d3ee';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(hsX, hsY, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Trường Sa — phía đông nam (~vĩ độ 10°N)
    const tsX = 112, tsY = 130;
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 6;
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(tsX, tsY, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  private drawFeatureGeometry(ctx: CanvasRenderingContext2D, geometry: any, bbox: any, scaleInfo: any, dx: number, dy: number) {
    if (geometry.type === 'Polygon') {
      this.drawPolygonRing(ctx, geometry.coordinates, bbox, scaleInfo, dx, dy);
    } else if (geometry.type === 'MultiPolygon') {
      geometry.coordinates.forEach((polygon: any) => {
        this.drawPolygonRing(ctx, polygon, bbox, scaleInfo, dx, dy);
      });
    }
  }

  private drawPolygonRing(ctx: CanvasRenderingContext2D, rings: any[][][], bbox: any, scaleInfo: any, dx: number, dy: number) {
    ctx.beginPath();
    rings.forEach((ring) => {
      if (ring.length < 3) return;

      ring.forEach((pt, ptIdx) => {
        const lng = pt[0];
        const lat = pt[1];

        const x = scaleInfo.offsetX + (lng - bbox.minLng) * scaleInfo.scale + dx;
        const y = scaleInfo.offsetY + (bbox.maxLat - lat) * scaleInfo.scale + dy;

        if (ptIdx === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });
    });
    ctx.fill();
    ctx.stroke();
  }

  private async updateMiniMapSelection(provinceCode: string) {
    this.selectedProvinceCode = provinceCode;
    
    // Cập nhật tên tỉnh
    const prov = this.provinces.find(p => p.code === provinceCode);
    const provNameLabel = document.getElementById('province-minimap-name');
    if (provNameLabel && prov) {
      provNameLabel.textContent = prov.name;
    }

    // Vẽ lại Việt Nam Canvas để tô highlight tỉnh mới
    this.drawVietnamMinimap();

    // Load boundary của tỉnh từ backend để vẽ Canvas tỉnh phóng to
    const canvasProv = document.getElementById('canvas-province') as HTMLCanvasElement;
    if (!canvasProv) return;
    const ctx = canvasProv.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasProv.width, canvasProv.height);
    
    // Dark background for loading state
    const bgGrad = ctx.createRadialGradient(canvasProv.width / 2, canvasProv.height / 2, 10, canvasProv.width / 2, canvasProv.height / 2, canvasProv.height * 0.8);
    bgGrad.addColorStop(0, '#1e293b');
    bgGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, canvasProv.width, canvasProv.height);

    // Show loading text
    ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
    ctx.font = '9px "Plus Jakarta Sans"';
    ctx.textAlign = 'center';
    ctx.fillText('Đang tải 3D...', canvasProv.width / 2, canvasProv.height / 2);

    try {
      const response = await fetch(`http://127.0.0.1:8005/api/provinces/${provinceCode}/boundary`);
      if (!response.ok) throw new Error('API boundary error');
      const boundaryData = await response.json();
      
      // API trả về FeatureCollection, cần trích xuất Feature đầu tiên
      let featureData = boundaryData;
      if (boundaryData.type === 'FeatureCollection' && boundaryData.features?.length > 0) {
        featureData = boundaryData.features[0];
      }
      
      this.currentProvinceGeoJSON = featureData;
      this.drawProvinceMinimap();
    } catch (e) {
      console.warn('Could not load province boundary for minimap:', e);
      ctx.clearRect(0, 0, canvasProv.width, canvasProv.height);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, canvasProv.width, canvasProv.height);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
      ctx.textAlign = 'center';
      ctx.fillText('Chưa có dữ liệu', canvasProv.width / 2, canvasProv.height / 2);
    }
  }

  private drawProvinceMinimap() {
    const canvas = document.getElementById('canvas-province') as HTMLCanvasElement;
    if (!canvas || !this.currentProvinceGeoJSON) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Nền gradient tối
    const bgGrad = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, 10, canvas.width / 2, canvas.height / 2, canvas.height * 0.8);
    bgGrad.addColorStop(0, '#1e293b');
    bgGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const geometry = this.currentProvinceGeoJSON.geometry;
    if (!geometry) return;

    // 1. Tính toán bounding box của riêng tỉnh này
    let minLng = 180, maxLng = -180, minLat = 90, maxLat = -90;

    const updateBBox = (pt: number[]) => {
      const lng = pt[0];
      const lat = pt[1];
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    };

    if (geometry.type === 'Polygon') {
      geometry.coordinates[0].forEach(updateBBox);
    } else if (geometry.type === 'MultiPolygon') {
      geometry.coordinates.forEach((polygon: any) => {
        polygon[0].forEach(updateBBox);
      });
    }

    const bbox = { minLng, maxLng, minLat, maxLat };
    const scaleInfo = this.getScaleAndOffset(bbox, canvas.width, canvas.height, 12);

    // 2. Vẽ glow nền mềm cho tỉnh (ambient light)
    ctx.save();
    ctx.shadowColor = '#F27024';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = 'rgba(242, 112, 36, 0.08)';
    ctx.strokeStyle = 'transparent';
    this.drawFeatureGeometry(ctx, geometry, bbox, scaleInfo, 0, 0);
    ctx.restore();

    // 3. Vẽ lớp đùn 3D — gradient độ sâu từ tối đến sáng
    const extrusionHeight = 8;
    for (let h = extrusionHeight; h > 0; h--) {
      ctx.save();
      const ratio = h / extrusionHeight;
      const r = Math.round(194 * (0.3 + ratio * 0.5));
      const g = Math.round(65 * (0.3 + ratio * 0.5));
      const b = Math.round(12 * (0.3 + ratio * 0.5));
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.strokeStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.lineWidth = 0.3;
      this.drawFeatureGeometry(ctx, geometry, bbox, scaleInfo, 0, h);
      ctx.restore();
    }

    // 4. Vẽ mặt trên cùng (Top Face) phóng to — gradient nổi bật
    ctx.save();
    ctx.shadowColor = '#F27024';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 0;

    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, '#fcd34d');   // Vàng sáng
    grad.addColorStop(0.3, '#fb923c'); // Cam sáng
    grad.addColorStop(0.7, '#F27024'); // Cam chủ đạo
    grad.addColorStop(1, '#ea580c');   // Cam đậm

    ctx.fillStyle = grad;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;

    this.drawFeatureGeometry(ctx, geometry, bbox, scaleInfo, 0, 0);
    ctx.restore();

    // 5. Viền highlight sáng bên trong (inner glow) — hiệu ứng bề mặt sáng bóng
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 2;
    ctx.fillStyle = 'transparent';
    this.drawFeatureGeometry(ctx, geometry, bbox, scaleInfo, -0.5, -0.5);
    ctx.restore();
  }
}

// Start Application
window.addEventListener('DOMContentLoaded', () => {
  new MapApp()
})
