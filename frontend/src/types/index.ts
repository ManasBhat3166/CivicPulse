export type Role = 'ADMIN' | 'COORDINATOR' | 'VIEWER'
export type Status = 'PENDING' | 'RESOLVED'
export type Sentiment = 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE'
export type Category = 'WATER_SUPPLY' | 'ROAD_DAMAGE' | 'ELECTRICITY' | 'SANITATION' | 'PUBLIC_HEALTH' | 'PUBLIC_TRANSPORT' | 'OTHER'
export interface User { id: number; name: string; email: string; role: Role }
export interface Session { access_token: string; token_type: string; user: User }
export interface Summary {
  total_wards: number; total_voters: number; total_booths: number; citizens_reached: number
  outreach_percentage: number; total_grievances: number; pending: number; resolved: number; resolution_rate: number
}
export interface Ward extends Omit<Summary, 'total_wards'> { id: number; ward_code: string; ward_name: string }
export interface Constituency {
  profile: { id: number; leader_name: string; constituency_name: string; district: string; state: string; description: string | null }
  summary: Summary; wards: Ward[]
}
export interface Analytics {
  ward_id: number | null; summary: Summary; wards: Ward[]
  status_breakdown: { status: Status; count: number; percentage: number }[]
  sentiment_breakdown: { sentiment: Sentiment; count: number; percentage: number }[]
  issue_breakdown: { category: Category; count: number }[]
  top_ward_issues: { ward_name: string; category: Category; count: number }[]
}
export interface Grievance {
  id: number; citizen_name: string; mobile: string; ward_id: number; ward_name: string
  issue_category: Category; sentiment: Sentiment; notes: string | null; status: Status
  created_at: string; updated_at: string; resolved_at: string | null
}
export interface GrievancePage { items: Grievance[]; total: number; page: number; limit: number; pages: number }
export interface GrievanceInput {
  citizen_name: string; mobile: string; ward_id: number; issue_category: Category; sentiment: Sentiment
  notes: string | null; client_request_id: string
}
