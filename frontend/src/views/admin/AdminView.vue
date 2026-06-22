<script setup lang="ts">
import { nextTick, onMounted, reactive, ref } from 'vue';
import { Chart, BarController, BarElement, CategoryScale, DoughnutController, ArcElement, LinearScale, LineController, LineElement, PointElement, Tooltip, Filler } from 'chart.js';
import { Boxes, ChartNoAxesCombined, FolderTree, LayoutDashboard, PackagePlus, Search, ShoppingCart, Users } from '@lucide/vue';
import { api, getErrorMessage } from '../../api/client';
import { useToastStore } from '../../stores/toast';
import type { Category, Order, OrderStatus, PaginatedProducts, Product, User } from '../../types';

Chart.register(BarController, BarElement, CategoryScale, DoughnutController, ArcElement, LinearScale, LineController, LineElement, PointElement, Tooltip, Filler);

type Tab = 'dashboard' | 'products' | 'categories' | 'orders' | 'users';

const toast = useToastStore();
const active = ref<Tab>('dashboard');
const loading = ref(true);
const search = ref('');
const revenueCanvas = ref<HTMLCanvasElement | null>(null);
const ordersCanvas = ref<HTMLCanvasElement | null>(null);
let revenueChart: Chart | null = null;
let ordersChart: Chart | null = null;

const stats = ref({ totalUsers: 0, totalProducts: 0, totalOrders: 0, totalRevenue: '0', pendingOrders: 0 });
const products = ref<Product[]>([]);
const categories = ref<Category[]>([]);
const orders = ref<Order[]>([]);
const users = ref<User[]>([]);
const editingProductId = ref<number | null>(null);
const editingCategoryId = ref<number | null>(null);

const productForm = reactive({
  name: '',
  description: '',
  shortDescription: '',
  price: 0,
  comparePrice: 0,
  stock: 0,
  image: '',
  galleryImages: '',
  categoryId: 0,
  featured: false,
});
const categoryForm = reactive({ name: '' });
const tabs = [
  { key: 'dashboard' as Tab, label: 'Dashboard', icon: LayoutDashboard },
  { key: 'products' as Tab, label: 'Products', icon: Boxes },
  { key: 'categories' as Tab, label: 'Categories', icon: FolderTree },
  { key: 'orders' as Tab, label: 'Orders', icon: ShoppingCart },
  { key: 'users' as Tab, label: 'Users', icon: Users },
];
const statuses: OrderStatus[] = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

function resetProduct() {
  editingProductId.value = null;
  Object.assign(productForm, {
    name: '',
    description: '',
    shortDescription: '',
    price: 0,
    comparePrice: 0,
    stock: 0,
    image: '',
    galleryImages: '',
    categoryId: categories.value[0]?.id ?? 0,
    featured: false,
  });
}

function productPayload() {
  return {
    name: productForm.name,
    description: productForm.description,
    shortDescription: productForm.shortDescription,
    price: Number(productForm.price),
    comparePrice: productForm.comparePrice ? Number(productForm.comparePrice) : undefined,
    stock: Number(productForm.stock),
    image: productForm.image,
    galleryImages: productForm.galleryImages.split('\n').map((item) => item.trim()).filter(Boolean),
    categoryId: Number(productForm.categoryId),
    featured: productForm.featured,
  };
}

async function loadAll() {
  loading.value = true;
  const [statsResponse, productsResponse, categoriesResponse, ordersResponse, usersResponse] = await Promise.all([
    api.get('/admin/stats'),
    api.get<PaginatedProducts>('/products', { params: { limit: 50 } }),
    api.get<Category[]>('/categories'),
    api.get<Order[]>('/orders'),
    api.get<User[]>('/users'),
  ]);
  stats.value = statsResponse.data;
  products.value = productsResponse.data.items;
  categories.value = categoriesResponse.data;
  orders.value = ordersResponse.data;
  users.value = usersResponse.data;
  if (!productForm.categoryId && categories.value[0]) productForm.categoryId = categories.value[0].id;
  loading.value = false;
  await nextTick();
  renderCharts();
}

function renderCharts() {
  revenueChart?.destroy();
  ordersChart?.destroy();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  const revenue = months.map((_, index) => Math.max(1200, Number(stats.value.totalRevenue) / 6 + index * 420));
  if (revenueCanvas.value) {
    revenueChart = new Chart(revenueCanvas.value, {
      type: 'line',
      data: { labels: months, datasets: [{ data: revenue, borderColor: '#111111', backgroundColor: 'rgba(154,106,50,.16)', fill: true, tension: 0.35 }] },
      options: { responsive: true, plugins: { tooltip: { enabled: true } }, scales: { x: { grid: { display: false } }, y: { grid: { color: '#eee8df' } } } },
    });
  }
  if (ordersCanvas.value) {
    ordersChart = new Chart(ordersCanvas.value, {
      type: 'doughnut',
      data: {
        labels: statuses,
        datasets: [{ data: statuses.map((status) => orders.value.filter((order) => order.status === status).length), backgroundColor: ['#9a6a32', '#111111', '#596248', '#18794e', '#b42318'], borderWidth: 0 }],
      },
      options: { responsive: true, cutout: '68%', plugins: { tooltip: { enabled: true } } },
    });
  }
}

function editProduct(product: Product) {
  editingProductId.value = product.id;
  Object.assign(productForm, {
    name: product.name,
    description: product.description,
    shortDescription: product.shortDescription,
    price: Number(product.price),
    comparePrice: Number(product.comparePrice || 0),
    stock: product.stock,
    image: product.image,
    galleryImages: product.galleryImages.join('\n'),
    categoryId: product.categoryId,
    featured: product.featured,
  });
}

async function saveProduct() {
  try {
    if (editingProductId.value) await api.patch(`/products/${editingProductId.value}`, productPayload());
    else await api.post('/products', productPayload());
    toast.show('Product saved.');
    resetProduct();
    await loadAll();
  } catch (error) {
    toast.show(getErrorMessage(error), 'error');
  }
}

async function deleteProduct(id: number) {
  await api.delete(`/products/${id}`);
  toast.show('Product deleted.');
  await loadAll();
}

async function saveCategory() {
  try {
    if (editingCategoryId.value) await api.patch(`/categories/${editingCategoryId.value}`, categoryForm);
    else await api.post('/categories', categoryForm);
    categoryForm.name = '';
    editingCategoryId.value = null;
    toast.show('Category saved.');
    await loadAll();
  } catch (error) {
    toast.show(getErrorMessage(error), 'error');
  }
}

async function deleteCategory(id: number) {
  try {
    await api.delete(`/categories/${id}`);
    toast.show('Category deleted.');
    await loadAll();
  } catch (error) {
    toast.show(getErrorMessage(error), 'error');
  }
}

async function updateStatus(order: Order, status: OrderStatus) {
  await api.patch(`/orders/${order.id}/status`, { status });
  order.status = status;
  toast.show('Order status updated.');
  renderCharts();
}

onMounted(async () => {
  document.title = 'Admin Dashboard | Atlas Commerce';
  await loadAll();
});
</script>

<template>
  <section class="min-h-screen bg-[#f4f5f7]">
    <div class="grid lg:grid-cols-[280px_1fr]">
      <aside class="border-b border-line bg-ink p-5 text-white lg:min-h-screen lg:border-b-0 lg:border-r lg:border-white/10">
        <p class="text-2xl font-black tracking-[-0.04em]">ATLAS OPS</p>
        <p class="mt-2 text-xs font-bold uppercase tracking-[0.18em] text-white/45">Commerce control</p>
        <nav class="mt-8 grid gap-2">
          <button v-for="tab in tabs" :key="tab.key" class="flex items-center gap-3 px-4 py-3 text-left text-sm font-black uppercase tracking-[0.14em] transition" :class="active === tab.key ? 'bg-white text-ink' : 'text-white/65 hover:bg-white/10 hover:text-white'" @click="active = tab.key">
            <component :is="tab.icon" class="h-5 w-5" /> {{ tab.label }}
          </button>
        </nav>
      </aside>

      <main class="p-4 md:p-8">
        <div class="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p class="text-xs font-black uppercase tracking-[0.22em] text-bronze">Admin dashboard</p>
            <h1 class="mt-2 text-4xl font-black tracking-[-0.05em]">Retail operations</h1>
          </div>
          <label class="relative w-full md:max-w-sm">
            <Search class="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
            <input v-model="search" class="field pl-11" placeholder="Search orders, users, products" />
          </label>
        </div>

        <div v-if="loading" class="surface p-10 text-center font-black">Loading operations data...</div>

        <template v-else>
          <div v-if="active === 'dashboard'" class="grid gap-5">
            <div class="grid gap-4 md:grid-cols-5">
              <div v-for="card in [
                { label: 'Users', value: stats.totalUsers },
                { label: 'Products', value: stats.totalProducts },
                { label: 'Orders', value: stats.totalOrders },
                { label: 'Revenue', value: `${Number(stats.totalRevenue).toFixed(0)} MAD` },
                { label: 'Pending', value: stats.pendingOrders }
              ]" :key="card.label" class="border border-line bg-white p-5 shadow-sm">
                <p class="text-xs font-black uppercase tracking-[0.18em] text-stone-500">{{ card.label }}</p>
                <p class="mt-3 text-3xl font-black">{{ card.value }}</p>
              </div>
            </div>
            <div class="grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
              <div class="border border-line bg-white p-5 shadow-sm">
                <div class="mb-4 flex items-center gap-2"><ChartNoAxesCombined class="h-5 w-5 text-bronze" /><p class="font-black">Revenue trend</p></div>
                <canvas ref="revenueCanvas" class="max-h-80"></canvas>
              </div>
              <div class="border border-line bg-white p-5 shadow-sm">
                <div class="mb-4 flex items-center gap-2"><ShoppingCart class="h-5 w-5 text-bronze" /><p class="font-black">Orders by status</p></div>
                <canvas ref="ordersCanvas" class="max-h-80"></canvas>
              </div>
            </div>
            <div class="border border-line bg-white shadow-sm">
              <div class="border-b border-line p-5"><p class="font-black">Recent orders</p></div>
              <div class="overflow-auto">
                <table class="w-full text-left text-sm">
                  <thead class="bg-paper text-xs uppercase tracking-[0.16em] text-stone-500"><tr><th class="p-4">Order</th><th class="p-4">Customer</th><th class="p-4">Total</th><th class="p-4">Status</th></tr></thead>
                  <tbody><tr v-for="order in orders.slice(0, 6)" :key="order.id" class="border-t border-line"><td class="p-4 font-black">#{{ order.id }}</td><td class="p-4">{{ order.customerName }}</td><td class="p-4">{{ Number(order.total).toFixed(2) }} MAD</td><td class="p-4"><span class="bg-mist px-3 py-1 text-xs font-black">{{ order.status }}</span></td></tr></tbody>
                </table>
              </div>
            </div>
          </div>

          <div v-if="active === 'products'" class="grid gap-6 xl:grid-cols-[420px_1fr]">
            <form class="grid gap-3 border border-line bg-white p-5 shadow-sm" @submit.prevent="saveProduct">
              <div class="mb-2 flex items-center gap-2"><PackagePlus class="h-5 w-5 text-bronze" /><h2 class="text-xl font-black">{{ editingProductId ? 'Edit product' : 'Create product' }}</h2></div>
              <input v-model="productForm.name" class="field" placeholder="Name" required />
              <textarea v-model="productForm.shortDescription" class="field" placeholder="Short description" required></textarea>
              <textarea v-model="productForm.description" class="field min-h-24" placeholder="Description" required></textarea>
              <div class="grid grid-cols-2 gap-3"><input v-model.number="productForm.price" class="field" type="number" min="0" step="0.01" placeholder="Price" required /><input v-model.number="productForm.comparePrice" class="field" type="number" min="0" step="0.01" placeholder="Old price" /></div>
              <div class="grid grid-cols-2 gap-3"><input v-model.number="productForm.stock" class="field" type="number" min="0" placeholder="Stock" required /><select v-model.number="productForm.categoryId" class="field" required><option v-for="category in categories" :key="category.id" :value="category.id">{{ category.name }}</option></select></div>
              <input v-model="productForm.image" class="field" type="url" placeholder="Image URL" required />
              <textarea v-model="productForm.galleryImages" class="field" placeholder="Gallery image URLs, one per line"></textarea>
              <label class="flex items-center gap-2 text-sm font-black"><input v-model="productForm.featured" type="checkbox" /> Featured product</label>
              <div class="flex gap-2"><button class="btn-primary flex-1">Save</button><button class="btn-secondary" type="button" @click="resetProduct">Clear</button></div>
            </form>
            <div class="overflow-auto border border-line bg-white shadow-sm">
              <table class="w-full text-left text-sm">
                <thead class="bg-paper text-xs uppercase tracking-[0.16em] text-stone-500"><tr><th class="p-4">Product</th><th class="p-4">Category</th><th class="p-4">Price</th><th class="p-4">Stock</th><th class="p-4">Actions</th></tr></thead>
                <tbody><tr v-for="product in products" :key="product.id" class="border-t border-line"><td class="p-4"><div class="flex items-center gap-3"><img :src="product.image" class="h-12 w-12 object-cover" :alt="product.name" /><span class="font-black">{{ product.name }}</span></div></td><td class="p-4">{{ product.category?.name }}</td><td class="p-4">{{ Number(product.price).toFixed(2) }} MAD</td><td class="p-4">{{ product.stock }}</td><td class="p-4"><button class="font-black text-bronze" @click="editProduct(product)">Edit</button><button class="ml-4 font-black text-danger" @click="deleteProduct(product.id)">Delete</button></td></tr></tbody>
              </table>
            </div>
          </div>

          <div v-if="active === 'categories'" class="grid gap-6 lg:grid-cols-[360px_1fr]">
            <form class="h-fit border border-line bg-white p-5 shadow-sm" @submit.prevent="saveCategory">
              <h2 class="text-xl font-black">{{ editingCategoryId ? 'Edit category' : 'Create category' }}</h2>
              <input v-model="categoryForm.name" class="field mt-4" placeholder="Category name" required />
              <button class="btn-primary mt-4 w-full">Save category</button>
            </form>
            <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <article v-for="category in categories" :key="category.id" class="border border-line bg-white p-5 shadow-sm">
                <p class="text-lg font-black">{{ category.name }}</p><p class="mt-1 text-sm text-stone-500">{{ category.slug }}</p>
                <div class="mt-5 flex gap-3"><button class="font-black text-bronze" @click="editingCategoryId = category.id; categoryForm.name = category.name">Edit</button><button class="font-black text-danger" @click="deleteCategory(category.id)">Delete</button></div>
              </article>
            </div>
          </div>

          <div v-if="active === 'orders'" class="overflow-auto border border-line bg-white shadow-sm">
            <table class="w-full text-left text-sm">
              <thead class="bg-paper text-xs uppercase tracking-[0.16em] text-stone-500"><tr><th class="p-4">Order</th><th class="p-4">Customer</th><th class="p-4">Address</th><th class="p-4">Total</th><th class="p-4">Status</th></tr></thead>
              <tbody><tr v-for="order in orders" :key="order.id" class="border-t border-line"><td class="p-4 font-black">#{{ order.id }}</td><td class="p-4">{{ order.customerName }}<p class="text-stone-500">{{ order.phone }}</p></td><td class="p-4">{{ order.city }} · {{ order.address }}</td><td class="p-4 font-black">{{ Number(order.total).toFixed(2) }} MAD</td><td class="p-4"><select class="field min-w-44" :value="order.status" @change="updateStatus(order, ($event.target as HTMLSelectElement).value as OrderStatus)"><option v-for="status in statuses" :key="status" :value="status">{{ status }}</option></select></td></tr></tbody>
            </table>
          </div>

          <div v-if="active === 'users'" class="overflow-auto border border-line bg-white shadow-sm">
            <table class="w-full text-left text-sm">
              <thead class="bg-paper text-xs uppercase tracking-[0.16em] text-stone-500"><tr><th class="p-4">Name</th><th class="p-4">Email</th><th class="p-4">Role</th><th class="p-4">Created</th></tr></thead>
              <tbody><tr v-for="user in users" :key="user.id" class="border-t border-line"><td class="p-4 font-black">{{ user.name }}</td><td class="p-4">{{ user.email }}</td><td class="p-4"><span class="bg-mist px-3 py-1 text-xs font-black">{{ user.role }}</span></td><td class="p-4">{{ new Date(user.createdAt).toLocaleDateString() }}</td></tr></tbody>
            </table>
          </div>
        </template>
      </main>
    </div>
  </section>
</template>
