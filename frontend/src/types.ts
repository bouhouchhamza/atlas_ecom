export type Role = 'USER' | 'ADMIN';
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
export type PaymentMethod = 'WHATSAPP_COD';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  createdAt: string;
  _count?: { products: number };
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  price: string;
  comparePrice: string | null;
  stock: number;
  image: string;
  galleryImages: string[];
  categoryId: number;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
  category?: Category;
}

export interface PaginatedProducts {
  items: Product[];
  meta: { total: number; page: number; limit: number; pages: number };
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  quantity: number;
  price: string;
  product: Product;
}

export interface Order {
  id: number;
  userId: number | null;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  notes: string | null;
  total: string;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  createdAt: string;
  items: OrderItem[];
  user?: Pick<User, 'id' | 'name' | 'email'>;
}

export interface CartItem {
  product: Product;
  quantity: number;
}
