const dummyData = {
  transactions: [
    { id: "trx-1", date: "2026-06-01", type: "income", categoryId: "cat-income-1", paymentMethodId: "pay-bank", amount: 6500000, note: "Gaji bulanan" },
    { id: "trx-2", date: "2026-06-01", type: "expense", categoryId: "cat-food", paymentMethodId: "pay-cash", amount: 62000, note: "Makan siang" },
    { id: "trx-3", date: "2026-06-02", type: "expense", categoryId: "cat-transport", paymentMethodId: "pay-ewallet", amount: 28000, note: "Ojek kantor" },
    { id: "trx-4", date: "2026-06-03", type: "expense", categoryId: "cat-bills", paymentMethodId: "pay-bank", amount: 475000, note: "Internet rumah" },
    { id: "trx-5", date: "2026-06-04", type: "expense", categoryId: "cat-grocery", paymentMethodId: "pay-debit", amount: 340000, note: "Belanja dapur" },
    { id: "trx-6", date: "2026-06-05", type: "income", categoryId: "cat-income-2", paymentMethodId: "pay-bank", amount: 850000, note: "Proyek freelance" },
    { id: "trx-7", date: "2026-06-06", type: "expense", categoryId: "cat-health", paymentMethodId: "pay-ewallet", amount: 96000, note: "Vitamin" }
  ],
  categories: [
    { id: "cat-income-1", name: "Gaji", type: "income", color: "#0f9f6e" },
    { id: "cat-income-2", name: "Freelance", type: "income", color: "#2563eb" },
    { id: "cat-food", name: "Makan", type: "expense", color: "#dc4646" },
    { id: "cat-transport", name: "Transport", type: "expense", color: "#b7791f" },
    { id: "cat-bills", name: "Tagihan", type: "expense", color: "#7c3aed" },
    { id: "cat-grocery", name: "Belanja", type: "expense", color: "#0891b2" },
    { id: "cat-health", name: "Kesehatan", type: "expense", color: "#db2777" }
  ],
  paymentMethods: [
    { id: "pay-cash", name: "Tunai", type: "Cash", active: true },
    { id: "pay-bank", name: "Transfer Bank", type: "Bank", active: true },
    { id: "pay-debit", name: "Kartu Debit", type: "Card", active: true },
    { id: "pay-ewallet", name: "E-Wallet", type: "Wallet", active: true }
  ],
  settings: {
    ownerName: "Pengguna",
    currency: "IDR",
    monthlyBudget: 4500000,
    reminderDay: 25
  }
};
