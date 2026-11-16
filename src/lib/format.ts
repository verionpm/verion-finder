const cny = new Intl.NumberFormat("zh-CN", {
  style: "currency",
  currency: "CNY",
  maximumFractionDigits: 0,
});

export function formatCny(amount: number) {
  return cny.format(amount);
}

const demoDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function formatDemoDate(isoDate: string) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return demoDate.format(new Date(year, month - 1, day));
}
