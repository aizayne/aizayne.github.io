import math

# Fare constants
BASE_FARE = 15.0       # PHP for first 1km
PER_KM_RATE = 10.0     # PHP per km after first km
MIN_DISTANCE_KM = 1.0  # minimum distance for base fare


def haversine_distance(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Calculate distance between two GPS coordinates in kilometers using Haversine formula."""
    R = 6371  # Earth's radius in km

    lat1_rad = math.radians(lat1)
    lat2_rad = math.radians(lat2)
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)

    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(dlng / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    return R * c


def calculate_fare(distance_km: float) -> float:
    """Calculate fare based on distance. Base fare P15 for first 1km, P10/km after."""
    if distance_km <= MIN_DISTANCE_KM:
        return BASE_FARE
    extra_km = distance_km - MIN_DISTANCE_KM
    return round(BASE_FARE + (extra_km * PER_KM_RATE), 2)
