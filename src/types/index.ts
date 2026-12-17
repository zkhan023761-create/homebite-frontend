export type UserRole = "tenant" | "owner" | "cook" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  city?: string;
  budget?: number | null;
  foodPreference?: "veg" | "nonveg" | "jain";
  workOrStudyPlace?: string;
  subscriptionTier?: "free" | "premium";
  subscriptionExpiresAt?: string | null;
  blocked?: boolean;
  createdAt?: string;
}

export interface DocumentDetail {
  docType: string;
  title: string;
  referenceNumber: string;
  issuedBy?: string;
  fileUrl: string;
  notes?: string;
}

export interface PGVerification {
  photosSubmitted?: boolean;
  listingReviewed?: boolean;
  ownerIdentityChecked?: boolean;
  authorisationChecked?: boolean;
  simulated?: boolean;
}

export interface PGListing {
  id: string;
  _id?: string;
  title: string;
  category: "budget" | "standard" | "premium";
  rent: number;
  deposit: number;
  area: string;
  city: string;
  distanceToCollege?: number;
  roomType: "single" | "shared" | "pg" | "flat";
  facilities?: Record<string, boolean>;
  genderSpecific?: "any" | "male" | "female";
  preferredTenant?: "any" | "students" | "professionals";
  rules?: string[];
  photos: string[];
  documents?: Record<string, string>;
  documentDetails?: DocumentDetail[];
  availability?: boolean;
  status: "pending" | "approved" | "rejected" | "paused" | "rented";
  rejectedReason?: string;
  verification?: PGVerification;
  sample?: boolean;
  owner?: User;
  reviews?: Review[];
  nearbyCooks?: CookProfile[];
  myEnquiry?: { id: string; status: string } | null;
  requestsCount?: number;
}

export interface MenuItem {
  id: string;
  _id?: string;
  mealType: "breakfast" | "lunch" | "dinner";
  items: string[];
  price: number;
  photo?: string;
  available?: boolean;
  createdBy?: "manual" | "voice";
}

export interface MealPlan {
  id: string;
  _id?: string;
  type: "single" | "weekly" | "monthly";
  mealsPerDay: number;
  price: number;
}

export interface CookProfile {
  id: string;
  _id?: string;
  kitchenName: string;
  cuisine: string[];
  areaServed: string[];
  vegType: "veg" | "nonveg" | "jain" | "both";
  photos: string[];
  deliveryOrPickup: "delivery" | "pickup" | "both";
  deliveryRadius?: number;
  timeSlots?: string[];
  languages?: string[];
  avgRating?: number;
  status?: string;
  verification?: {
    photosSubmitted?: boolean;
    identityChecked?: boolean;
    registrationChecked?: boolean;
    simulated?: boolean;
  };
  sample?: boolean;
  menuItems?: MenuItem[];
  mealPlans?: MealPlan[];
}

export interface Enquiry {
  id: string;
  listing?: PGListing;
  tenant?: User;
  message: string;
  status: "pending" | "accepted" | "rejected";
  createdAt?: string;
  visits?: VisitSlot[];
}

export interface VisitSlot {
  id: string;
  slot: string;
  status: "proposed" | "confirmed" | "cancelled";
}

export interface MealRequest {
  id: string;
  cook?: CookProfile;
  tenant?: User;
  mealPlan?: MealPlan;
  menuItem?: MenuItem;
  notes?: string;
  status: "pending" | "accepted" | "preparing" | "completed" | "rejected";
  createdAt?: string;
}

export interface Review {
  id: string;
  author?: User;
  rating: number;
  comment: string;
  createdAt?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface MatchCombo {
  pg: PGListing;
  cook?: CookProfile | null;
  mealPricePerMeal: number;
  estimatedMonthlyTotal: number;
  reason: string;
}
