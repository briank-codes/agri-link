export type Role = "FARMER" | "BUYER" | "AGROVET" | "ADMIN";
export type OrderStatus = "PENDING" | "CONFIRMED" | "DELIVERED" | "REJECTED" | "CANCELLED";

export interface User {
  id: string;
  email: string;
  phone: string | null;
  fullName: string;
  role: Role;
  isVerified: boolean;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
}

export interface Paginated<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export type Unit = "KG" | "BAG" | "CRATE" | "TONNE" | "LITRE" | "PIECE";

export interface ProduceListing {
  id: string;
  cropType: string;
  quantity: string;
  unit: Unit;
  price: string;
  location: string;
  county: string;
  imageUrl: string | null;
  description: string | null;
  isAvailable: boolean;
  createdAt: string;
  farmer?: { id: string; fullName: string; isVerified: boolean };
}
export interface OrderItem {
  id: string;
  itemName: string;
  quantity: string;
  unitPrice: string;
  subtotal: string;
}

export interface Order {
  id: string;
  status: OrderStatus;
  totalAmount: string;
  note: string | null;
  createdAt: string;
  items: OrderItem[];
  buyer: { id: string; fullName: string; phone: string | null };
  seller: { id: string; fullName: string; phone: string | null };
}
export interface AdminUser {
  id: string;
  email: string;
  phone: string | null;
  fullName: string;
  role: Role;
  isVerified: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export interface AgrovetProduct {
  id: string;
  agrovetId: string;
  name: string;
  category: string | null;
  unitLabel: string;
  price: string;
  stock: number;
  imageUrl: string | null;
  isAvailable: boolean;
  createdAt: string;
  updatedAt: string;
  agrovet: {
    id: string;
    fullName: string;
    isVerified: boolean;
    agrovetProfile: { shopName: string; county: string } | null;
  };
}
export type ExpenseCategory =
  | "SEED"
  | "FERTILIZER"
  | "PESTICIDE"
  | "LABOR"
  | "TRANSPORT"
  | "EQUIPMENT"
  | "WATER"
  | "OTHER";

export interface Expense {
  id: string;
  category: ExpenseCategory;
  amount: string;
  description: string | null;
  season: string;
  incurredAt: string;
  createdAt: string;
}

export interface ExpenseSummary {
  period: { from: string | null; to: string | null };
  totalRevenue: string;
  totalExpenses: string;
  agrovetSpend: string;
  profit: string;
  status: "PROFIT" | "LOSS" | "BREAK_EVEN";
  profitMarginPercent: number | null;
  deliveredOrders: number;
  expensesByCategory: { category: ExpenseCategory; total: string }[];
  expensesBySeason: { season: string; total: string }[];
}
