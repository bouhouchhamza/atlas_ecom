import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const categories = [
  { name: 'Smartphones', slug: 'smartphones' },
  { name: 'Laptops', slug: 'laptops' },
  { name: 'Audio', slug: 'audio' },
  { name: 'Accessories', slug: 'accessories' },
  { name: 'Home Tech', slug: 'home-tech' },
];

const images = [
  'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1558089687-f282ffcbc126?auto=format&fit=crop&w=1200&q=80',
];

async function main() {
  await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      name: 'Store Admin',
      email: 'admin@example.com',
      password: await bcrypt.hash('Admin123456', 12),
      role: Role.ADMIN,
    },
  });

  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: category,
      create: category,
    });
  }

  const savedCategories = await prisma.category.findMany({ orderBy: { id: 'asc' } });
  const products = Array.from({ length: 20 }, (_, index) => {
    const category = savedCategories[index % savedCategories.length];
    const number = index + 1;
    const basePrice = 149 + number * 37;
    return {
      name: `${category.name} Essential ${number}`,
      slug: `${category.slug}-essential-${number}`,
      description:
        'Premium everyday technology selected for reliable performance, polished design, and simple ordering through WhatsApp cash on delivery.',
      shortDescription: 'A refined best-seller with practical features and dependable build quality.',
      price: basePrice,
      comparePrice: basePrice + 90,
      stock: 8 + (number % 9),
      image: images[index % images.length],
      galleryImages: [images[index % images.length], images[(index + 1) % images.length]],
      categoryId: category.id,
      featured: number <= 8,
    };
  });

  for (const product of products) {
    await prisma.product.upsert({
      where: { slug: product.slug },
      update: product,
      create: product,
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
