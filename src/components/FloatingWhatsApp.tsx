import { MessageCircle } from "lucide-react";
import { buildSupportWhatsAppUrl } from "../utils/whatsapp";

interface FloatingWhatsAppProps {
  whatsappNumber?: string;
}

export function FloatingWhatsApp({ whatsappNumber }: FloatingWhatsAppProps) {
  return (
    <a
      href={buildSupportWhatsAppUrl(whatsappNumber)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with FAIQORA MED on WhatsApp"
      className="no-print fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#5A1628] px-4 py-3 text-xs font-semibold text-white shadow-lg ring-2 ring-[#F3DCE2] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#7A1C32]"
    >
      <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="hidden sm:inline">WhatsApp Support</span>
    </a>
  );
}
