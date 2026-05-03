import { format, formatDistanceToNow } from "date-fns";

export function formatPhoneNumber(phone: string) {
  if (!phone) return "Unknown";
  const cleaned = phone.replace(/[^\d+]/g, "");
  const match = cleaned.match(/^(\+?\d{1,3})(\d{3})(\d{3})(\d{4})$/);
  if (match) {
    return `${match[1]} ${match[2]} ${match[3]} ${match[4]}`;
  }
  return phone;
}

export function formatDate(dateStr: string | undefined | null) {
  if (!dateStr) return "Never";
  try {
    return format(new Date(dateStr), "MMM d, yyyy HH:mm");
  } catch (e) {
    return "Invalid date";
  }
}

export function formatTimeAgo(dateStr: string | undefined | null) {
  if (!dateStr) return "Never";
  try {
    return formatDistanceToNow(new Date(dateStr), { addSuffix: true });
  } catch (e) {
    return "Invalid date";
  }
}