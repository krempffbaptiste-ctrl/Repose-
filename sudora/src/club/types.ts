export type EventCategory = "breakfast" | "lunch" | "afterwork" | "masterclass" | "conference" | "networking" | "coworking" | "thematique";
export type VenueType = "restaurant" | "coffee" | "coworking" | "hotel" | "salle" | "evenementiel";
export type PipelineStage = "prospect" | "contacte" | "rendezvous" | "negociation" | "confirme";
export type SubStatus = "incomplete" | "trialing" | "active" | "past_due" | "canceled";
export type Visibility = "members" | "connections" | "hidden";
export type ProjectType = "creation" | "independant" | "entreprise" | "investisseur" | "etudiant";

export interface City { id: string; name: string; dept: string; lon: number; lat: number; photo: string; status: "lancement" | "preparation"; lead: string; intro: string }
export interface ClubEvent { id: string; title: string; category: EventCategory; cityId: string; venueId: string | null; photo: string; description: string; date: string; start: string; end: string; address: string; seats: number; taken: number; priceCents: number; status: "ouvert" | "annule"; demo: boolean }
export interface Booking { id: string; kind: "event" | "masterclass"; eventId: string; memberId: string; status: "confirmed" | "waitlist" | "cancelled" | "attended" | "noshow"; at: string }
export interface Venue { id: string; name: string; type: VenueType; cityId: string; lon: number; lat: number; address: string; photos: string[]; description: string; services: string[]; perks: string[]; stage: PipelineStage; demo: boolean }
export interface Member { id: string; firstName: string; lastName: string; email: string; cityId: string; sector: string; bio: string; company: string; projectType: ProjectType; skills: string[]; goals: string[]; needs: string[]; interests: string[]; photo?: string; visibility: Visibility; showEmail: boolean; role: "member" | "admin"; suspended: boolean; joined: string; referralCode: string; referredBy?: string; demo: boolean }
export interface Subscription { memberId: string; status: SubStatus; startedAt: string; trialEnd: string; periodEnd: string; cancelAtPeriodEnd: boolean; canceledAt?: string; promo?: string }
export interface Payment { id: string; memberId: string; amountCents: number; date: string; status: "paid" | "failed" | "refunded"; number: string }
export interface Connection { id: string; from: string; to: string; status: "pending" | "accepted" | "declined"; note: string; at: string }
export interface Message { id: string; from: string; to: string; body: string; at: string; read: boolean }
export interface Masterclass { id: string; title: string; theme: string; level: string; date: string; start: string; durationMin: number; speaker: string; summary: string; programme: string[]; seats: number; taken: number; priceCents: number; photo: string; demo: boolean }
export interface Notice { id: string; memberId: string; title: string; body: string; at: string; read: boolean }
export interface Company { id: string; name: string; kind: string; contact: string; email: string; phone: string; address: string; website: string; firstContact: string; stage: PipelineStage; valueCents: number; revenue: string; nextAction: string; nextDate: string; origin: "candidature" | "prospection"; proposal: string; demo: boolean }
export interface Interaction { id: string; companyId: string; at: string; kind: "Appel" | "E-mail" | "Visite" | "Note"; body: string }
export interface Promo { code: string; label: string; discountPct: number; months: number; active: boolean; uses: number }
export interface Lead { id: string; kind: "preinscription" | "newsletter" | "ambassadeur"; email: string; firstName: string; cityId: string; note: string; at: string }
export interface Announcement { id: string; title: string; body: string; at: string; audience: string }
export interface Audit { id: string; at: string; action: string }
export interface Plan { name: string; priceCents: number; trialMonths: number }

export interface State {
  v: number; today: string; me: string | null; plan: Plan;
  cities: City[]; events: ClubEvent[]; bookings: Booking[]; venues: Venue[]; members: Member[]; subs: Subscription[]; payments: Payment[];
  connections: Connection[]; messages: Message[]; masterclasses: Masterclass[]; notices: Notice[]; companies: Company[]; interactions: Interaction[];
  promos: Promo[]; leads: Lead[]; announcements: Announcement[]; audit: Audit[]; webhooks: Audit[]; dismissed: string[];
}
