import type { Category, Sentiment } from '../types'

export const categories: Category[] = ['WATER_SUPPLY', 'ROAD_DAMAGE', 'ELECTRICITY', 'SANITATION', 'PUBLIC_HEALTH', 'PUBLIC_TRANSPORT', 'OTHER']
export const sentiments: Sentiment[] = ['POSITIVE', 'NEUTRAL', 'NEGATIVE']
export function humanize(value: string) { return value.toLowerCase().replaceAll('_', ' ').replace(/\b\w/g, c => c.toUpperCase()) }
export function number(value: number) { return new Intl.NumberFormat('en-IN').format(value) }
export function percent(value: number) { return `${value.toFixed(1)}%` }
export function shortDate(value: string) { return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value)) }
