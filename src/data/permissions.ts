/**
 * DEMO role model. This is a UI-level switcher only — not authentication.
 * Production enforces the same matrix server-side (session + per-endpoint checks).
 */
import type { Role, StaffMember } from './types';

export type Permission =
  | 'orders.view' | 'orders.confirm' | 'orders.fulfil' | 'orders.cancel' | 'payments.verify'
  | 'products.edit' | 'products.price' | 'products.publish' | 'products.create'
  | 'inventory.receive' | 'inventory.adjust' | 'inventory.transfer'
  | 'sales.record' | 'branches.edit' | 'settings.edit' | 'staff.view' | 'reports.view';

const MATRIX: Record<Role, Permission[]> = {
  admin: [
    'orders.view', 'orders.confirm', 'orders.fulfil', 'orders.cancel', 'payments.verify',
    'products.edit', 'products.price', 'products.publish', 'products.create',
    'inventory.receive', 'inventory.adjust', 'inventory.transfer',
    'sales.record', 'branches.edit', 'settings.edit', 'staff.view', 'reports.view',
  ],
  // Moderators answer Messenger, check shelves and move orders forward.
  // Money, prices, publishing, counts and settings stay with administrators.
  moderator: ['orders.view', 'orders.confirm', 'orders.fulfil', 'inventory.receive', 'sales.record', 'staff.view', 'products.edit'],
};

export const can = (staff: StaffMember | undefined, p: Permission) => !!staff && MATRIX[staff.role].includes(p);

export const ROLE_LABEL: Record<Role, string> = { admin: 'Админ', moderator: 'Модератор' };

export const PERMISSION_GROUPS: { title: string; items: { p: Permission; label: string }[] }[] = [
  { title: 'Захиалга', items: [
    { p: 'orders.view', label: 'Захиалга харах' },
    { p: 'orders.confirm', label: 'Үлдэгдэл шалгаж баталгаажуулах' },
    { p: 'orders.fulfil', label: 'Хүргэлт, хүлээлгэн өгөх төлөв солих' },
    { p: 'payments.verify', label: 'Төлбөр баталгаажуулах' },
    { p: 'orders.cancel', label: 'Захиалга цуцлах' },
  ] },
  { title: 'Бараа', items: [
    { p: 'products.edit', label: 'Тайлбар, зураг засах' },
    { p: 'products.create', label: 'Шинэ бараа нэмэх' },
    { p: 'products.price', label: 'Үнэ өөрчлөх' },
    { p: 'products.publish', label: 'Нийтлэх / нуух' },
  ] },
  { title: 'Агуулах', items: [
    { p: 'inventory.receive', label: 'Бараа хүлээн авах' },
    { p: 'sales.record', label: 'Дэлгүүрийн борлуулалт бүртгэх' },
    { p: 'inventory.adjust', label: 'Тооллого засах' },
    { p: 'inventory.transfer', label: 'Салбар хооронд шилжүүлэх' },
  ] },
  { title: 'Удирдлага', items: [
    { p: 'reports.view', label: 'Тайлан харах' },
    { p: 'branches.edit', label: 'Салбарын мэдээлэл засах' },
    { p: 'settings.edit', label: 'Дэлгүүрийн тохиргоо' },
  ] },
];
