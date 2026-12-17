"""
Pan-India Agricultural Geography, Soil Profiles, Schemes, Mandi Benchmarks & Pest Alerts.
Covers all Indian States/UTs with 66 major agricultural districts (including all 30 unique Odisha districts).
"""
from datetime import date
from typing import Any, Dict, List, Optional

INDIA_STATES: List[Dict[str, str]] = [
    {"code": "AP", "name": "Andhra Pradesh", "primary_language": "te"},
    {"code": "AR", "name": "Arunachal Pradesh", "primary_language": "en"},
    {"code": "AS", "name": "Assam", "primary_language": "as"},
    {"code": "BR", "name": "Bihar", "primary_language": "hi"},
    {"code": "CG", "name": "Chhattisgarh", "primary_language": "hi"},
    {"code": "GA", "name": "Goa", "primary_language": "mr"},
    {"code": "GJ", "name": "Gujarat", "primary_language": "gu"},
    {"code": "HR", "name": "Haryana", "primary_language": "hi"},
    {"code": "HP", "name": "Himachal Pradesh", "primary_language": "hi"},
    {"code": "JH", "name": "Jharkhand", "primary_language": "hi"},
    {"code": "KA", "name": "Karnataka", "primary_language": "kn"},
    {"code": "KL", "name": "Kerala", "primary_language": "ml"},
    {"code": "MP", "name": "Madhya Pradesh", "primary_language": "hi"},
    {"code": "MH", "name": "Maharashtra", "primary_language": "mr"},
    {"code": "MN", "name": "Manipur", "primary_language": "en"},
    {"code": "ML", "name": "Meghalaya", "primary_language": "en"},
    {"code": "MZ", "name": "Mizoram", "primary_language": "en"},
    {"code": "NL", "name": "Nagaland", "primary_language": "en"},
    {"code": "OD", "name": "Odisha", "primary_language": "or"},
    {"code": "PB", "name": "Punjab", "primary_language": "pa"},
    {"code": "RJ", "name": "Rajasthan", "primary_language": "hi"},
    {"code": "SK", "name": "Sikkim", "primary_language": "en"},
    {"code": "TN", "name": "Tamil Nadu", "primary_language": "ta"},
    {"code": "TG", "name": "Telangana", "primary_language": "te"},
    {"code": "TR", "name": "Tripura", "primary_language": "bn"},
    {"code": "UP", "name": "Uttar Pradesh", "primary_language": "hi"},
    {"code": "UK", "name": "Uttarakhand", "primary_language": "hi"},
    {"code": "WB", "name": "West Bengal", "primary_language": "bn"},
]

_RAW_DISTRICTS: List[Dict[str, Any]] = [
    # All 30 Unique Odisha Districts (Fixed: ID 30 is Jajpur instead of duplicate Deogarh/Debagarh)
    {"id": 1, "name": "Khordha", "code": "OD-KH", "state": "Odisha", "state_code": "OD", "latitude": 20.1806, "longitude": 85.6789, "region": "East Coast Plains", "area_sq_km": 2813, "soil_zone": "coastal_alluvial"},
    {"id": 2, "name": "Cuttack", "code": "OD-CT", "state": "Odisha", "state_code": "OD", "latitude": 20.4625, "longitude": 85.8830, "region": "East Coast Plains", "area_sq_km": 3932, "soil_zone": "deltaic_alluvial"},
    {"id": 3, "name": "Puri", "code": "OD-PR", "state": "Odisha", "state_code": "OD", "latitude": 19.8145, "longitude": 85.8312, "region": "East Coast Plains", "area_sq_km": 3055, "soil_zone": "sandy_loam"},
    {"id": 4, "name": "Balasore", "code": "OD-BL", "state": "Odisha", "state_code": "OD", "latitude": 21.4941, "longitude": 86.9346, "region": "East Coast Plains", "area_sq_km": 3806, "soil_zone": "coastal_alluvial"},
    {"id": 5, "name": "Sundargarh", "code": "OD-SG", "state": "Odisha", "state_code": "OD", "latitude": 22.1204, "longitude": 84.3953, "region": "Eastern Plateau", "area_sq_km": 9712, "soil_zone": "lateritic"},
    {"id": 6, "name": "Ganjam", "code": "OD-GM", "state": "Odisha", "state_code": "OD", "latitude": 19.3821, "longitude": 85.0699, "region": "East Coast Plains", "area_sq_km": 8206, "soil_zone": "red_loam"},
    {"id": 7, "name": "Angul", "code": "OD-AN", "state": "Odisha", "state_code": "OD", "latitude": 20.8509, "longitude": 85.0985, "region": "Eastern Plateau", "area_sq_km": 6375, "soil_zone": "mixed_red_yellow"},
    {"id": 8, "name": "Bolangir", "code": "OD-BLR", "state": "Odisha", "state_code": "OD", "latitude": 20.7016, "longitude": 83.5178, "region": "Eastern Plateau", "area_sq_km": 6575, "soil_zone": "mixed_red_black"},
    {"id": 9, "name": "Kalahandi", "code": "OD-KL", "state": "Odisha", "state_code": "OD", "latitude": 19.8486, "longitude": 83.0189, "region": "Eastern Plateau", "area_sq_km": 7920, "soil_zone": "black_cotton"},
    {"id": 10, "name": "Koraput", "code": "OD-KP", "state": "Odisha", "state_code": "OD", "latitude": 18.7801, "longitude": 82.8589, "region": "Eastern Ghat Highlands", "area_sq_km": 8807, "soil_zone": "red_loam"},
    {"id": 11, "name": "Bhadrak", "code": "OD-BD", "state": "Odisha", "state_code": "OD", "latitude": 21.0620, "longitude": 86.5050, "region": "East Coast Plains", "area_sq_km": 2505, "soil_zone": "coastal_alluvial"},
    {"id": 12, "name": "Dhenkanal", "code": "OD-DH", "state": "Odisha", "state_code": "OD", "latitude": 20.6588, "longitude": 85.5998, "region": "Eastern Plateau", "area_sq_km": 4452, "soil_zone": "red_loam"},
    {"id": 13, "name": "Kendrapada", "code": "OD-KN", "state": "Odisha", "state_code": "OD", "latitude": 20.5037, "longitude": 86.4196, "region": "East Coast Plains", "area_sq_km": 2644, "soil_zone": "deltaic_alluvial"},
    {"id": 14, "name": "Jagatsinghpur", "code": "OD-JS", "state": "Odisha", "state_code": "OD", "latitude": 20.2676, "longitude": 86.1673, "region": "East Coast Plains", "area_sq_km": 1759, "soil_zone": "deltaic_alluvial"},
    {"id": 15, "name": "Mayurbhanj", "code": "OD-MY", "state": "Odisha", "state_code": "OD", "latitude": 21.9333, "longitude": 86.7333, "region": "Eastern Plateau", "area_sq_km": 10418, "soil_zone": "lateritic"},
    {"id": 16, "name": "Keonjhar", "code": "OD-KJ", "state": "Odisha", "state_code": "OD", "latitude": 21.6289, "longitude": 85.5818, "region": "Eastern Plateau", "area_sq_km": 8240, "soil_zone": "red_loam"},
    {"id": 17, "name": "Jharsuguda", "code": "OD-JSG", "state": "Odisha", "state_code": "OD", "latitude": 21.8561, "longitude": 84.0049, "region": "Eastern Plateau", "area_sq_km": 2081, "soil_zone": "mixed_red_yellow"},
    {"id": 18, "name": "Sambalpur", "code": "OD-SB", "state": "Odisha", "state_code": "OD", "latitude": 21.4685, "longitude": 83.9793, "region": "Eastern Plateau", "area_sq_km": 6702, "soil_zone": "mixed_red_yellow"},
    {"id": 19, "name": "Subarnapur", "code": "OD-SP", "state": "Odisha", "state_code": "OD", "latitude": 20.8350, "longitude": 83.5350, "region": "Eastern Plateau", "area_sq_km": 2337, "soil_zone": "deltaic_alluvial"},
    {"id": 20, "name": "Nuapada", "code": "OD-NP", "state": "Odisha", "state_code": "OD", "latitude": 20.4800, "longitude": 82.5200, "region": "Eastern Plateau", "area_sq_km": 3852, "soil_zone": "mixed_red_black"},
    {"id": 21, "name": "Rayagada", "code": "OD-RG", "state": "Odisha", "state_code": "OD", "latitude": 19.1700, "longitude": 83.4100, "region": "Eastern Ghat Highlands", "area_sq_km": 7073, "soil_zone": "red_loam"},
    {"id": 22, "name": "Nabarangpur", "code": "OD-NB", "state": "Odisha", "state_code": "OD", "latitude": 19.2272, "longitude": 82.5539, "region": "Eastern Ghat Highlands", "area_sq_km": 5294, "soil_zone": "red_loam"},
    {"id": 23, "name": "Malkangiri", "code": "OD-MK", "state": "Odisha", "state_code": "OD", "latitude": 18.3497, "longitude": 81.9023, "region": "Eastern Ghat Highlands", "area_sq_km": 5791, "soil_zone": "lateritic"},
    {"id": 24, "name": "Kandhamal", "code": "OD-KD", "state": "Odisha", "state_code": "OD", "latitude": 20.2500, "longitude": 84.2333, "region": "Eastern Ghat Highlands", "area_sq_km": 8021, "soil_zone": "lateritic"},
    {"id": 25, "name": "Nayagarh", "code": "OD-NY", "state": "Odisha", "state_code": "OD", "latitude": 20.1292, "longitude": 85.1039, "region": "East Coast Plains", "area_sq_km": 3890, "soil_zone": "red_loam"},
    {"id": 26, "name": "Boudh", "code": "OD-BDH", "state": "Odisha", "state_code": "OD", "latitude": 20.8400, "longitude": 84.3200, "region": "Eastern Plateau", "area_sq_km": 3098, "soil_zone": "mixed_red_yellow"},
    {"id": 27, "name": "Deogarh", "code": "OD-DG", "state": "Odisha", "state_code": "OD", "latitude": 21.5300, "longitude": 84.7300, "region": "Eastern Plateau", "area_sq_km": 2940, "soil_zone": "red_loam"},
    {"id": 28, "name": "Bargarh", "code": "OD-BR", "state": "Odisha", "state_code": "OD", "latitude": 21.3300, "longitude": 83.6200, "region": "Eastern Plateau", "area_sq_km": 5837, "soil_zone": "deltaic_alluvial"},
    {"id": 29, "name": "Gajapati", "code": "OD-GP", "state": "Odisha", "state_code": "OD", "latitude": 18.9600, "longitude": 84.1500, "region": "Eastern Ghat Highlands", "area_sq_km": 4325, "soil_zone": "red_loam"},
    {"id": 30, "name": "Jajpur", "code": "OD-JP", "state": "Odisha", "state_code": "OD", "latitude": 20.8483, "longitude": 86.3373, "region": "East Coast Plains", "area_sq_km": 2899, "soil_zone": "coastal_alluvial"},

    # Pan-India Major Agricultural Hubs Across States
    {"id": 31, "name": "Deoria", "code": "UP-DEO", "state": "Uttar Pradesh", "state_code": "UP", "latitude": 26.5024, "longitude": 83.7791, "region": "Middle Gangetic Plains", "area_sq_km": 2535, "soil_zone": "gangetic_alluvial"},
    {"id": 32, "name": "Varanasi", "code": "UP-VNS", "state": "Uttar Pradesh", "state_code": "UP", "latitude": 25.3176, "longitude": 82.9739, "region": "Middle Gangetic Plains", "area_sq_km": 1535, "soil_zone": "gangetic_alluvial"},
    {"id": 33, "name": "Gorakhpur", "code": "UP-GKP", "state": "Uttar Pradesh", "state_code": "UP", "latitude": 26.7606, "longitude": 83.3732, "region": "Middle Gangetic Plains", "area_sq_km": 3484, "soil_zone": "gangetic_alluvial"},
    {"id": 34, "name": "Lucknow", "code": "UP-LKO", "state": "Uttar Pradesh", "state_code": "UP", "latitude": 26.8467, "longitude": 80.9462, "region": "Upper Gangetic Plains", "area_sq_km": 2528, "soil_zone": "gangetic_alluvial"},
    {"id": 35, "name": "Guntur", "code": "AP-GNT", "state": "Andhra Pradesh", "state_code": "AP", "latitude": 16.3067, "longitude": 80.4365, "region": "East Coast Plains", "area_sq_km": 11391, "soil_zone": "black_cotton"},
    {"id": 36, "name": "Krishna", "code": "AP-KRI", "state": "Andhra Pradesh", "state_code": "AP", "latitude": 16.5062, "longitude": 80.6480, "region": "East Coast Plains", "area_sq_km": 8727, "soil_zone": "deltaic_alluvial"},
    {"id": 37, "name": "East Godavari", "code": "AP-EG", "state": "Andhra Pradesh", "state_code": "AP", "latitude": 17.0005, "longitude": 81.8040, "region": "East Coast Plains", "area_sq_km": 10807, "soil_zone": "deltaic_alluvial"},
    {"id": 38, "name": "Ludhiana", "code": "PB-LDH", "state": "Punjab", "state_code": "PB", "latitude": 30.9010, "longitude": 75.8573, "region": "Trans-Gangetic Plains", "area_sq_km": 3767, "soil_zone": "indo_gangetic_loam"},
    {"id": 39, "name": "Amritsar", "code": "PB-ASR", "state": "Punjab", "state_code": "PB", "latitude": 31.6340, "longitude": 74.8723, "region": "Trans-Gangetic Plains", "area_sq_km": 2683, "soil_zone": "indo_gangetic_loam"},
    {"id": 40, "name": "Karnal", "code": "HR-KNL", "state": "Haryana", "state_code": "HR", "latitude": 29.6857, "longitude": 76.9905, "region": "Trans-Gangetic Plains", "area_sq_km": 2520, "soil_zone": "indo_gangetic_loam"},
    {"id": 41, "name": "Hisar", "code": "HR-HSR", "state": "Haryana", "state_code": "HR", "latitude": 29.1492, "longitude": 75.7217, "region": "Trans-Gangetic Plains", "area_sq_km": 3983, "soil_zone": "sandy_loam"},
    {"id": 42, "name": "Nashik", "code": "MH-NSK", "state": "Maharashtra", "state_code": "MH", "latitude": 19.9975, "longitude": 73.7898, "region": "Western Plateau", "area_sq_km": 15530, "soil_zone": "black_cotton"},
    {"id": 43, "name": "Nagpur", "code": "MH-NGP", "state": "Maharashtra", "state_code": "MH", "latitude": 21.1458, "longitude": 79.0882, "region": "Central Plateau", "area_sq_km": 9892, "soil_zone": "black_cotton"},
    {"id": 44, "name": "Pune", "code": "MH-PUN", "state": "Maharashtra", "state_code": "MH", "latitude": 18.5204, "longitude": 73.8567, "region": "Western Plateau", "area_sq_km": 15643, "soil_zone": "black_cotton"},
    {"id": 45, "name": "Indore", "code": "MP-IND", "state": "Madhya Pradesh", "state_code": "MP", "latitude": 22.7196, "longitude": 75.8577, "region": "Central Highlands", "area_sq_km": 3898, "soil_zone": "black_cotton"},
    {"id": 46, "name": "Ujjain", "code": "MP-UJJ", "state": "Madhya Pradesh", "state_code": "MP", "latitude": 23.1765, "longitude": 75.7885, "region": "Central Highlands", "area_sq_km": 6091, "soil_zone": "black_cotton"},
    {"id": 47, "name": "Anand", "code": "GJ-AND", "state": "Gujarat", "state_code": "GJ", "latitude": 22.5645, "longitude": 72.9289, "region": "Gujarat Plains", "area_sq_km": 2942, "soil_zone": "sandy_loam"},
    {"id": 48, "name": "Rajkot", "code": "GJ-RJT", "state": "Gujarat", "state_code": "GJ", "latitude": 22.3039, "longitude": 70.8022, "region": "Gujarat Plains", "area_sq_km": 7550, "soil_zone": "black_cotton"},
    {"id": 49, "name": "Jaipur", "code": "RJ-JPR", "state": "Rajasthan", "state_code": "RJ", "latitude": 26.9124, "longitude": 75.7873, "region": "Western Dry Region", "area_sq_km": 11143, "soil_zone": "arid_sandy"},
    {"id": 50, "name": "Kota", "code": "RJ-KOT", "state": "Rajasthan", "state_code": "RJ", "latitude": 25.2138, "longitude": 75.8648, "region": "Central Highlands", "area_sq_km": 5217, "soil_zone": "black_cotton"},
    {"id": 51, "name": "Thanjavur", "code": "TN-TNJ", "state": "Tamil Nadu", "state_code": "TN", "latitude": 10.7870, "longitude": 79.1378, "region": "East Coast Plains", "area_sq_km": 3397, "soil_zone": "deltaic_alluvial"},
    {"id": 52, "name": "Coimbatore", "code": "TN-CBE", "state": "Tamil Nadu", "state_code": "TN", "latitude": 11.0168, "longitude": 76.9558, "region": "Southern Plateau", "area_sq_km": 4723, "soil_zone": "red_loam"},
    {"id": 53, "name": "Mandya", "code": "KA-MDY", "state": "Karnataka", "state_code": "KA", "latitude": 12.5218, "longitude": 76.8951, "region": "Southern Plateau", "area_sq_km": 4961, "soil_zone": "red_loam"},
    {"id": 54, "name": "Mysuru", "code": "KA-MYS", "state": "Karnataka", "state_code": "KA", "latitude": 12.2958, "longitude": 76.6394, "region": "Southern Plateau", "area_sq_km": 6854, "soil_zone": "red_loam"},
    {"id": 55, "name": "Warangal", "code": "TG-WGL", "state": "Telangana", "state_code": "TG", "latitude": 17.9689, "longitude": 79.5941, "region": "Southern Plateau", "area_sq_km": 4008, "soil_zone": "black_cotton"},
    {"id": 56, "name": "Nizamabad", "code": "TG-NZB", "state": "Telangana", "state_code": "TG", "latitude": 18.6725, "longitude": 78.0941, "region": "Southern Plateau", "area_sq_km": 4288, "soil_zone": "black_cotton"},
    {"id": 57, "name": "Purba Bardhaman", "code": "WB-BWN", "state": "West Bengal", "state_code": "WB", "latitude": 23.2324, "longitude": 87.8615, "region": "Lower Gangetic Plains", "area_sq_km": 5433, "soil_zone": "gangetic_alluvial"},
    {"id": 58, "name": "Hooghly", "code": "WB-HGY", "state": "West Bengal", "state_code": "WB", "latitude": 22.9088, "longitude": 88.3967, "region": "Lower Gangetic Plains", "area_sq_km": 3149, "soil_zone": "gangetic_alluvial"},
    {"id": 59, "name": "Patna", "code": "BR-PAT", "state": "Bihar", "state_code": "BR", "latitude": 25.5941, "longitude": 85.1376, "region": "Middle Gangetic Plains", "area_sq_km": 3202, "soil_zone": "gangetic_alluvial"},
    {"id": 60, "name": "Muzaffarpur", "code": "BR-MZF", "state": "Bihar", "state_code": "BR", "latitude": 26.1197, "longitude": 85.3910, "region": "Middle Gangetic Plains", "area_sq_km": 3172, "soil_zone": "gangetic_alluvial"},
    {"id": 61, "name": "Palakkad", "code": "KL-PKD", "state": "Kerala", "state_code": "KL", "latitude": 10.7867, "longitude": 76.6548, "region": "West Coast Plains", "area_sq_km": 4480, "soil_zone": "lateritic"},
    {"id": 62, "name": "Nagaon", "code": "AS-NGN", "state": "Assam", "state_code": "AS", "latitude": 26.3452, "longitude": 92.6840, "region": "Eastern Himalayan", "area_sq_km": 2287, "soil_zone": "brahmaputra_alluvial"},
    {"id": 63, "name": "Raipur", "code": "CG-RPR", "state": "Chhattisgarh", "state_code": "CG", "latitude": 21.2514, "longitude": 81.6296, "region": "Eastern Plateau", "area_sq_km": 2892, "soil_zone": "mixed_red_yellow"},
    {"id": 64, "name": "Ranchi", "code": "JH-RNC", "state": "Jharkhand", "state_code": "JH", "latitude": 23.3441, "longitude": 85.3096, "region": "Eastern Plateau", "area_sq_km": 5097, "soil_zone": "red_loam"},
    {"id": 65, "name": "Udham Singh Nagar", "code": "UK-USN", "state": "Uttarakhand", "state_code": "UK", "latitude": 28.9875, "longitude": 79.4141, "region": "Western Himalayan Terai", "area_sq_km": 2542, "soil_zone": "indo_gangetic_loam"},
    {"id": 66, "name": "Shimla", "code": "HP-SML", "state": "Himachal Pradesh", "state_code": "HP", "latitude": 31.1048, "longitude": 77.1734, "region": "Western Himalayan", "area_sq_km": 5131, "soil_zone": "mountain_loam"},
    {"id": 67, "name": "Itanagar", "code": "AR-ITA", "state": "Arunachal Pradesh", "state_code": "AR", "latitude": 27.0844, "longitude": 93.6053, "region": "Eastern Himalayan", "area_sq_km": 3460, "soil_zone": "mountain_loam"},
    {"id": 68, "name": "South Goa", "code": "GA-SG", "state": "Goa", "state_code": "GA", "latitude": 15.2993, "longitude": 74.1240, "region": "West Coast Plains", "area_sq_km": 1966, "soil_zone": "lateritic"},
    {"id": 69, "name": "Imphal West", "code": "MN-IMP", "state": "Manipur", "state_code": "MN", "latitude": 24.8170, "longitude": 93.9368, "region": "Eastern Himalayan", "area_sq_km": 519, "soil_zone": "brahmaputra_alluvial"},
    {"id": 70, "name": "East Khasi Hills", "code": "ML-EKH", "state": "Meghalaya", "state_code": "ML", "latitude": 25.5788, "longitude": 91.8933, "region": "Eastern Himalayan", "area_sq_km": 2748, "soil_zone": "lateritic"},
    {"id": 71, "name": "Aizawl", "code": "MZ-AIZ", "state": "Mizoram", "state_code": "MZ", "latitude": 23.7271, "longitude": 92.7176, "region": "Eastern Himalayan", "area_sq_km": 3576, "soil_zone": "mountain_loam"},
    {"id": 72, "name": "Dimapur", "code": "NL-DMP", "state": "Nagaland", "state_code": "NL", "latitude": 25.9091, "longitude": 93.7266, "region": "Eastern Himalayan", "area_sq_km": 927, "soil_zone": "brahmaputra_alluvial"},
    {"id": 73, "name": "Gangtok", "code": "SK-GTK", "state": "Sikkim", "state_code": "SK", "latitude": 27.3389, "longitude": 88.6065, "region": "Eastern Himalayan", "area_sq_km": 954, "soil_zone": "mountain_loam"},
    {"id": 74, "name": "West Tripura", "code": "TR-WTR", "state": "Tripura", "state_code": "TR", "latitude": 23.8315, "longitude": 91.2868, "region": "Eastern Himalayan", "area_sq_km": 983, "soil_zone": "mixed_red_yellow"},
]

_SOIL_ZONE_BASELINES: Dict[str, Dict[str, Any]] = {
    "coastal_alluvial": {"nitrogen": 45.2, "phosphorus": 19.4, "potassium": 33.8, "ph": 6.8, "moisture": 66.5, "organic_matter": 2.2, "soil_type": "Coastal Alluvial"},
    "deltaic_alluvial": {"nitrogen": 46.8, "phosphorus": 21.0, "potassium": 36.4, "ph": 7.0, "moisture": 69.0, "organic_matter": 2.4, "soil_type": "Deltaic Alluvial"},
    "gangetic_alluvial": {"nitrogen": 49.5, "phosphorus": 22.8, "potassium": 39.0, "ph": 7.2, "moisture": 67.0, "organic_matter": 2.3, "soil_type": "Gangetic Alluvial Loam"},
    "indo_gangetic_loam": {"nitrogen": 51.2, "phosphorus": 24.1, "potassium": 41.5, "ph": 7.4, "moisture": 64.5, "organic_matter": 2.1, "soil_type": "Indo-Gangetic Loam"},
    "brahmaputra_alluvial": {"nitrogen": 47.0, "phosphorus": 18.6, "potassium": 32.0, "ph": 5.9, "moisture": 74.0, "organic_matter": 2.7, "soil_type": "Brahmaputra Valley Alluvial"},
    "black_cotton": {"nitrogen": 38.4, "phosphorus": 18.2, "potassium": 44.6, "ph": 7.6, "moisture": 61.0, "organic_matter": 1.9, "soil_type": "Black Cotton (Vertisol)"},
    "red_loam": {"nitrogen": 39.6, "phosphorus": 16.8, "potassium": 30.5, "ph": 6.5, "moisture": 59.5, "organic_matter": 1.9, "soil_type": "Red Loam (Alfisol)"},
    "lateritic": {"nitrogen": 35.4, "phosphorus": 14.2, "potassium": 25.8, "ph": 5.8, "moisture": 57.5, "organic_matter": 1.8, "soil_type": "Lateritic"},
    "mixed_red_yellow": {"nitrogen": 40.8, "phosphorus": 17.5, "potassium": 31.4, "ph": 6.6, "moisture": 60.5, "organic_matter": 2.0, "soil_type": "Mixed Red & Yellow"},
    "mixed_red_black": {"nitrogen": 37.2, "phosphorus": 16.1, "potassium": 34.8, "ph": 6.9, "moisture": 56.8, "organic_matter": 1.8, "soil_type": "Mixed Red & Black"},
    "sandy_loam": {"nitrogen": 36.9, "phosphorus": 15.6, "potassium": 28.4, "ph": 6.8, "moisture": 54.0, "organic_matter": 1.6, "soil_type": "Sandy Loam"},
    "arid_sandy": {"nitrogen": 28.5, "phosphorus": 12.4, "potassium": 26.0, "ph": 7.9, "moisture": 38.5, "organic_matter": 1.1, "soil_type": "Arid Sandy (Aridisol)"},
    "mountain_loam": {"nitrogen": 44.0, "phosphorus": 19.0, "potassium": 33.0, "ph": 6.1, "moisture": 63.0, "organic_matter": 2.8, "soil_type": "Sub-Himalayan Forest Loam"},
}

ALL_INDIA_DISTRICTS: List[Dict[str, Any]] = [
    {
        **d,
        "area_hectares": d["area_sq_km"] * 100,
    }
    for d in _RAW_DISTRICTS
]


def get_soil_for_district(district_id: int) -> Dict[str, Any]:
    district = next((d for d in ALL_INDIA_DISTRICTS if d["id"] == district_id), ALL_INDIA_DISTRICTS[0])
    base = dict(_SOIL_ZONE_BASELINES.get(district["soil_zone"], _SOIL_ZONE_BASELINES["red_loam"]))
    # Deterministic micro-offset by district coordinates so adjacent districts have realistic variance
    lat_offset = round(((district["latitude"] * 7.3) % 3.6) - 1.8, 1)
    lon_offset = round(((district["longitude"] * 5.1) % 2.4) - 1.2, 1)
    nitrogen = round(base["nitrogen"] + lat_offset, 1)
    phosphorus = round(base["phosphorus"] + (lon_offset * 0.6), 1)
    potassium = round(base["potassium"] + lon_offset, 1)
    moisture = round(base["moisture"] + (lat_offset * 0.8), 1)
    return {
        "nitrogen": nitrogen,
        "phosphorus": phosphorus,
        "potassium": potassium,
        "ph": base["ph"],
        "moisture": moisture,
        "moisture_percentage": moisture,
        "organic_matter": base["organic_matter"],
        "soil_type": base["soil_type"],
        "agro_zone": district["region"],
    }


def filter_districts(state: Optional[str] = None) -> List[Dict[str, Any]]:
    if not state or state.strip().lower() in ("all", "india", "all_india"):
        return ALL_INDIA_DISTRICTS
    q = state.strip().lower()
    return [
        d for d in ALL_INDIA_DISTRICTS
        if d["state"].lower() == q or d["state_code"].lower() == q
    ]


GOVERNMENT_SCHEMES: List[Dict[str, Any]] = [
    {
        "id": 1,
        "name": "PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)",
        "type": "Central",
        "state": "All India",
        "description": "Direct income support of ₹6,000/year in three equal DBT instalments to eligible farmer families across India.",
        "eligibility": "All cultivable landholding farmer families (subject to exclusion criteria)",
        "benefits": "₹6,000 per year directly into Aadhaar-seeded bank account",
        "application_url": "https://pmkisan.gov.in",
        "contact": "Common Service Centre (CSC) / Patwari / Block Agriculture Office",
    },
    {
        "id": 2,
        "name": "Pradhan Mantri Fasal Bima Yojana (PMFBY)",
        "type": "Central",
        "state": "All India",
        "description": "Crop insurance against drought, flood, cyclone, hailstorm, and pest/disease outbreaks.",
        "eligibility": "All farmers growing notified crops in notified areas",
        "benefits": "Low farmer premium: 2% for Kharif, 1.5% for Rabi, 5% for commercial/horticultural crops",
        "application_url": "https://pmfby.gov.in",
        "contact": "Bank Branch / CSC / PMFBY Helpline 14447",
    },
    {
        "id": 3,
        "name": "Pradhan Mantri Krishi Sinchai Yojana (PMKSY — Per Drop More Crop)",
        "type": "Central",
        "state": "All India",
        "description": "Micro-irrigation subsidy for drip and sprinkler systems to conserve water and improve fertilizer efficiency.",
        "eligibility": "All farmers across India",
        "benefits": "Up to 55% subsidy for small & marginal farmers and 45% for other farmers",
        "application_url": "https://pmksy.gov.in",
        "contact": "District Horticulture / Agriculture Officer",
    },
    {
        "id": 4,
        "name": "Soil Health Card & Nutrient Management Scheme",
        "type": "Central",
        "state": "All India",
        "description": "Plot-level soil testing for 12 parameters (N, P, K, pH, EC, OC, S, Zn, Fe, Cu, Mn, B) with crop-wise fertilizer dosage advice.",
        "eligibility": "All cultivators nationwide",
        "benefits": "Free soil test report and tailored NPK + micronutrient advisory every 3 years",
        "application_url": "https://soilhealth.dac.gov.in",
        "contact": "District Soil Testing Laboratory / Krishi Vigyan Kendra (KVK)",
    },
    {
        "id": 5,
        "name": "e-NAM (National Agriculture Market)",
        "type": "Central",
        "state": "All India",
        "description": "Pan-India electronic trading portal networking APMC mandis for transparent price discovery.",
        "eligibility": "All farmers selling produce at e-NAM integrated mandis",
        "benefits": "Online competitive bidding, quality assaying, and direct bank settlement",
        "application_url": "https://enam.gov.in",
        "contact": "Local APMC Mandi Secretary / e-NAM Toll-Free 1800-270-0224",
    },
    {
        "id": 6,
        "name": "KALIA / CM-Kisan Yojana",
        "type": "State",
        "state": "Odisha",
        "description": "State cultivation and livelihood assistance for small, marginal, and landless agricultural households in Odisha.",
        "eligibility": "Small/marginal farmers and landless agricultural households in Odisha",
        "benefits": "Seasonal cultivation support + livelihood assistance for landless households",
        "application_url": "https://kalia.odisha.gov.in",
        "contact": "Block Agriculture Officer (Odisha)",
    },
    {
        "id": 7,
        "name": "Rythu Bharosa / Annadata Sukhibhava",
        "type": "State",
        "state": "Andhra Pradesh",
        "description": "State investment support supplementing PM-KISAN for farmers and tenant cultivators in Andhra Pradesh.",
        "eligibility": "Eligible landholding and licensed tenant farmers in Andhra Pradesh",
        "benefits": "Annual crop investment assistance across Kharif and Rabi seasons",
        "application_url": "https://apagrisnet.gov.in",
        "contact": "Rythu Seva Kendra (RSK) / Mandal Agriculture Officer",
    },
    {
        "id": 8,
        "name": "PM-KUSUM Solar Pump Subsidy (UP / MP / Rajasthan / Maharashtra)",
        "type": "Central-State",
        "state": "Uttar Pradesh",
        "description": "Subsidised standalone solar agriculture pumps (2 HP to 10 HP) reducing diesel irrigation expenses.",
        "eligibility": "Individual farmers and FPOs with irrigation source",
        "benefits": "Up to 60% combined Central + State capital subsidy on solar irrigation pumps",
        "application_url": "https://pmkusum.mnre.gov.in",
        "contact": "State Agriculture Department / Renewable Energy Nodal Agency",
    },
]


MANDI_BENCHMARKS: List[Dict[str, Any]] = [
    {"crop_id": 1, "crop_name": "Rice", "state": "Odisha", "district_id": 1, "district_name": "Khordha", "mandi_name": "Bhubaneswar Mandi", "price_per_quintal": 2300, "trend": "Increasing", "source": "sample"},
    {"crop_id": 2, "crop_name": "Wheat", "state": "Uttar Pradesh", "district_id": 31, "district_name": "Deoria", "mandi_name": "Deoria APMC", "price_per_quintal": 2375, "trend": "Increasing", "source": "sample"},
    {"crop_id": 2, "crop_name": "Wheat", "state": "Punjab", "district_id": 38, "district_name": "Ludhiana", "mandi_name": "Khanna / Ludhiana Mandi", "price_per_quintal": 2425, "trend": "Stable", "source": "sample"},
    {"crop_id": 3, "crop_name": "Pigeon Pea", "state": "Maharashtra", "district_id": 43, "district_name": "Nagpur", "mandi_name": "Nagpur APMC", "price_per_quintal": 7450, "trend": "Increasing", "source": "sample"},
    {"crop_id": 4, "crop_name": "Black Gram", "state": "Andhra Pradesh", "district_id": 35, "district_name": "Guntur", "mandi_name": "Guntur Market Yard", "price_per_quintal": 7300, "trend": "Stable", "source": "sample"},
    {"crop_id": 5, "crop_name": "Mustard", "state": "Rajasthan", "district_id": 49, "district_name": "Jaipur", "mandi_name": "Jaipur Grain Mandi", "price_per_quintal": 5650, "trend": "Increasing", "source": "sample"},
    {"crop_id": 6, "crop_name": "Maize", "state": "Karnataka", "district_id": 53, "district_name": "Mandya", "mandi_name": "Mandya APMC", "price_per_quintal": 2225, "trend": "Stable", "source": "sample"},
    {"crop_id": 7, "crop_name": "Tomato", "state": "Maharashtra", "district_id": 42, "district_name": "Nashik", "mandi_name": "Pimpalgaon / Nashik Mandi", "price_per_quintal": 1850, "trend": "Increasing", "source": "sample"},
    {"crop_id": 1, "crop_name": "Rice", "state": "Tamil Nadu", "district_id": 51, "district_name": "Thanjavur", "mandi_name": "Thanjavur Regulated Market", "price_per_quintal": 2340, "trend": "Stable", "source": "sample"},
    {"crop_id": 1, "crop_name": "Rice", "state": "West Bengal", "district_id": 57, "district_name": "Purba Bardhaman", "mandi_name": "Bardhaman Mandi", "price_per_quintal": 2290, "trend": "Increasing", "source": "sample"},
]


def get_pest_alerts(district_id: Optional[int] = None, state: Optional[str] = None) -> List[Dict[str, Any]]:
    today = date.today().isoformat()
    base = [
        {"id": 1, "state": "Odisha", "district_id": 1, "district_name": "Khordha", "pest_name": "Brown Plant Hopper", "severity": "Medium", "affected_crops": ["Rice"], "alert_date": today, "recommended_action": "Apply neem-based Azadirachtin 0.03% and avoid excess urea top-dressing; drain standing water for 2–3 days."},
        {"id": 2, "state": "Odisha", "district_id": 2, "district_name": "Cuttack", "pest_name": "Yellow Stem Borer", "severity": "High", "affected_crops": ["Rice"], "alert_date": today, "recommended_action": "Install pheromone traps (20/ha) and release Trichogramma japonicum eggcards or apply recommended granular insecticide at tillering."},
        {"id": 3, "state": "Uttar Pradesh", "district_id": 31, "district_name": "Deoria", "pest_name": "Yellow Rust & Aphid Watch", "severity": "Medium", "affected_crops": ["Wheat", "Mustard"], "alert_date": today, "recommended_action": "Scout lower wheat leaves for yellow stripe pustules; use yellow sticky traps for mustard aphids."},
        {"id": 4, "state": "Andhra Pradesh", "district_id": 35, "district_name": "Guntur", "pest_name": "Thrips & Whitefly Complex", "severity": "High", "affected_crops": ["Tomato", "Chilli"], "alert_date": today, "recommended_action": "Install blue/yellow sticky traps (25/ha) and spray neem oil 1500 ppm; remove leaf-curl infected plants early."},
        {"id": 5, "state": "Punjab", "district_id": 38, "district_name": "Ludhiana", "pest_name": "Pink Stem Borer", "severity": "Medium", "affected_crops": ["Wheat", "Maize"], "alert_date": today, "recommended_action": "Monitor early tillering wheat fields sown after rice residue; irrigate lightly if larval dead-hearts appear."},
        {"id": 6, "state": "Maharashtra", "district_id": 42, "district_name": "Nashik", "pest_name": "Early Blight & Fruit Borer", "severity": "Medium", "affected_crops": ["Tomato"], "alert_date": today, "recommended_action": "Prune lower leaves touching damp soil, stake vines for airflow, and use pheromone traps (12/ha)."},
        {"id": 7, "state": "Tamil Nadu", "district_id": 51, "district_name": "Thanjavur", "pest_name": "Rice Leaf Folder", "severity": "Low", "affected_crops": ["Rice"], "alert_date": today, "recommended_action": "Avoid excessive nitrogenous fertilizer and conserve natural spider/ladybird predators."},
    ]
    if district_id is not None:
        base = [a for a in base if a["district_id"] == district_id]
    if state:
        q = state.strip().lower()
        base = [a for a in base if a["state"].lower() == q]
    return base
