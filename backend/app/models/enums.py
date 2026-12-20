from enum import Enum


class UserRole(str, Enum):
    ADMIN = "ADMIN"
    COORDINATOR = "COORDINATOR"
    VIEWER = "VIEWER"


class GrievanceStatus(str, Enum):
    PENDING = "PENDING"
    RESOLVED = "RESOLVED"


class Sentiment(str, Enum):
    POSITIVE = "POSITIVE"
    NEUTRAL = "NEUTRAL"
    NEGATIVE = "NEGATIVE"


class IssueCategory(str, Enum):
    WATER_SUPPLY = "WATER_SUPPLY"
    ROAD_DAMAGE = "ROAD_DAMAGE"
    ELECTRICITY = "ELECTRICITY"
    SANITATION = "SANITATION"
    PUBLIC_HEALTH = "PUBLIC_HEALTH"
    PUBLIC_TRANSPORT = "PUBLIC_TRANSPORT"
    OTHER = "OTHER"