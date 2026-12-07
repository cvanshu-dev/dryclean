import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'FreshFold | Laundry & Dry Cleaning', description: 'Book laundry and dry-cleaning pickup, track your order, and manage your garments.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
