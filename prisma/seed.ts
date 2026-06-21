import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// ─── Helpers ────────────────────────────────────────────────────────────────

function passwordHash(plain: string) {
  return Buffer.from(plain).toString("base64");
}

function rand(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randFloat(min: number, max: number, decimals = 0) {
  const val = Math.random() * (max - min) + min;
  return decimals > 0 ? parseFloat(val.toFixed(decimals)) : Math.floor(val);
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

let globalInvoiceSeq = 0;

function invoiceNo(dayOffset: number, prefix?: string) {
  globalInvoiceSeq++;
  const d = new Date();
  d.setDate(d.getDate() - dayOffset);
  const dateStr = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `INV-${prefix ?? "TS"}-${dateStr}-${String(globalInvoiceSeq).padStart(4, "0")}`;
}

let globalPoSeq = 0;

function poNo(dayOffset: number, prefix?: string) {
  globalPoSeq++;
  const d = new Date();
  d.setDate(d.getDate() - dayOffset);
  const dateStr = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `PO-${prefix ?? "TS"}-${dateStr}-${String(globalPoSeq).padStart(4, "0")}`;
}

function dateDaysAgo(days: number, hour?: number, minute?: number) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour ?? rand(8, 21), minute ?? rand(0, 59), rand(0, 59), 0);
  return d;
}

// ─── Main Seed ───────────────────────────────────────────────────────────────

async function main() {
  console.log("🚀 Starting seed...\n");

  // Clean existing data (order matters due to relations)
  await prisma.debtPayment.deleteMany();
  await prisma.transactionItem.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.voucher.deleteMany();
  await prisma.purchaseTransactionItem.deleteMany();
  await prisma.purchaseTransaction.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.stockAdjustmentItem.deleteMany();
  await prisma.stockAdjustment.deleteMany();
  await prisma.expense.deleteMany();
  await prisma.paymentMethod.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.outlet.deleteMany();
  await prisma.user.deleteMany();
  await prisma.business.deleteMany();
  await prisma.subscriptionPlan.deleteMany();

  console.log("✅ Cleaned existing data");

  // ── Subscription Plans ────────────────────────────────────────────────────

  await prisma.subscriptionPlan.createMany({
    data: [
      {
        name: "free",
        displayName: "Gratis",
        price: 0,
        maxProducts: 50,
        maxEmployees: 3,
        maxOutlets: 1,
        features: JSON.stringify([
          "Maksimal 50 produk",
          "Maksimal 3 karyawan",
          "1 outlet",
          "Laporan dasar",
          "Kasir / POS",
          "Manajemen stok",
        ]),
        isActive: true,
        sortOrder: 0,
      },
      {
        name: "starter",
        displayName: "Starter",
        price: 99000,
        maxProducts: 200,
        maxEmployees: 10,
        maxOutlets: 2,
        features: JSON.stringify([
          "Maksimal 200 produk",
          "Maksimal 10 karyawan",
          "2 outlet",
          "Laporan lengkap",
          "Kasir / POS",
          "Manajemen stok",
          "Voucher diskon",
          "Hutang & Piutang",
        ]),
        isActive: true,
        sortOrder: 1,
      },
      {
        name: "pro",
        displayName: "Pro",
        price: 249000,
        maxProducts: 1000,
        maxEmployees: 50,
        maxOutlets: 10,
        features: JSON.stringify([
          "Maksimal 1000 produk",
          "Maksimal 50 karyawan",
          "10 outlet",
          "Semua laporan",
          "Kasir / POS",
          "Manajemen stok",
          "Voucher diskon",
          "Hutang & Piutang",
          "Pembelian & supplier",
          "Multi-outlet",
        ]),
        isActive: true,
        sortOrder: 2,
      },
      {
        name: "enterprise",
        displayName: "Enterprise",
        price: 599000,
        maxProducts: 0,
        maxEmployees: 0,
        maxOutlets: 0,
        features: JSON.stringify([
          "Produk tak terbatas",
          "Karyawan tak terbatas",
          "Outlet tak terbatas",
          "Semua fitur Pro",
          "Priority support",
          "API akses",
          "Custom branding",
        ]),
        isActive: true,
        sortOrder: 3,
      },
    ],
  });

  console.log("✅ Created subscription plans");

  // ── Superadmin User ──────────────────────────────────────────────────────

  await prisma.user.create({
    data: {
      email: "admin@pospintar.com",
      password: passwordHash("admin123"),
      name: "Platform Admin",
      role: "superadmin",
      businessId: null,
    },
  });

  console.log("✅ Created superadmin: admin@pospintar.com / admin123");

  // ── Business 1: Toko Sejahtera ────────────────────────────────────────────

  const b1 = await prisma.business.create({
    data: {
      name: "Toko Sejahtera",
      slug: "toko-sejahtera",
      address: "Jl. Merdeka No. 45, Kelurahan Sukamaju, Jakarta Selatan",
      phone: "021-7891234",
      email: "info@tokosejahtera.com",
      taxId: "01.234.567.8-012.000",
      footerText: "Terima kasih atas kunjungan Anda!",
      taxRate: 11,
      subscriptionPlan: "pro",
      subscriptionStatus: "active",
      subscriptionExpiry: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      maxProducts: 500,
      maxEmployees: 20,
      maxOutlets: 5,
    },
  });
  console.log(`📦 Business 1: ${b1.name} (${b1.subscriptionPlan})`);

  // Owner
  const u1 = await prisma.user.create({
    data: {
      email: "owner@tokosejahtera.com",
      password: passwordHash("demo123"),
      name: "Budi Santoso",
      role: "owner",
      businessId: b1.id,
    },
  });

  // Outlet
  const o1 = await prisma.outlet.create({
    data: {
      name: "Toko Sejahtera - Utama",
      address: "Jl. Merdeka No. 45",
      phone: "021-7891234",
      isMain: true,
      businessId: b1.id,
    },
  });

  // Employees
  const emp1Ids: string[] = [];
  const emp1Names = ["Siti Rahayu", "Ahmad Hidayat", "Dewi Lestari", "Rudi Hermawan", "Maya Sari"];
  for (let i = 0; i < emp1Names.length; i++) {
    const emp = await prisma.employee.create({
      data: {
        name: emp1Names[i],
        phone: `0812${rand(10000000, 99999999)}`,
        pin: String(1234 + i),
        role: i === 0 ? "manager" : "cashier",
        businessId: b1.id,
      },
    });
    emp1Ids.push(emp.id);
  }

  // Categories
  const cat1Map: Record<string, string> = {};
  const cat1Data = [
    { name: "Makanan", color: "#f97316" },
    { name: "Minuman", color: "#3b82f6" },
    { name: "Snack", color: "#eab308" },
    { name: "Kebutuhan Rumah", color: "#22c55e" },
    { name: "Rokok", color: "#ef4444" },
  ];
  for (const c of cat1Data) {
    const cat = await prisma.category.create({
      data: { name: c.name, color: c.color, businessId: b1.id },
    });
    cat1Map[c.name] = cat.id;
  }

  // Products
  const prod1Data = [
    { name: "Mie Instan Indomie Goreng", sku: "MIE-001", barcode: "089686010017", buyPrice: 2500, sellPrice: 3500, stock: 150, unit: "pcs", cat: "Makanan" },
    { name: "Mie Instan Indomie Kuah Soto", sku: "MIE-002", barcode: "089686010048", buyPrice: 2500, sellPrice: 3500, stock: 120, unit: "pcs", cat: "Makanan" },
    { name: "Beras Premium 5kg", sku: "BER-001", barcode: "8991001234001", buyPrice: 55000, sellPrice: 65000, stock: 50, unit: "sak", cat: "Makanan" },
    { name: "Gula Pasir 1kg", sku: "GUL-001", barcode: "8991002234002", buyPrice: 14000, sellPrice: 16500, stock: 80, unit: "pcs", cat: "Makanan" },
    { name: "Minyak Goreng 2L Bimoli", sku: "MIN-001", barcode: "8991003234003", buyPrice: 28000, sellPrice: 34000, stock: 40, unit: "pcs", cat: "Makanan" },
    { name: "Telur Ayam 1kg", sku: "TEL-001", barcode: "8991004234004", buyPrice: 24000, sellPrice: 29000, stock: 30, unit: "kg", cat: "Makanan" },
    { name: "Aqua 600ml", sku: "AQU-001", barcode: "8886008101055", buyPrice: 3000, sellPrice: 4000, stock: 200, unit: "pcs", cat: "Minuman" },
    { name: "Teh Kotak 250ml", sku: "TEH-001", barcode: "8993300011100", buyPrice: 3500, sellPrice: 4500, stock: 144, unit: "pcs", cat: "Minuman" },
    { name: "Pocari Sweat 500ml", sku: "POC-001", barcode: "4987035546053", buyPrice: 6000, sellPrice: 8000, stock: 96, unit: "pcs", cat: "Minuman" },
    { name: "Kopi Kapal Api 65g", sku: "KOP-001", barcode: "8996001220100", buyPrice: 1000, sellPrice: 1500, stock: 200, unit: "pcs", cat: "Minuman" },
    { name: "Roti Tawar Sari Roti", sku: "ROT-001", barcode: "8996001230100", buyPrice: 12000, sellPrice: 15000, stock: 20, unit: "pcs", cat: "Snack" },
    { name: "Chitato 68g", sku: "CHI-001", barcode: "0089686011057", buyPrice: 7000, sellPrice: 10000, stock: 72, unit: "pcs", cat: "Snack" },
    { name: "Sabun Mandi Lifebuoy 80g", sku: "SAB-001", barcode: "8991005234005", buyPrice: 4000, sellPrice: 5500, stock: 60, unit: "pcs", cat: "Kebutuhan Rumah" },
    { name: "Shampo Pantene 130ml", sku: "SHA-001", barcode: "8991006234006", buyPrice: 18000, sellPrice: 23000, stock: 30, unit: "pcs", cat: "Kebutuhan Rumah" },
    { name: "Deterjen Rinso 800g", sku: "DET-001", barcode: "8991007234007", buyPrice: 11000, sellPrice: 14500, stock: 45, unit: "pcs", cat: "Kebutuhan Rumah" },
    { name: "Gudang Garam Filter 12", sku: "GUD-001", barcode: "899780011001", buyPrice: 24000, sellPrice: 28000, stock: 100, unit: "pcs", cat: "Rokok" },
    { name: "Sampoerna Mild 16", sku: "SAM-001", barcode: "899780012002", buyPrice: 27000, sellPrice: 32000, stock: 80, unit: "pcs", cat: "Rokok" },
    { name: "Susu UHT Indomilk 1L", sku: "SUS-001", barcode: "8991008234008", buyPrice: 14000, sellPrice: 17000, stock: 48, unit: "pcs", cat: "Minuman" },
  ];

  const prod1Records: Array<{ id: string; name: string; sellPrice: number; buyPrice: number; stock: number }> = [];
  for (const p of prod1Data) {
    const prod = await prisma.product.create({
      data: {
        name: p.name,
        sku: p.sku,
        barcode: p.barcode,
        buyPrice: p.buyPrice,
        sellPrice: p.sellPrice,
        stock: p.stock,
        minStock: 5,
        unit: p.unit,
        categoryId: cat1Map[p.cat],
        outletId: o1.id,
        businessId: b1.id,
      },
    });
    prod1Records.push({ id: prod.id, name: prod.name, sellPrice: p.sellPrice, buyPrice: p.buyPrice, stock: p.stock });
  }

  // Suppliers (Business 1 - Minimarket)
  const sup1Data = [
    { name: "PT Distributor Utama", phone: "021-5551001", email: "sales@distributorutama.co.id", address: "Jl. Industri Raya No. 12, Jakarta Timur", note: "Distributor sembako utama" },
    { name: "CV Sumber Pangan", phone: "021-5552002", email: "order@sumberpangan.co.id", address: "Jl. Pasar Induk No. 8, Jakarta Pusat", note: "Supplier beras & bahan pokok" },
    { name: "UD Grosir Makmur", phone: "021-5553003", email: "grosir@grosirmakmur.com", address: "Jl. Raya Bogor KM 28, Depok", note: "Grosir minuman & snack" },
    { name: "PT Logistik Nusantara", phone: "021-5554004", email: "info@logistiknusantara.co.id", address: "Jl. Tanjung Priok No. 55, Jakarta Utara", note: "Supplier kebutuhan rumah tangga" },
  ];
  const sup1Records: string[] = [];
  for (const s of sup1Data) {
    const sup = await prisma.supplier.create({
      data: { ...s, businessId: b1.id },
    });
    sup1Records.push(sup.id);
  }

  // Purchase Transactions (Business 1 - 10 transactions over last 14 days)
  const po1Configs = [
    { days: 0, supplierIdx: 0, productIdxs: [0, 1], qtys: [48, 36], status: "received" },       // Mie Instan
    { days: 1, supplierIdx: 1, productIdxs: [2], qtys: [20], status: "received" },                // Beras
    { days: 2, supplierIdx: 2, productIdxs: [6, 7, 8], qtys: [72, 48, 24], status: "received" }, // Minuman
    { days: 3, supplierIdx: 0, productIdxs: [3, 4], qtys: [30, 15], status: "received" },        // Gula & Minyak
    { days: 4, supplierIdx: 1, productIdxs: [5], qtys: [10], status: "pending" },                 // Telur
    { days: 6, supplierIdx: 3, productIdxs: [12, 13, 14], qtys: [24, 12, 18], status: "received" }, // Household
    { days: 8, supplierIdx: 2, productIdxs: [10, 11], qtys: [10, 18], status: "received" },     // Snack
    { days: 9, supplierIdx: 0, productIdxs: [0, 1, 2], qtys: [36, 36, 10], status: "received" }, // Mie + Beras
    { days: 11, supplierIdx: 3, productIdxs: [15, 16], qtys: [30, 25], status: "received" },     // Rokok
    { days: 13, supplierIdx: 1, productIdxs: [3, 4, 5], qtys: [25, 12, 8], status: "pending" }, // Sembako pending
  ];

  for (const po of po1Configs) {
    const selectedProducts = po.productIdxs.map((idx) => prod1Records[idx]);
    let subtotal = 0;
    const itemsData: Array<{ productId: string; productName: string; quantity: number; unit: string; buyPrice: number; subtotal: number; businessId: string }> = [];

    for (let i = 0; i < selectedProducts.length; i++) {
      const product = selectedProducts[i];
      const quantity = po.qtys[i];
      const buyPrice = product.buyPrice;
      const itemSubtotal = buyPrice * quantity;
      subtotal += itemSubtotal;
      itemsData.push({
        productId: product.id,
        productName: product.name,
        quantity,
        unit: "pcs",
        buyPrice,
        subtotal: itemSubtotal,
        businessId: b1.id,
      });
    }

    const total = subtotal;
    await prisma.purchaseTransaction.create({
      data: {
        invoiceNo: poNo(po.days, "TS"),
        date: dateDaysAgo(po.days, 9, 0),
        subtotal,
        discount: 0,
        tax: 0,
        total,
        paidAmount: total,
        paymentType: "cash",
        paymentMethodName: "Cash",
        status: po.status,
        supplierId: sup1Records[po.supplierIdx],
        businessId: b1.id,
        items: { create: itemsData },
      },
    });
  }

  // Customers
  const cust1Data = [
    { name: "Pak Wijaya", phone: "081345678901", address: "Jl. Kenangan No. 10" },
    { name: "Bu Ani", phone: "081345678902", address: "Jl. Damai No. 22" },
    { name: "Andi Pratama", phone: "081345678903", address: "Jl. Harmoni No. 5" },
    { name: "Sri Mulyani", phone: "081345678904", address: "Jl. Bahagia No. 17" },
    { name: "Hendro Kusumo", phone: "081345678905", address: "Jl. Makmur No. 33" },
    { name: "Ratna Dewi", phone: "081345678906", address: "Jl. Sentosa No. 8" },
    { name: "Joko Widodo", phone: "081345678907", address: "Jl. Sejahtera No. 41" },
    { name: "Lina Marlina", phone: "081345678908", address: "Jl. Pahlawan No. 15" },
  ];

  const cust1Records: string[] = [];
  for (const c of cust1Data) {
    const cust = await prisma.customer.create({
      data: {
        name: c.name,
        phone: c.phone,
        address: c.address,
        points: rand(50, 500),
        totalSpent: randFloat(100000, 2000000, 0),
        visitCount: rand(5, 30),
        businessId: b1.id,
      },
    });
    cust1Records.push(cust.id);
  }

  // Payment Methods
  const pay1Data = [
    { name: "Cash", type: "cash" },
    { name: "QRIS", type: "digital" },
    { name: "GoPay", type: "digital" },
    { name: "OVO", type: "digital" },
    { name: "Debit BCA", type: "edc" },
  ];
  const pay1Names: string[] = [];
  for (const p of pay1Data) {
    await prisma.paymentMethod.create({
      data: { ...p, businessId: b1.id },
    });
    pay1Names.push(p.name);
  }

  // Transactions (25 transactions spread across 30 days, more in last 7)
  const txCount1 = 25;
  for (let i = 0; i < txCount1; i++) {
    // Weighted: 60% in last 7 days, 40% in days 8-30
    const dayOffset = i < txCount1 * 0.6 ? rand(0, 6) : rand(7, 29);
    const invNo = invoiceNo(dayOffset, "TS");
    const txDate = dateDaysAgo(dayOffset);

    // Pick 1-5 random products
    const numItems = rand(1, 5);
    const selectedProducts: typeof prod1Records = [];
    const usedIndices = new Set<number>();
    for (let j = 0; j < numItems; j++) {
      let idx: number;
      do { idx = rand(0, prod1Records.length - 1); } while (usedIndices.has(idx));
      usedIndices.add(idx);
      selectedProducts.push(prod1Records[idx]);
    }

    const paymentMethod = pick(pay1Names);
    const isCash = paymentMethod === "Cash";
    let subtotal = 0;
    let totalProfit = 0;
    const itemsData: Array<{ productId: string; productName: string; productPrice: number; quantity: number; unit: string; subtotal: number; buyPrice: number; profit: number; businessId: string }> = [];

    for (const p of selectedProducts) {
      const qty = rand(1, 5);
      const itemSub = p.sellPrice * qty;
      const itemProfit = (p.sellPrice - p.buyPrice) * qty;
      subtotal += itemSub;
      totalProfit += itemProfit;
      itemsData.push({
        productId: p.id,
        productName: p.name,
        productPrice: p.sellPrice,
        quantity: qty,
        unit: "pcs",
        subtotal: itemSub,
        buyPrice: p.buyPrice,
        profit: itemProfit,
        businessId: b1.id,
      });
    }

    const discount = i % 5 === 0 ? randFloat(500, 5000, 0) : 0;
    const tax = Math.floor(subtotal * 0);
    const total = subtotal - discount + tax;
    const paidAmount = isCash ? total + rand(0, 10000 - (total % 10000)) : total;
    const changeAmount = isCash ? Math.max(0, paidAmount - total) : 0;

    const tx = await prisma.transaction.create({
      data: {
        invoiceNo: invNo,
        date: txDate,
        subtotal,
        discount,
        tax,
        total,
        paidAmount,
        changeAmount,
        profit: totalProfit,
        paymentType: isCash ? "cash" : "digital",
        paymentMethodName: paymentMethod,
        status: "completed",
        customerId: Math.random() > 0.3 ? pick(cust1Records) : null,
        employeeId: pick(emp1Ids),
        outletId: o1.id,
        businessId: b1.id,
        items: {
          create: itemsData,
        },
      },
    });

    // Update customer visit count & total spent
    if (tx.customerId) {
      await prisma.customer.update({
        where: { id: tx.customerId },
        data: {
          visitCount: { increment: 1 },
          totalSpent: { increment: total },
          points: { increment: Math.floor(total / 10000) },
        },
      });
    }
  }

  // ── Credit Sale Transactions (Business 1) ──────────────────────────────

  // Credit sale 1: Pak Wijaya ~Rp 150,000
  const creditTx1 = await prisma.transaction.create({
    data: {
      invoiceNo: invoiceNo(5, "TS"),
      date: dateDaysAgo(5, 14, 30),
      subtotal: 153000,
      discount: 0,
      tax: 0,
      total: 153000,
      paidAmount: 0,
      changeAmount: 0,
      profit: 27000,
      paymentType: "cash",
      paymentMethodName: "Credit",
      status: "credit",
      isCredit: true,
      customerId: cust1Records[0], // Pak Wijaya
      employeeId: emp1Ids[0],
      outletId: o1.id,
      businessId: b1.id,
      items: {
        create: [
          { productId: prod1Records[2].id, productName: prod1Records[2].name, productPrice: 65000, quantity: 1, unit: "sak", subtotal: 65000, buyPrice: 55000, profit: 10000, businessId: b1.id },
          { productId: prod1Records[13].id, productName: prod1Records[13].name, productPrice: 23000, quantity: 1, unit: "pcs", subtotal: 23000, buyPrice: 18000, profit: 5000, businessId: b1.id },
          { productId: prod1Records[14].id, productName: prod1Records[14].name, productPrice: 14500, quantity: 1, unit: "pcs", subtotal: 14500, buyPrice: 11000, profit: 3500, businessId: b1.id },
          { productId: prod1Records[17].id, productName: prod1Records[17].name, productPrice: 17000, quantity: 2, unit: "pcs", subtotal: 34000, buyPrice: 14000, profit: 6000, businessId: b1.id },
          { productId: prod1Records[3].id, productName: prod1Records[3].name, productPrice: 16500, quantity: 1, unit: "pcs", subtotal: 16500, buyPrice: 14000, profit: 2500, businessId: b1.id },
        ],
      },
    },
  });

  // Debt payment 1: partial payment Rp 50,000
  await prisma.debtPayment.create({
    data: {
      amount: 50000,
      type: "receivable",
      date: dateDaysAgo(3, 10, 0),
      transactionId: creditTx1.id,
      businessId: b1.id,
    },
  });

  // Debt payment 2: full payoff Rp 103,000
  await prisma.debtPayment.create({
    data: {
      amount: 103000,
      type: "receivable",
      date: dateDaysAgo(1, 11, 15),
      transactionId: creditTx1.id,
      businessId: b1.id,
    },
  });

  // Credit sale 2: Bu Ani ~Rp 81,000
  await prisma.transaction.create({
    data: {
      invoiceNo: invoiceNo(8, "TS"),
      date: dateDaysAgo(8, 16, 20),
      subtotal: 81000,
      discount: 0,
      tax: 0,
      total: 81000,
      paidAmount: 0,
      changeAmount: 0,
      profit: 16000,
      paymentType: "cash",
      paymentMethodName: "Credit",
      status: "credit",
      isCredit: true,
      customerId: cust1Records[1], // Bu Ani
      employeeId: emp1Ids[1],
      outletId: o1.id,
      businessId: b1.id,
      items: {
        create: [
          { productId: prod1Records[5].id, productName: prod1Records[5].name, productPrice: 29000, quantity: 1, unit: "kg", subtotal: 29000, buyPrice: 24000, profit: 5000, businessId: b1.id },
          { productId: prod1Records[11].id, productName: prod1Records[11].name, productPrice: 10000, quantity: 2, unit: "pcs", subtotal: 20000, buyPrice: 7000, profit: 6000, businessId: b1.id },
          { productId: prod1Records[16].id, productName: prod1Records[16].name, productPrice: 32000, quantity: 1, unit: "pcs", subtotal: 32000, buyPrice: 27000, profit: 5000, businessId: b1.id },
        ],
      },
    },
  });

  // Credit sale 3: Sri Mulyani ~Rp 250,000
  await prisma.transaction.create({
    data: {
      invoiceNo: invoiceNo(12, "TS"),
      date: dateDaysAgo(12, 18, 45),
      subtotal: 244500,
      discount: 0,
      tax: 0,
      total: 244500,
      paidAmount: 0,
      changeAmount: 0,
      profit: 38500,
      paymentType: "cash",
      paymentMethodName: "Credit",
      status: "credit",
      isCredit: true,
      customerId: cust1Records[3], // Sri Mulyani
      employeeId: emp1Ids[2],
      outletId: o1.id,
      businessId: b1.id,
      items: {
        create: [
          { productId: prod1Records[2].id, productName: prod1Records[2].name, productPrice: 65000, quantity: 2, unit: "sak", subtotal: 130000, buyPrice: 55000, profit: 20000, businessId: b1.id },
          { productId: prod1Records[16].id, productName: prod1Records[16].name, productPrice: 32000, quantity: 2, unit: "pcs", subtotal: 64000, buyPrice: 27000, profit: 10000, businessId: b1.id },
          { productId: prod1Records[4].id, productName: prod1Records[4].name, productPrice: 34000, quantity: 1, unit: "pcs", subtotal: 34000, buyPrice: 28000, profit: 6000, businessId: b1.id },
          { productId: prod1Records[3].id, productName: prod1Records[3].name, productPrice: 16500, quantity: 1, unit: "pcs", subtotal: 16500, buyPrice: 14000, profit: 2500, businessId: b1.id },
        ],
      },
    },
  });

  // Expenses
  const exp1Data = [
    { category: "Sewa Tempat", amount: 5000000, note: "Sewa toko bulan ini", days: 1 },
    { category: "Gaji Karyawan", amount: 8000000, note: "Gaji 5 karyawan", days: 2 },
    { category: "Listrik", amount: 850000, note: "Tagihan PLN", days: 3 },
    { category: "Air", amount: 250000, note: "Tagihan PDAM", days: 4 },
    { category: "Perlengkapan", amount: 350000, note: "Plastik, karung, dll", days: 5 },
    { category: "Transportasi", amount: 200000, note: "Bensin motor pengiriman", days: 7 },
    { category: "Perlengkapan", amount: 150000, note: "Kertas struk & toner", days: 10 },
    { category: "Gaji Karyawan", amount: 8000000, note: "Gaji 5 karyawan", days: 15 },
    { category: "Sewa Tempat", amount: 5000000, note: "Sewa toko bulan lalu", days: 20 },
    { category: "Maintenance", amount: 500000, note: "Perbaikan rak & lampu", days: 25 },
  ];
  for (const e of exp1Data) {
    await prisma.expense.create({
      data: {
        date: dateDaysAgo(e.days, 9, 0),
        category: e.category,
        amount: e.amount,
        note: e.note,
        businessId: b1.id,
      },
    });
  }

  console.log(`✅ Business 1 seeded: ${prod1Data.length} products, ${cust1Data.length} customers, ${txCount1} transactions, ${exp1Data.length} expenses, ${sup1Data.length} suppliers, ${po1Configs.length} purchase orders\n`);

  // ── Vouchers (Business 1) ──────────────────────────────────────────────

  const v1 = await prisma.voucher.create({
    data: {
      code: "DISKON10",
      name: "Diskon 10% Semua Produk",
      type: "percentage",
      value: 10,
      minPurchase: 50000,
      maxDiscount: 50000,
      usageLimit: 100,
      validFrom: new Date(),
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      isActive: true,
      businessId: b1.id,
    },
  });

  const v2 = await prisma.voucher.create({
    data: {
      code: "HEMAT50K",
      name: "Potongan Rp 50.000",
      type: "flat",
      value: 50000,
      minPurchase: 200000,
      usageLimit: 50,
      validFrom: new Date(),
      validUntil: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
      isActive: true,
      businessId: b1.id,
    },
  });

  const v3 = await prisma.voucher.create({
    data: {
      code: "MEMBER20",
      name: "Diskon 20% Khusus Member",
      type: "percentage",
      value: 20,
      minPurchase: 100000,
      maxDiscount: 100000,
      usageLimit: 30,
      validFrom: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      validUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      isActive: true,
      businessId: b1.id,
    },
  });

  console.log(`🏷️  Business 1 vouchers: ${v1.code}, ${v2.code}, ${v3.code}\n`);

  // ── Business 2: Warung Nasi Padang Minang ────────────────────────────────

  const b2 = await prisma.business.create({
    data: {
      name: "Warung Nasi Padang Minang",
      slug: "warung-nasi-padang-minang",
      address: "Jl. Sudirman No. 88, Padang, Sumatera Barat",
      phone: "0751-234567",
      email: "warungpadang@email.com",
      taxId: "02.345.678.9-013.000",
      footerText: "Makan enak, harga bersahabat!",
      taxRate: 10,
      subscriptionPlan: "starter",
      subscriptionStatus: "active",
      subscriptionExpiry: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
      maxProducts: 100,
      maxEmployees: 5,
      maxOutlets: 1,
    },
  });
  console.log(`📦 Business 2: ${b2.name} (${b2.subscriptionPlan})`);

  // Owner
  const u2 = await prisma.user.create({
    data: {
      email: "owner@warungpadang.com",
      password: passwordHash("demo123"),
      name: "Haji Zainal",
      role: "owner",
      businessId: b2.id,
    },
  });

  // Outlet
  const o2 = await prisma.outlet.create({
    data: {
      name: "Warung Padang - Utama",
      address: "Jl. Sudirman No. 88",
      phone: "0751-234567",
      isMain: true,
      businessId: b2.id,
    },
  });

  // Employees
  const emp2Ids: string[] = [];
  const emp2Names = ["Uni Nita", "Eko Prasetyo", "Rizky Ananda", "Fitri Handayani"];
  for (let i = 0; i < emp2Names.length; i++) {
    const emp = await prisma.employee.create({
      data: {
        name: emp2Names[i],
        phone: `0813${rand(10000000, 99999999)}`,
        pin: String(2234 + i),
        role: i === 0 ? "manager" : "cashier",
        businessId: b2.id,
      },
    });
    emp2Ids.push(emp.id);
  }

  // Categories
  const cat2Map: Record<string, string> = {};
  const cat2Data = [
    { name: "Nasi", color: "#f97316" },
    { name: "Lauk", color: "#ef4444" },
    { name: "Sayur", color: "#22c55e" },
    { name: "Minuman", color: "#3b82f6" },
    { name: "Paket", color: "#8b5cf6" },
  ];
  for (const c of cat2Data) {
    const cat = await prisma.category.create({
      data: { name: c.name, color: c.color, businessId: b2.id },
    });
    cat2Map[c.name] = cat.id;
  }

  // Products
  const prod2Data = [
    { name: "Nasi Putih", sku: "NS-001", barcode: null, buyPrice: 3000, sellPrice: 5000, stock: 999, unit: "porsi", cat: "Nasi" },
    { name: "Nasi Padang (nasi + lauk)", sku: "NS-002", barcode: null, buyPrice: 8000, sellPrice: 15000, stock: 999, unit: "porsi", cat: "Nasi" },
    { name: "Rendang Daging", sku: "LK-001", barcode: null, buyPrice: 15000, sellPrice: 25000, stock: 30, unit: "porsi", cat: "Lauk" },
    { name: "Ayam Pop", sku: "LK-002", barcode: null, buyPrice: 10000, sellPrice: 18000, stock: 25, unit: "pcs", cat: "Lauk" },
    { name: "Dendeng Balado", sku: "LK-003", barcode: null, buyPrice: 12000, sellPrice: 22000, stock: 20, unit: "porsi", cat: "Lauk" },
    { name: "Gulai Ikan", sku: "LK-004", barcode: null, buyPrice: 10000, sellPrice: 18000, stock: 25, unit: "porsi", cat: "Lauk" },
    { name: "Gulai Ayam", sku: "LK-005", barcode: null, buyPrice: 9000, sellPrice: 16000, stock: 25, unit: "porsi", cat: "Lauk" },
    { name: "Sayur Nangka", sku: "SY-001", barcode: null, buyPrice: 3000, sellPrice: 7000, stock: 40, unit: "porsi", cat: "Sayur" },
    { name: "Daun Singkong", sku: "SY-002", barcode: null, buyPrice: 2000, sellPrice: 5000, stock: 50, unit: "porsi", cat: "Sayur" },
    { name: "Sayur Labu", sku: "SY-003", barcode: null, buyPrice: 2500, sellPrice: 5000, stock: 40, unit: "porsi", cat: "Sayur" },
    { name: "Es Teh Manis", sku: "MN-001", barcode: null, buyPrice: 1000, sellPrice: 3000, stock: 999, unit: "pcs", cat: "Minuman" },
    { name: "Es Jeruk", sku: "MN-002", barcode: null, buyPrice: 1500, sellPrice: 4000, stock: 999, unit: "pcs", cat: "Minuman" },
    { name: "Teh Tarik", sku: "MN-003", barcode: null, buyPrice: 2000, sellPrice: 5000, stock: 999, unit: "pcs", cat: "Minuman" },
    { name: "Kopi Tubruk", sku: "MN-004", barcode: null, buyPrice: 1500, sellPrice: 4000, stock: 999, unit: "pcs", cat: "Minuman" },
    { name: "Paket Hemat A (Nasi + Rendang + Sayur + Es Teh)", sku: "PK-001", barcode: null, buyPrice: 18000, sellPrice: 30000, stock: 50, unit: "porsi", cat: "Paket" },
    { name: "Paket Hemat B (Nasi + Ayam Pop + Sayur + Es Teh)", sku: "PK-002", barcode: null, buyPrice: 14000, sellPrice: 25000, stock: 50, unit: "porsi", cat: "Paket" },
  ];

  const prod2Records: Array<{ id: string; name: string; sellPrice: number; buyPrice: number; stock: number }> = [];
  for (const p of prod2Data) {
    const prod = await prisma.product.create({
      data: {
        name: p.name,
        sku: p.sku,
        barcode: p.barcode,
        buyPrice: p.buyPrice,
        sellPrice: p.sellPrice,
        stock: p.stock,
        minStock: 5,
        unit: p.unit,
        isTrackStock: p.stock < 999,
        categoryId: cat2Map[p.cat],
        outletId: o2.id,
        businessId: b2.id,
      },
    });
    prod2Records.push({ id: prod.id, name: prod.name, sellPrice: p.sellPrice, buyPrice: p.buyPrice, stock: p.stock });
  }

  // Suppliers (Business 2 - Warung Nasi)
  const sup2Data = [
    { name: "CV Daging Segar", phone: "0751-6661001", email: "order@dagingsegar.co.id", address: "Jl. Pasar Raya Padang No. 3", note: "Supplier daging sapi & ayam" },
    { name: "UD Beras Jaya", phone: "0751-6662002", email: "beras@berasjaya.com", address: "Jl. Anak Air No. 15, Padang", note: "Supplier beras & bahan pokok" },
    { name: "PT Minyak Goreng Sejahtera", phone: "0751-6663003", email: "sales@mgsejahtera.co.id", address: "Jl. By Pass No. 22, Padang", note: "Supplier minyak goreng & bumbu" },
  ];
  const sup2Records: string[] = [];
  for (const s of sup2Data) {
    const sup = await prisma.supplier.create({
      data: { ...s, businessId: b2.id },
    });
    sup2Records.push(sup.id);
  }

  // Purchase Transactions (Business 2 - 8 transactions over last 14 days)
  const po2Configs = [
    { days: 0, supplierIdx: 0, productIdxs: [2, 3], qtys: [15, 10], status: "received" },         // Rendang & Ayam Pop
    { days: 1, supplierIdx: 0, productIdxs: [4, 5, 6], qtys: [12, 10, 12], status: "received" },   // Dendeng, Gulai Ikan, Gulai Ayam
    { days: 2, supplierIdx: 1, productIdxs: [0], qtys: [50], status: "received" },                  // Beras/Nasi
    { days: 3, supplierIdx: 2, productIdxs: [7, 8, 9], qtys: [20, 25, 20], status: "received" },    // Sayur-sayuran
    { days: 5, supplierIdx: 0, productIdxs: [2, 3, 5], qtys: [10, 8, 10], status: "received" },     // Daging & Lauk
    { days: 7, supplierIdx: 2, productIdxs: [10, 11, 12, 13], qtys: [100, 80, 60, 50], status: "received" }, // Minuman ingredients
    { days: 9, supplierIdx: 1, productIdxs: [0, 1], qtys: [40, 30], status: "pending" },             // Stok Nasi pending
    { days: 12, supplierIdx: 0, productIdxs: [2, 4], qtys: [12, 10], status: "pending" },          // Daging pending
  ];

  for (const po of po2Configs) {
    const selectedProducts = po.productIdxs.map((idx) => prod2Records[idx]);
    let subtotal = 0;
    const itemsData: Array<{ productId: string; productName: string; quantity: number; unit: string; buyPrice: number; subtotal: number; businessId: string }> = [];

    for (let i = 0; i < selectedProducts.length; i++) {
      const product = selectedProducts[i];
      const quantity = po.qtys[i];
      const buyPrice = product.buyPrice;
      const itemSubtotal = buyPrice * quantity;
      subtotal += itemSubtotal;
      itemsData.push({
        productId: product.id,
        productName: product.name,
        quantity,
        unit: product.stock < 999 ? "porsi" : "pcs",
        buyPrice,
        subtotal: itemSubtotal,
        businessId: b2.id,
      });
    }

    const total = subtotal;
    await prisma.purchaseTransaction.create({
      data: {
        invoiceNo: poNo(po.days, "WP"),
        date: dateDaysAgo(po.days, 8, 0),
        subtotal,
        discount: 0,
        tax: 0,
        total,
        paidAmount: total,
        paymentType: "cash",
        paymentMethodName: "Cash",
        status: po.status,
        supplierId: sup2Records[po.supplierIdx],
        businessId: b2.id,
        items: { create: itemsData },
      },
    });
  }

  // Customers
  const cust2Data = [
    { name: "Pak Dermawan", phone: "081256789012", address: "Jl. Padang No. 5" },
    { name: "Bu Salmah", phone: "081256789013", address: "Jl. Andalas No. 12" },
    { name: "Roni Saputra", phone: "081256789014", address: "Jl. M. Yamin No. 8" },
    { name: "Desi Fitriani", phone: "081256789015", address: "Jl. Batang Harau No. 20" },
    { name: "Agus Salim", phone: "081256789016", address: "Jl. Penghulu No. 3" },
    { name: "Yuni Astuti", phone: "081256789017", address: "Jl. Gajah Mada No. 15" },
  ];

  const cust2Records: string[] = [];
  for (const c of cust2Data) {
    const cust = await prisma.customer.create({
      data: {
        name: c.name,
        phone: c.phone,
        address: c.address,
        points: rand(30, 300),
        totalSpent: randFloat(50000, 1500000, 0),
        visitCount: rand(3, 25),
        businessId: b2.id,
      },
    });
    cust2Records.push(cust.id);
  }

  // Payment Methods
  const pay2Data = [
    { name: "Cash", type: "cash" },
    { name: "QRIS", type: "digital" },
    { name: "GoPay", type: "digital" },
    { name: "OVO", type: "digital" },
  ];
  const pay2Names: string[] = [];
  for (const p of pay2Data) {
    await prisma.paymentMethod.create({
      data: { ...p, businessId: b2.id },
    });
    pay2Names.push(p.name);
  }

  // Transactions (30 transactions for the FnB)
  const txCount2 = 30;
  for (let i = 0; i < txCount2; i++) {
    const dayOffset = i < txCount2 * 0.65 ? rand(0, 6) : rand(7, 29);
    const invNo = invoiceNo(dayOffset, "WP");
    const txDate = dateDaysAgo(dayOffset, rand(10, 21), rand(0, 59)); // FnB hours: 10am-9pm

    // For FnB, typical order: 1-4 items
    const numItems = rand(1, 4);
    const selectedProducts: typeof prod2Records = [];
    const usedIndices = new Set<number>();
    for (let j = 0; j < numItems; j++) {
      let idx: number;
      do { idx = rand(0, prod2Records.length - 1); } while (usedIndices.has(idx));
      usedIndices.add(idx);
      selectedProducts.push(prod2Records[idx]);
    }

    const paymentMethod = pick(pay2Names);
    const isCash = paymentMethod === "Cash";
    let subtotal = 0;
    let totalProfit = 0;
    const itemsData: Array<{ productId: string; productName: string; productPrice: number; quantity: number; unit: string; subtotal: number; buyPrice: number; profit: number; businessId: string }> = [];

    for (const p of selectedProducts) {
      const qty = rand(1, 3);
      const itemSub = p.sellPrice * qty;
      const itemProfit = (p.sellPrice - p.buyPrice) * qty;
      subtotal += itemSub;
      totalProfit += itemProfit;
      itemsData.push({
        productId: p.id,
        productName: p.name,
        productPrice: p.sellPrice,
        quantity: qty,
        unit: p.stock < 999 ? "porsi" : "pcs",
        subtotal: itemSub,
        buyPrice: p.buyPrice,
        profit: itemProfit,
        businessId: b2.id,
      });
    }

    const discount = i % 7 === 0 ? randFloat(1000, 3000, 0) : 0;
    const total = subtotal - discount;
    const paidAmount = isCash ? total + rand(0, 10000 - (total % 10000)) : total;
    const changeAmount = isCash ? Math.max(0, paidAmount - total) : 0;

    const tx = await prisma.transaction.create({
      data: {
        invoiceNo: invNo,
        date: txDate,
        subtotal,
        discount,
        tax: 0,
        total,
        paidAmount,
        changeAmount,
        profit: totalProfit,
        paymentType: isCash ? "cash" : "digital",
        paymentMethodName: paymentMethod,
        status: "completed",
        customerId: Math.random() > 0.25 ? pick(cust2Records) : null,
        employeeId: pick(emp2Ids),
        outletId: o2.id,
        businessId: b2.id,
        items: {
          create: itemsData,
        },
      },
    });

    if (tx.customerId) {
      await prisma.customer.update({
        where: { id: tx.customerId },
        data: {
          visitCount: { increment: 1 },
          totalSpent: { increment: total },
          points: { increment: Math.floor(total / 10000) },
        },
      });
    }
  }

  // ── Credit Sale Transactions (Business 2) ──────────────────────────────

  // Credit sale 1: Pak Dermawan ~Rp 96,000
  await prisma.transaction.create({
    data: {
      invoiceNo: invoiceNo(4, "WP"),
      date: dateDaysAgo(4, 12, 30),
      subtotal: 96000,
      discount: 0,
      tax: 0,
      total: 96000,
      paidAmount: 0,
      changeAmount: 0,
      profit: 40000,
      paymentType: "cash",
      paymentMethodName: "Credit",
      status: "credit",
      isCredit: true,
      customerId: cust2Records[0], // Pak Dermawan
      employeeId: emp2Ids[0],
      outletId: o2.id,
      businessId: b2.id,
      items: {
        create: [
          { productId: prod2Records[14].id, productName: prod2Records[14].name, productPrice: 30000, quantity: 3, unit: "porsi", subtotal: 90000, buyPrice: 18000, profit: 36000, businessId: b2.id },
          { productId: prod2Records[10].id, productName: prod2Records[10].name, productPrice: 3000, quantity: 2, unit: "pcs", subtotal: 6000, buyPrice: 1000, profit: 4000, businessId: b2.id },
        ],
      },
    },
  });

  // Credit sale 2: Roni Saputra ~Rp 146,000
  await prisma.transaction.create({
    data: {
      invoiceNo: invoiceNo(10, "WP"),
      date: dateDaysAgo(10, 13, 15),
      subtotal: 146000,
      discount: 0,
      tax: 0,
      total: 146000,
      paidAmount: 0,
      changeAmount: 0,
      profit: 70500,
      paymentType: "cash",
      paymentMethodName: "Credit",
      status: "credit",
      isCredit: true,
      customerId: cust2Records[2], // Roni Saputra
      employeeId: emp2Ids[1],
      outletId: o2.id,
      businessId: b2.id,
      items: {
        create: [
          { productId: prod2Records[1].id, productName: prod2Records[1].name, productPrice: 15000, quantity: 4, unit: "porsi", subtotal: 60000, buyPrice: 8000, profit: 28000, businessId: b2.id },
          { productId: prod2Records[2].id, productName: prod2Records[2].name, productPrice: 25000, quantity: 1, unit: "porsi", subtotal: 25000, buyPrice: 15000, profit: 10000, businessId: b2.id },
          { productId: prod2Records[4].id, productName: prod2Records[4].name, productPrice: 22000, quantity: 1, unit: "porsi", subtotal: 22000, buyPrice: 12000, profit: 10000, businessId: b2.id },
          { productId: prod2Records[11].id, productName: prod2Records[11].name, productPrice: 4000, quantity: 3, unit: "pcs", subtotal: 12000, buyPrice: 1500, profit: 7500, businessId: b2.id },
          { productId: prod2Records[13].id, productName: prod2Records[13].name, productPrice: 4000, quantity: 3, unit: "pcs", subtotal: 12000, buyPrice: 1500, profit: 7500, businessId: b2.id },
          { productId: prod2Records[9].id, productName: prod2Records[9].name, productPrice: 5000, quantity: 3, unit: "porsi", subtotal: 15000, buyPrice: 2500, profit: 7500, businessId: b2.id },
        ],
      },
    },
  });

  // ── Credit Purchase Transaction (Business 2) ────────────────────────────

  // Credit purchase from UD Beras Jaya (supplier idx 1)
  const creditPurchase2 = await prisma.purchaseTransaction.create({
    data: {
      invoiceNo: poNo(6, "WP"),
      date: dateDaysAgo(6, 9, 0),
      subtotal: 250000,
      discount: 0,
      tax: 0,
      total: 250000,
      paidAmount: 0,
      paymentType: "cash",
      paymentMethodName: "Credit",
      status: "received",
      isCredit: true,
      supplierId: sup2Records[1], // UD Beras Jaya
      businessId: b2.id,
      items: {
        create: [
          { productId: prod2Records[0].id, productName: prod2Records[0].name, quantity: 50, unit: "porsi", buyPrice: 3000, subtotal: 150000, businessId: b2.id },
          { productId: prod2Records[1].id, productName: prod2Records[1].name, quantity: 10, unit: "porsi", buyPrice: 8000, subtotal: 80000, businessId: b2.id },
          { productId: prod2Records[9].id, productName: prod2Records[9].name, quantity: 8, unit: "porsi", buyPrice: 2500, subtotal: 20000, businessId: b2.id },
        ],
      },
    },
  });

  // Debt payment for credit purchase
  await prisma.debtPayment.create({
    data: {
      amount: 150000,
      type: "payable",
      date: dateDaysAgo(2, 9, 0),
      purchaseTransactionId: creditPurchase2.id,
      businessId: b2.id,
    },
  });

  // Expenses
  const exp2Data = [
    { category: "Sewa Tempat", amount: 3000000, note: "Sewa warung bulan ini", days: 1 },
    { category: "Gaji Karyawan", amount: 5000000, note: "Gaji 4 karyawan", days: 2 },
    { category: "Bahan Baku", amount: 4500000, note: "Daging sapi, ayam, ikan, sayur", days: 3 },
    { category: "Bahan Baku", amount: 3500000, note: "Beras, minyak, bumbu", days: 5 },
    { category: "Gas LPG", amount: 350000, note: "Tabung gas 3 x Rp115.000", days: 7 },
    { category: "Listrik", amount: 450000, note: "Tagihan PLN", days: 10 },
    { category: "Bahan Baku", amount: 4000000, note: "Stok daging & bumbu mingguan", days: 14 },
    { category: "Gaji Karyawan", amount: 5000000, note: "Gaji 4 karyawan", days: 15 },
    { category: "Perlengkapan", amount: 200000, note: "Piring, sendok, gelas", days: 20 },
    { category: "Bahan Baku", amount: 3800000, note: "Stok daging & sayur", days: 25 },
  ];
  for (const e of exp2Data) {
    await prisma.expense.create({
      data: {
        date: dateDaysAgo(e.days, 9, 0),
        category: e.category,
        amount: e.amount,
        note: e.note,
        businessId: b2.id,
      },
    });
  }

  console.log(`✅ Business 2 seeded: ${prod2Data.length} products, ${cust2Data.length} customers, ${txCount2} transactions, ${exp2Data.length} expenses, ${sup2Data.length} suppliers, ${po2Configs.length} purchase orders\n`);

  // ── Summary ──────────────────────────────────────────────────────────────

  const businessCount = await prisma.business.count();
  const userCount = await prisma.user.count();
  const employeeCount = await prisma.employee.count();
  const outletCount = await prisma.outlet.count();
  const categoryCount = await prisma.category.count();
  const productCount = await prisma.product.count();
  const customerCount = await prisma.customer.count();
  const paymentCount = await prisma.paymentMethod.count();
  const transactionCount = await prisma.transaction.count();
  const transactionItemCount = await prisma.transactionItem.count();
  const expenseCount = await prisma.expense.count();
  const supplierCount = await prisma.supplier.count();
  const purchaseTransactionCount = await prisma.purchaseTransaction.count();
  const purchaseTransactionItemCount = await prisma.purchaseTransactionItem.count();
  const creditTransactionCount = await prisma.transaction.count({ where: { isCredit: true } });
  const creditPurchaseCount = await prisma.purchaseTransaction.count({ where: { isCredit: true } });
  const debtPaymentCount = await prisma.debtPayment.count();

  console.log("═══════════════════════════════════════════════════════════════════");
  console.log("                    🌱 SEED COMPLETE! 🌱");
  console.log("═══════════════════════════════════════════════════════════════════");
  console.log(`  Businesses:      ${businessCount}`);
  console.log(`  Users:           ${userCount}`);
  console.log(`  Employees:       ${employeeCount}`);
  console.log(`  Outlets:         ${outletCount}`);
  console.log(`  Categories:      ${categoryCount}`);
  console.log(`  Products:        ${productCount}`);
  console.log(`  Customers:       ${customerCount}`);
  console.log(`  Payment Methods: ${paymentCount}`);
  console.log(`  Transactions:    ${transactionCount}`);
  console.log(`  Tx Items:        ${transactionItemCount}`);
  console.log(`  Expenses:        ${expenseCount}`);
  console.log(`  Suppliers:       ${supplierCount}`);
  console.log(`  Purchase Orders: ${purchaseTransactionCount}`);
  console.log(`  PO Items:        ${purchaseTransactionItemCount}`);
  console.log(`  Credit Sales:    ${creditTransactionCount}`);
  console.log(`  Credit Purch.:   ${creditPurchaseCount}`);
  console.log(`  Debt Payments:   ${debtPaymentCount}`);
  console.log("═══════════════════════════════════════════════════════════════════");
  console.log("");
  console.log("🔑 Demo Login Credentials:");
  console.log("   Toko Sejahtera:       owner@tokosejahtera.com  / demo123");
  console.log("   Warung Padang Minang: owner@warungpadang.com   / demo123");
  console.log("   Employee PINs:        1234, 1235, 1236, 1237, 1238 (Toko Sejahtera)");
  console.log("                           2234, 2235, 2236, 2237 (Warung Padang)");
  console.log("");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error("❌ Seed failed:", e);
    await prisma.$disconnect();
    process.exit(1);
  });
