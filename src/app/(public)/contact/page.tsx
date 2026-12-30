"use client";

import { useState } from "react";
import { Mail, Send } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";

export default function ContactPage() {
  const { toast } = useToast();
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);
    toast("Thanks for reaching out. Your inquiry has been noted.", "success");
  };

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ice">Contact</p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-gradient-silver sm:text-5xl">
        Talk to our team.
      </h1>
      <p className="mt-4 text-sm text-silver">
        Questions about Business workspaces, custom AI providers, or enterprise deployment? Send us a message.
      </p>

      <div className="glass-panel-strong mt-10 p-8">
        {submitted ? (
          <div className="py-8 text-center">
            <Mail className="mx-auto h-9 w-9 text-ice" />
            <h2 className="mt-4 font-display text-xl font-medium text-pearl">Message received</h2>
            <p className="mt-2 text-sm text-silver">
              Connect a transactional email provider (such as Resend) to deliver these inquiries directly to your inbox.
            </p>
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="btn-glass mt-6 rounded-full px-5 py-2 text-xs"
            >
              Send another message
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs text-silver">Full Name</label>
              <input required type="text" className="glass-input w-full px-4 py-2.5 text-sm" placeholder="Alex Morgan" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-silver">Email</label>
              <input required type="email" className="glass-input w-full px-4 py-2.5 text-sm" placeholder="alex@brand.com" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-silver">Message</label>
              <textarea required rows={4} className="glass-input w-full px-4 py-2.5 text-sm" placeholder="Tell us about your wardrobe or store needs..." />
            </div>
            <button type="submit" className="btn-pearl inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-medium">
              <Send className="h-4 w-4" />
              <span>Send Message</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
